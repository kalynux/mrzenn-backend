import { Resp } from '../services/response.service.js';
import { UploadService } from '../services/upload.service.js';
import fileProperties from '../constants/file.constant.js';

export async function getFile(req, res, next) {
    try {
        const resp = new Resp();
        const upload = new UploadService(req, res, next);

        const { newFileProps, newFilePropsLimits } = fileProperties.product

        const fileObject = newFileProps.map(fileProps => fileProps.field === 'gallery' ? ({ ...fileProps, maxNumber: Number(req?.imagesPerProduct) || fileProps.maxNumber }) : fileProps);
        const customLimits = { ...newFilePropsLimits, files: req?.imagesPerProduct ? Number(req?.imagesPerProduct) + 1 : newFilePropsLimits.files };

        upload.conditions = fileObject;
        const multerMiddleware = upload.getMultFile({ customLimits });
        multerMiddleware.fields(upload.multerFields)(req, res, async (err) => {
            if (err) {
                console.log({ err });
                console.log(err.code && !err.status);
                if (err.code && !err.status) {
                    if (err.code == 'LIMIT_UNEXPECTED_FILE') {
                        return res.send(
                            resp.getRes(
                                resp.setCustomRes({
                                    response: resp.getError('file', 'FileTooMany'),
                                    message: `Acceptable number of files is maximum ${fileObject[0].maxNumber} ${fileObject[0].field} and/or ${fileObject[1].maxNumber} ${fileObject[1].field}`,
                                    field: 'message',
                                })
                            )
                        );
                    } else if (err.code == 'LIMIT_FILE_SIZE') {
                        return res.send(
                            resp.getRes(
                                resp.setCustomRes({
                                    response: resp.getError('file', 'fileTooLarge'),
                                    message: `Acceptable size of files is maximum ${upload.formatFileSize(
                                        customLimits.fileSize
                                    )}`,
                                    field: 'message',
                                })
                            )
                        );
                    } else if (err.code == 'LIMIT_FILE_COUNT') {
                        return res.send(
                            resp.getRes(
                                resp.setCustomRes({
                                    response: resp.getError('file', 'FileTooMany'),
                                    message: `Acceptable number of files is maximum ${customLimits.files} files`,
                                    field: 'message',
                                })
                            )
                        );
                    }
                    return res.send(resp.getRes(resp.getError(undefined, undefined, err)));
                }
                return res.send(resp.getRes(err));
            }
            const { success, message } = await upload.checkFileType(req.files);
            if (!success) {
                return res.send(resp.getRes(message || resp.getError()));
            }
            req.saveFile = async (params) => await upload.storeFiles(params);
            next();
        });
    } catch (error) {
        console.log("Error in getFile", error)
        throw new Error(error);
    }
}
