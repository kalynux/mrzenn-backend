import errorHandler from '../managers/error.manager.js';

export class Resp {
    constructor() { }

    getRes(message = 'how are you?') {
        const result = {
            res: message?.status || 'OK',
            message: message?.message || message,
            ...(message?.code ? { code: message.code } : {}),
        };
        return result;
    }

    getError(from = 'unknown', ref = 'unknown', error) {
        !!error && errorHandler.logErrorsToFile(error);
        const result = errorHandler.getErrorByRef(from, ref);
        if (typeof error === 'string') result.message = error;
        return result;
    }

    setCustomRes({ response, message, field }) {
        const result = { ...response, [field || 'extMsg']: message };
        return result;
    }
}
