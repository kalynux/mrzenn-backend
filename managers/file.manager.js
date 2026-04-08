import fs from 'fs';
import {promises as fsp} from 'fs';
import dotenv from 'dotenv';
import Utility from '../utils/util.js';
import got from 'got';
import * as fileType from 'file-type';
import FirebaseService from '../services/firebase.service.js';
import { title } from 'process';
import { Readable } from 'stream';
dotenv.config();

const utils = new Utility();

export default class FileManager {
    constructor() {
        this.defaultMimes = {
            image: ['image/jpeg', 'image/png'],
            video: ['video/mpeg', 'video/mp4', 'video/x-msvideo', 'video/quicktime'],
            document: ['application/pdf', 'text/csv'],
        };
        this.allowedFiles = [];
        this.allowedFields = [];
        this.allowedMimes = [];
        this.allowedSize = {};
        this.firebase = new FirebaseService();
    }

    get genFileName() {
        return (new Date().toDateString() + '_' + utils.getRandomString(6)).replace(/ /g, '_');
    }

    getFileType(file) {
        if (!file.mimetype) throw new Error('provide a valid file with a MIME type');

        return file.mimetype.split('/')[0];
    }

    flatAcceptedFiles() {
        return Object.values(this.defaultMimes).flat();
    }

    bufferToStream(buffer) {
        const readable = new Readable();
        readable._read = () => { }; // No-op
        readable.push(buffer);
        readable.push(null); // Signal the end of the stream
        return readable;
    }

    async validateFile({ path, url, buffer }) {
        if (path) {
            // buffer = await fs.readFile(path);
            buffer = await fsp.readFile(path);
        } else if (url) {
            // buffer = await got(url, { responseType: 'buffer' });
            const resp = await got(url, { responseType: 'buffer' });
            buffer = resp.body
        } else if (!buffer) {
            return false;
        }

        const type = await fileType.fileTypeFromBuffer(buffer);
        if (type && this.allowedMimes.includes(type.mime)) {
            return true;
        } else {
            return false;
        }
    }

    getGeneratedFileName(name, addons = {}) {
        const timestamp = Date.now();
        const randomString = utils.getRandomString(6);
        const safeName = name.replace(/[^a-zA-Z0-9_.-]/g, '_');
        if (addons?.filetype) {
            return `${addons.filetype}_${timestamp}_${safeName}`;
        }
        return `${randomString}_${timestamp}_${safeName}`;
    }

    getOriginalFileName(generatedName) {
        // Split generated name by the last underscore before the timestamp
        const parts = generatedName.split('_');

        // The original name is everything before the last two parts (randomString and timestamp)
        // Assuming the file name has at least 3 parts (original, random, timestamp)
        if (parts.length < 3) {
            throw new Error('Invalid generated file name format');
        }

        // Join everything except the last two parts
        const originalName = parts.slice(0, parts.length - 2).join('_');

        // Return the original name by replacing underscores back to spaces if needed
        return originalName.replace(/_/g, ' '); // Optional: Convert underscores back to spaces
    }

    canRoleAddResidence(role) {
        const roles = [ROLE.ADMIN, ROLE.HOTEL, ROLE.AGENT, ROLE.SUPER_ADMIN, ROLE];
        return !!roles.includes(role);
    }

    writeInto({ filename = this.genFileName, extension = '.json', data, filepath = 'FILES/' }) {
        return new Promise((resolve, reject) => {
            const path = `${filepath}${filename}${extension}`;
            try {
                const stringedData = JSON.stringify(data);
                fs.writeFile(path, stringedData, (err) => {
                    if (err) return reject(err);
                    return resolve(true);
                });
            } catch (stringedError) {
                reject(stringedError);
                return;
            }
        });
    }

    readFrom({ filename, extension = '.json', filepath = 'FILES/' }) {
        return new Promise((resolve, reject) => {
            if (!filename) {
                reject(new Error('Invalid filename', filename));
                return;
            };
            const path = `${filepath}${filename}${extension}`;
            fs.readFile(path, 'utf8', (err, data) => {
                if (err) {
                    reject(false);
                    return;
                };

                try {
                    const jsonData = JSON.parse(data);
                    resolve(jsonData);
                } catch (parseError) {
                    reject(false);
                };
            });
        });
    };

    formatFileSize(bytes) {
        if (bytes < 0) {
            throw new Error('Size must be a non-negative number.');
        };

        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        if (bytes === 0) return '0 B';

        const index = Math.floor(Math.log(bytes) / Math.log(1024));
        const size = bytes / Math.pow(1024, index);

        return `${size.toFixed(2)} ${sizes[index]}`;
    };

    async saveFile({ file, path, onProgress }) {
        const filetype = this.getFileType(file);
        file.filename = this.getGeneratedFileName(file.originalname, { filetype });
        return await this.firebase.storeFile({ file, path, onProgress });
    };

    async deleteFile({ fileUrl, path, file }) {
        const filePath = this.firebase.getFilePathFromUrl(fileUrl);
        return await this.firebase.deleteFile(filePath);
    };

    async deleteFiles({ fileUrls, path, files }) {
        return await Promise.all(fileUrls.map(async (fileUrl) => {
            const filePath = this.firebase.getFilePathFromUrl(fileUrl);
            return await this.firebase.deleteFile(filePath);
        }));
    };

    async deleteFolder(folderPath) {
        return await this.firebase.deleteAllFilesInFolder(folderPath);
    };
}
