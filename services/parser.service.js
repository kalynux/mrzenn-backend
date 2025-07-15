export class WhatsAppMessageParser {
    constructor() {
        this.personalCommands = ['reset_password', 'help']

        this.commandDefinitions = {
            product: {
                pattern: /^@product:\s*[A-Z]{3,}-[A-Z]{2}\d$/i,
                contentValidation: {
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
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
            reset_password: {
                pattern: /^@reset_password:([a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)$/,
                contentValidation: {
                    pattern: /^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/,
                    transformer: (content) => content.trim() // JWT should not be modified
                }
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
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            home_delivery: {
                pattern: /^@home_delivery(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            pickup: {
                pattern: /^@pickup(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            more_options: {
                pattern: /^@more_options(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            gallery: {
                pattern: /^@gallery(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                }
            },
            faq: {
                pattern: /^@faq(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                },
            },
            vendor_contact: {
                pattern: /^@vendor_contact(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                },
            },
            more_from_vendor: {
                pattern: /^@more_from_vendor(?::.+)?$/,
                contentValidation: {
                    optional: true,
                    pattern: /^[A-Z]{3,}-[A-Z]{2}\d$/i,
                    transformer: (content) => content?.toUpperCase()
                },
            },
            get_my_order: {
                pattern: /^@get_my_order:\s*(\{.*\})$/,
                contentValidation: {
                    pattern: /^\{.*\}$/,
                    transformer: (content) => JSON.parse(content.trim())
                }
            },
            agent_has_seen: {
                pattern: /^@agent_has_seen:\s*([a-fA-F0-9]{24})$/,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim()
                }
            },
            agent_on_way: {
                pattern: /^@agent_on_way:\s*([a-fA-F0-9]{24})$/,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim()
                }
            },
            check_order_status: {
                pattern: /^@check_order_status:\s*([a-fA-F0-9]{24})$/,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim()
                }
            },
            mark_as_delivered: {
                pattern: /^@mark_as_delivered:\s*([a-fA-F0-9]{24})$/,
                contentValidation: {
                    pattern: /^[a-fA-F0-9]{24}$/,
                    transformer: (content) => content.trim()
                }
            },

            // Commands that never have content
            help: {
                pattern: /^@help$/,
                contentValidation: null
            }
        };
    }

    parse(message) {
        if (typeof message !== 'string') {
            return this._error('INVALID_FORMAT');
        }

        // update the command if it starts with "/"
        if (message.trim().startsWith('/')) {
           message = message.replace(/^\/+/, '@');
        }

        // Handle messages that don't start with @
        if (!message.trim().startsWith('@')) {
            return this._formatResponse('ai', message.trim());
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
        return /^[A-Z]{3,}-[A-Z]{2}\d$/i.test(code);
    }
}