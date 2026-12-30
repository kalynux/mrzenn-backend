import { COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import multer from 'multer';
import * as fileType from 'file-type';
import FileManager from '../managers/file.manager.js';

export class UploadService extends FileManager {
    constructor(req, res, next) {
        super();
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
        this.multerFields = [];
    }

    get defaultFileLimit() {
        return { fileSize: 1024 * 1024 * 10, files: 20, headerPairs: 20 };
    }

    getMultFile({ customLimits, customFileFilter }) {
        const upload = multer({
            storage: multer.memoryStorage(),
            limits: customLimits
                ? { ...this.defaultFileLimit, ...customLimits }
                : this.defaultFileLimit,
            fileFilter: customFileFilter
                ? customFileFilter.bind(this)
                : this.defaultFileFilter.bind(this),
        });

        return upload;
    }

    defaultFileFilter(req, file, cb) {
        const fileType = file.mimetype;

        if (!fileType) {
            return cb(
                this.resp.setCustomRes({
                    response: this.resp.getError('file', 'FileTypeUnknown'),
                    message: `File [name: ${file.originalname
                        }]. Format acceptable are: ${this.allowedMimes
                            .filter((mime) => file.fieldname.includes(mime.split('/')[0]))
                            .join(', ')}`,
                    field: 'message',
                }),
                false
            );
        }

        // Check if the fileType is in the allowedMime types
        if (this.allowedMimes.includes(fileType)) {
            return cb(null, true);
        } else {
            return cb(
                this.resp.setCustomRes({
                    response: this.resp.getError('file', 'FileTypeNotSupported'),
                    message: `File [name: ${file.originalname
                        }] [format: ${fileType}]. Format acceptable are: ${this.allowedMimes
                            .filter((mime) => file.fieldname.includes(mime.split('/')[0]))
                            .join(', ')}`,
                    field: 'message',
                }),
                false
            );
        }
    }

    set conditions(props) {
        if (!Array.isArray(props) || props.length === 0) {
            throw new Error('Updates should be a non-empty array.');
        }
        let tempAllowedMimes = [];
        let tempAllowedFiles = [];
        let tempAllowedFields = [];
        props.forEach((elt) => {
            if (!Array.isArray(elt.allowedMimes) && elt.allowedMimes !== 'default')
                throw new Error('please provide a valid mimetype');
            if (elt.allowedMimes == 'default') {
                tempAllowedMimes.push(this.defaultMimes[elt.fileType]);
            } else {
                if (elt?.isNew) {
                    tempAllowedMimes.push(elt.allowedMimes);
                } else {
                    tempAllowedMimes.push(
                        Array.from(
                            new Set([...this.defaultMimes[elt.fileType], ...elt.allowedMimes])
                        )
                    );
                }
            }
            tempAllowedFiles.push(elt.fileType);
            tempAllowedFields.push(elt.field);
            this.allowedSize[elt.fileType] = elt.maxSize;
            this.multerFields.push({ name: elt.field, maxCount: elt.maxNumber });
        });
        this.allowedFiles = tempAllowedFiles.flat();
        this.allowedFields = tempAllowedFields.flat();
        this.allowedMimes = tempAllowedMimes.flat();
    }

    async checkFileType(fileFields) {
        for (const element of this.allowedFields) {
            const files = fileFields[element];

            if (files && Array.isArray(files)) {
                for (const file of files) {
                    const fileType = file.mimetype.split('/')[0];
                    if (
                        this.allowedFields.includes(file.fieldname) &&
                        this.allowedFiles.includes(fileType)
                    ) {
                        // Check file type using the buffer mimetype
                        const isValid = await super.validateFile({
                            buffer: file.buffer,
                        });

                        if (!isValid)
                            return {
                                success: false,
                                message: this.resp.setCustomRes({
                                    response: this.resp.getError('file', 'FileInvalid'),
                                    message: `File [name: ${file.originalname}], is not a valid file`,
                                    field: 'message',
                                }),
                            };

                        if (this.allowedSize[fileType] < file.size)
                            return {
                                success: false,
                                message: this.resp.setCustomRes({
                                    response: this.resp.getError('file', 'fileTooLarge'),
                                    message: `File [name: ${file.originalname
                                        }] [size: ${super.formatFileSize(
                                            file.size
                                        )}]. Maximum size acceptable is ${super.formatFileSize(
                                            this.allowedSize[fileType]
                                        )}`,
                                    field: 'message',
                                }),
                            };
                    }
                }
            }
        }
        return { success: true };
    }

    // async storeFiles({ fileFields, directory }) {
    //     if (!directory || directory[directory.length - 1] !== '/') {
    //         throw new Error(`Invalid directory path. Directory: ${directory}`);
    //     }
    //     let urls = {};

    //     for (const field of this.allowedFields) {
    //         const files = fileFields[field];

    //         // Check if files is defined and is an array
    //         if (files && Array.isArray(files)) {
    //             const uploadPromises = files.map(async (file) => {
    //                 try {
    //                     const url = await super.saveFile({
    //                         file,
    //                         path: `${directory}/`,
    //                     });
    //                     return url;
    //                 } catch (error) {
    //                     throw new Error(
    //                         `Failed to upload file ${file.originalname}: ${error.message}`
    //                     );
    //                 }
    //             });

    //             // Await for all uploads to resolve and collect URLs
    //             urls[field] = await Promise.all(uploadPromises);
    //         } else {
    //             console.warn(`No files found for field: ${field}`);
    //             urls[field] = []; // Optionally store an empty array for that field
    //         }
    //     }

    //     return urls; // Return the accumulated URLs
    // }
    async storeFiles({ fileFields, directory, onFileUploadProgress }) {
        if (!directory || directory[directory.length - 1] !== '/') {
            throw new Error(`Invalid directory path. Directory: ${directory}`);
        }
        let urls = {};

        for (const field of this.allowedFields) {
            const files = fileFields[field];

            // Check if files is defined and is an array
            if (files && Array.isArray(files)) {
                const uploadPromises = files.map(async (file, index) => {
                    try {
                        let lastProgress = 0;
                        const url = await super.saveFile({
                            file,
                            path: `${directory}/`,
                            onProgress: (progress) => {
                                // Only send progress updates if it's increased significantly
                                if (progress - lastProgress >= 5 || progress === 100) {
                                    if (onFileUploadProgress) {
                                        onFileUploadProgress({
                                            field,
                                            fileIndex: index,
                                            progress,
                                            fileName: file.originalname
                                        });
                                    }
                                    lastProgress = progress;
                                }
                            }
                        });
                        return url;
                    } catch (error) {
                        throw new Error(
                            `Failed to upload file ${file.originalname}: ${error.message}`
                        );
                    }
                });

                // Await for all uploads to resolve and collect URLs
                urls[field] = await Promise.all(uploadPromises);
            } else {
                console.warn(`No files found for field: ${field}`);
                urls[field] = []; // Optionally store an empty array for that field
            }
        }

        return urls; // Return the accumulated URLs
    }
}
