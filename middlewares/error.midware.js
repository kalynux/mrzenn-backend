import dotenv from 'dotenv';
import errorHandler from "../managers/error.manager.js";
dotenv.config();

const midErrorHandler = (err, req, res, next) => {
    console.log("CAUGHT ERROR")
    // Log the error details for debugging (more verbose in development)
    if (process.env.NODE_ENV === 'development') {
        console.error(err.stack); // Log stack trace if in development mode
    }

    errorHandler.logErrorsToFile(err);

    // Create a custom response based on the environment
    const statusCode = err.status || 500; // Default to 500 for internal server error
    const response = {
        status: 'error',
        message: 'Something went wrong! Please try again later.',
        ...(process.env.NODE_ENV === 'development' && { // In development, show more details
            stack: err.stack,
            path: req.originalUrl,
            method: req.method,
            message: err.message
        }),
    };
    res.status(statusCode).json(response);
};

export default midErrorHandler