import fs from 'fs';
import { frontEndErrors } from '../constants/error.constant.js';

class ErrorHandler {
    constructor(err, req, res, next) {
        this.errors = [];
    }

    getErrorByRef(from, ref, context) {
        try {
            const error = frontEndErrors[from][ref];
            this.handle(error, context);
            return error;
        } catch (err) {
            console.log(err);
        }
    }

    getErrorByStatus(from, status, context) {
        try {
            const error =
                Object.values(frontEndErrors[from]).find((error) => error.status === status) || null;
            this.handle(error, context);
            return error;
        } catch (err) {
            console.log(err);
        }
    }

    getErrorByCode(from, code, context) {
        try {
            const source = this.getSource(from);
            const error = Object.values(frontEndErrors[from]).find((error) => error.code === code) || null;
            this.handle(error, context);
            return error;
        } catch (err) {
            console.log(err);
        }
    }

    handle(error, context) {
        try {
            const errorObject = {
                message: error?.message || 'Unknown',
                status: error?.status || 'Unknown',
                code: error?.code || 'Unknown',
                ...(!!context ? { context: context } : {}),
                timestamp: new Date(),
            };
            this.errors.push(errorObject);
            this.logErrorsToFile();
        } catch (err) {
            console.log(err);
        }
    }

    getAllErrors() {
        return this.errors;
    }

    logErrorsToFile(error, from) {
        const filePath = 'logs/error-log.txt';
        if (!!error) {
            // ///////////
            console.log(error);
            // ///////////
            const errorLog = `${this.getDashDivider()}${new Date().toISOString()} - \nMessage: ${Array.isArray(error) || typeof error === 'object' ? JSON.stringify(error, null, 2) : error.toString()}\nFrom: ${(
                from ||
                error?.stack ||
                'NO SOUREC WAS SET'
            ).toString()}${this.getDashDivider()}`;
            return fs.appendFile(filePath, errorLog, (err) => {
                if (err) {
                    console.error('Error writing to log file:', err);
                }
            });
        }

        const errorLog = this.errors
            .map((error) => {
                return `${this.getDashDivider()}${error.timestamp.toISOString()} - \nMessage: ${error.message
                    } \nCode Status: ${error.status} \nBack-Office Code: ${error.code
                    } \nContext: ${JSON.stringify(error?.context)} \n`;
            })
            .join(this.getDashDivider());

        fs.appendFile(filePath, errorLog, (err) => {
            if (err) {
                console.error('Error writing to log file:', err);
            }
        });
    }

    getDashDivider() {
        return '\n----------------------------------------------------------------------\n';
    }
}

const errorHandler = new ErrorHandler();

export default errorHandler;
