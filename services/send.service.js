import Utility from "../utils/util.js";
import { Common } from "./common.service.js";
import { formatMessage, textMessage } from "./message.service.js";
import { Resp } from "./response.service.js";
import { WhatsappService } from "./whatsapp.service.js";

export class SendMessageService {
    constructor() {
        this.wa = new WhatsappService();
        this.utils = new Utility();
    }

    async sendMessage({ req, res }) {
        return new Promise(async (resolve, reject) => {
            console.log('START')
            console.log('body', JSON.stringify(req.body))
            try {
                const { to, type = 'text', language = 'en', options = {} } = req.body
                const { interactiveType, body, header, footer, buttons, rows } = options;
                const lang = language || 'en';

                let payload = { type };

                // ======== Resolve body ========
                if (body?.name) {
                    const bodyTemplate = this.getLocalizedText(body.name, lang);
                    payload.message = this.injectVariables(bodyTemplate, body.mapper);
                    payload.preview_url = body?.preview_url || false;
                }

                // ======== Resolve header ========
                if (header?.name) {
                    const headerTemplate = this.getLocalizedText(header.name, lang);
                    payload.header = this.injectVariables(headerTemplate, header.mapper);
                }

                // ======== Resolve footer ========
                if (footer?.name) {
                    const footerTemplate = this.getLocalizedText(footer.name, lang);
                    payload.footer = this.injectVariables(footerTemplate, footer.mapper);
                }

                // ======== Handle Interactive Message Types ========
                if (type === 'interactive') {
                    switch (interactiveType) {
                        case 'button':
                            payload.type = 'button';
                            payload.buttons = this.resolveButtons(buttons, lang);
                            break;

                        case 'list':
                            payload.type = 'list';
                            payload.button = this.getLocalizedText(options?.buttonTitle || 'viewOptions', lang);
                            payload.sections = this.resolveListSections(rows, lang);
                            break;

                        case 'cta_url':
                            payload.type = 'cta_url';
                            payload.cta_url = {
                                name: 'cta_url',
                                parameters: {
                                    url: options.url.toString(),
                                    display_text: this.getLocalizedText(options.buttonTitle, lang)
                                }
                            };
                            break;

                        default:
                            throw new Error(`Unknown interactiveType: ${interactiveType}`);
                    }
                }

                console.log('payload', payload)
                // Format the message before sending
                const formatted = formatMessage(payload, type);

                
                console.log('formatted', formatted)
                const response = await this.wa.sendMessage(to.replace('+', ''), formatted);
                console.log('response', response)
                resolve({
                    response,
                    message: `Message sent successfully to ${to}`,
                    field: 'success',
                })

            } catch (err) {
                console.error('Error in SendMessageService:', err);
                reject({ status: 'error', message: err.message });
            }
        })
    }

    /**
     * ===== Utility Methods =====
     */

    getLocalizedText(key, lang, fallbackLang = 'en') {
        if (!textMessage[key]) return key;
        return textMessage[key][lang] || textMessage[key][fallbackLang] || textMessage[key].default || key;
    }

    injectVariables(template, mapper = {}) {
        if (!template || typeof template !== 'string') return template;
        return template.replace(/{{(.*?)}}/g, (_, key) => mapper[key.trim()] ?? '');
    }

    resolveButtons(buttons = [], lang) {
        return buttons.map(btn => ({
            type: 'reply',
            reply: {
                id: btn.id,
                title: this.getLocalizedText(btn.title, lang)
            }
        }));
    }

    resolveListSections(rows = [], lang) {
        return rows.map(section => ({
            title: this.getLocalizedText(section.title, lang),
            rows: section.items.map(row => ({
                id: row.id,
                title: this.getLocalizedText(row.title, lang),
                description: this.getLocalizedText(row.description, lang)
            }))
        }));
    }
}
