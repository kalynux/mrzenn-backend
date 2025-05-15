// export class WhatsAppMessageParser {
//     constructor() {
//         // Define validation patterns (updated to be more flexible)
//         this.patterns = {
//             product: /^@product:\s*P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
//             address: /^@address:.{1,30}$/,  // Content will be validated separately
//             name: /^@name:.{1,30}$/,
//             tel: /^@tel:.+$/,               // Content will be validated separately
//             interested: /^@interested$/,
//             more_options: /^@more_options$/,
//             faq: /^@faq:.+$/,               // Content will be validated separately
//             lang: /^@lang(?::[a-z]{2})?$/,
//         };

//         // Content validation patterns
//         this.contentPatterns = {
//             product: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
//             address: /^[a-zA-Z0-9\s,.-]{1,30}$/,
//             name: /^[a-zA-Z\s]{1,30}$/,
//             tel: /^\+\d{1,4}\d{6,14}$/,
//             faq: /^[1-9]\d*$/,
//             lang: /^(en|fr)?$/i
//         };
//     }

//     parse(message) {
//         if (typeof message !== 'string' || !message.startsWith('@')) {
//             return this._error('INVALID_FORMAT');
//         }

//         // Normalize the message (handle messy spacing)
//         const normalized = this._normalizeMessage(message);

//         console.log({ normalized })

//         // Extract command and content
//         const [command, content] = this._extractCommandAndContent(normalized);

//         console.log({ command, content })

//         // Validate the command structure
//         if (!command || !this._isValidCommand(command, normalized)) {
//             return this._error('INVALID_COMMAND');
//         }

//         // Special case for commands without content
//         if (['interested', 'more_options'].includes(command)) {
//             return this._formatResponse(command, null);
//         }

//         // console.log("contentValidity", this._validateContent(command, content))
//         // Validate content
//         if ((command !== 'lang' && !content) || !this._validateContent(command, content)) {
//             return this._error('INVALID_CONTENT');
//         }

//         return this._formatResponse(command, content);
//     }

//     _normalizeMessage(message) {
//         // Handle cases like "@ address : content" → "@address:content"
//         return message.trim()
//             .replace(/\s*@\s*/, '@')       // Fix "@ command"
//             .replace(/\s*:\s*/, ':')       // Fix "command : content"
//             .replace(/\s+/g, ' ');          // Collapse multiple spaces
//     }

//     _extractCommandAndContent(message) {
//         const parts = message.split(':');
//         const command = (parts[0].trim().toLowerCase()).slice(1);
//         const content = parts.slice(1).join(':').trim();
//         return [command, content];
//     }

//     _isValidCommand(command, fullMessage) {
//         // Check if the full message matches the command pattern
//         return Object.entries(this.patterns).some(
//             ([cmd, regex]) => {
//                 console.log(cmd, command, regex, fullMessage)
//                 return cmd === command && regex.test(fullMessage)
//             }
//         );
//     }

//     _validateContent(command, content) {
//         // Skip validation for commands without content
//         if (!this.contentPatterns[command]) return true;

//         // Special handling for product code (case normalization)
//         if (command === 'product') {
//             return this.contentPatterns.product.test(content.toUpperCase());
//         }

//         if (command === 'lang') {
//             return this.contentPatterns.lang.test(content.toLowerCase());
//         }

//         return this.contentPatterns[command].test(content);
//     }

//     _formatResponse(command, content) {
//         // Special formatting for different command types
//         switch (command) {
//             case 'product':
//                 return {
//                     code: command,
//                     content: content.toUpperCase() // Ensure consistent case
//                 };
//             case 'faq':
//                 return {
//                     code: command,
//                     content: parseInt(content)
//                 };
//             case 'lang':
//                 return {
//                     code: command,
//                     content: content.toLowerCase()
//                 };
//             default:
//                 return {
//                     code: command,
//                     content: content
//                 };
//         }
//     }

//     _error(code) {
//         return {
//             error: true,
//             code,
//             timestamp: new Date().toISOString()
//         };
//     }

//     // Static validators (can be used outside the parser)
//     static validatePhone(phone) {
//         return /^\+\d{1,4}\d{6,14}$/.test(phone);
//     }

//     static validateProductCode(code) {
//         return /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i.test(code);
//     }
// }



// Adding a new command type (can be done externally if you make commandDefinitions public)
// parser.commandDefinitions.payment_method = {
//     pattern: /^@payment_method:(cash|mobile)$/,
//     contentPattern: /^(cash|mobile)$/i
// };

// Example of adding a new command
// payment_method: {
//     pattern: /^@payment_method:(cash|mobile)$/,
//     contentPattern: /^(cash|mobile)$/i
// }

export class WhatsAppMessageParser {
    constructor() {
        this.commandDefinitions = {
            // Commands with content
            // product: {
            //     pattern: /^@product:\s*P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
            //     contentPattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
            //     contentTransformer: (content) => content.toUpperCase()
            // },
            product: {
                pattern: /^@product:\s*P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                contentValidation: {
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content.toUpperCase()
                }
            },
            address: {
                pattern: /^@address:.{1,30}$/,
                contentValidation: {
                    pattern: /^[a-zA-Z0-9\s,.-]{1,30}$/
                },
            },
            name: {
                pattern: /^@name:.{1,30}$/,
                contentValidation: {
                    pattern: /^[a-zA-Z\s]{1,30}$/
                },
            },
            tel: {
                pattern: /^@tel:.+$/,
                contentValidation: {
                    pattern: /^\+\d{1,4}\d{6,14}$/
                },
            },

            // Commands with optional content
            lang: {
                pattern: /^@lang(?::[a-z]{2})?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^(en|fr)?$/i,
                    transformer: (content) => content.toLowerCase()
                },
            },
            interested: {
                pattern: /^@interested(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            home_delivery: {
                pattern: /^@home_delivery(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            pickup: {
                pattern: /^@pickup(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            more_options: {
                pattern: /^@more_options(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            gallery: {
                pattern: /^@gallery(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            faq: {
                pattern: /^@faq(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                },
            },
            vendor_contact: {
                pattern: /^@vendor_contact(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                },
            },
            more_from_vendor: {
                pattern: /^@more_from_vendor(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i,
                    transformer: (content) => content?.toUpperCase()
                },
            },

            // Commands that never have content
            help: {
                pattern: /^@help$/,
                contentValidation: null
            }
        };
    }

    // parse(message) {
    //     if (typeof message !== 'string' || !message.startsWith('@')) {
    //         return this._error('INVALID_FORMAT');
    //     }

    //     const normalized = this._normalizeMessage(message);
    //     const [command, content] = this._extractCommandAndContent(normalized);

    //     // Validate command exists
    //     if (!this.commandDefinitions[command]) {
    //         return this._error('INVALID_COMMAND');
    //     }

    //     const commandDef = this.commandDefinitions[command];

    //     // Validate pattern matches
    //     if (!commandDef.pattern.test(normalized)) {
    //         return this._error('INVALID_COMMAND_FORMAT');
    //     }

    //     // Handle commands without content
    //     if (commandDef.hasContent === false) {
    //         return this._formatResponse(command, null);
    //     }

    //     // Validate content exists for commands that require it
    //     if (!content && commandDef.hasContent !== false) {
    //         return this._error('MISSING_CONTENT');
    //     }

    //     // Validate content pattern if exists
    //     if (commandDef.contentPattern && !commandDef.contentPattern.test(content)) {
    //         return this._error('INVALID_CONTENT');
    //     }

    //     // Transform content if transformer exists
    //     const transformedContent = commandDef.contentTransformer
    //         ? commandDef.contentTransformer(content)
    //         : content;

    //     return this._formatResponse(command, transformedContent);
    // }

    parse(message) {
        if (typeof message !== 'string' || !message.startsWith('@')) {
            return this._error('INVALID_FORMAT');
        }

        const normalized = this._normalizeMessage(message);
        const [command, content] = this._extractCommandAndContent(normalized);

        // Validate command exists
        if (!this.commandDefinitions[command]) {
            return this._error('INVALID_COMMAND');
        }

        const commandDef = this.commandDefinitions[command];

        // Validate pattern matches
        if (!commandDef.pattern.test(normalized)) {
            return this._error('INVALID_COMMAND_FORMAT');
        }

        // Handle commands that never have content
        if (commandDef.contentValidation === null) {
            if (content) {
                return this._error('UNEXPECTED_CONTENT');
            }
            return this._formatResponse(command, null);
        }

        // Handle optional content
        if (commandDef.contentValidation.optional) {
            if (!content) {
                return this._formatResponse(command, null);
            }
            // Validate content if provided
            if (!commandDef.contentValidation.pattern.test(content)) {
                return this._error('INVALID_CONTENT');
            }
            const transformedContent = commandDef.contentValidation.transformer
                ? commandDef.contentValidation.transformer(content)
                : content;
            return this._formatResponse(command, transformedContent);
        }

        // Handle required content
        if (!content) {
            return this._error('MISSING_CONTENT');
        }
        if (!commandDef.contentValidation.pattern.test(content)) {
            return this._error('INVALID_CONTENT');
        }
        const transformedContent = commandDef.contentValidation.transformer
            ? commandDef.contentValidation.transformer(content)
            : content;
        return this._formatResponse(command, transformedContent);
    }

    _normalizeMessage(message) {
        return message.trim()
            .replace(/\s*@\s*/, '@')
            .replace(/\s*:\s*/, ':')
            .replace(/\s+/g, ' ');
    }

    _extractCommandAndContent(message) {
        const parts = message.split(':');
        const command = parts[0].trim().toLowerCase().slice(1);
        const content = parts.slice(1).join(':').trim();
        return [command, content];
    }

    _formatResponse(command, content) {
        return {
            code: command,
            content,
            timestamp: new Date().toISOString()
        };
    }

    _error(code) {
        return {
            error: true,
            code,
            timestamp: new Date().toISOString()
        };
    }

    // Static validators
    static validatePhone(phone) {
        return /^\+\d{1,4}\d{6,14}$/.test(phone);
    }

    static validateProductCode(code) {
        return /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i.test(code);
    }
}