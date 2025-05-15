import xss from "xss";
import mongoSanitize from "express-mongo-sanitize";

// Middleware to sanitize user input in req.body.params, req.query, and req.params
export const Sanitizer = (req, res, next) => {
  try {
    // Sanitize user input in req.body.params
    if (req.body.params) {
      Object.keys(req.body.params).forEach((key) => {
        req.body.params[key] = xss(req.body.params[key]);
      });
    }

    // Sanitize user input in req.query
    if (req.query) {
      Object.keys(req.query).forEach((key) => {
        req.query[key] = xss(req.query[key]);
      });
    }

    // Sanitize user input in req.params
    if (req.params) {
      Object.keys(req.params).forEach((key) => {
        req.params[key] = xss(req.params[key]);
      });
    }

    next();
  } catch (error) {
    console.error("Error occurred in Sanitizer middleware:", error);
    next(error); // Passes the error to the next middleware or error handler
  }
};

// Middleware to sanitize user input using express-mongo-sanitize
export const MongoSanitizer = () => {
  return mongoSanitize({
    replaceWith: "_",
  });
};

// Function to sanitize request data (object or array) using mongoSanitize
export const XSani = (data) => {
  if (!data) return "undefined";
  return xss(data)
};

