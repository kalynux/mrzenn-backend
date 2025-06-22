import { stringify } from "uuid";
import { errorMessage, formatMessage, languageMessage } from "../services/message.service.js";
import { CodeExecutor } from "../services/waCodeExecutor.service.js";
import { WhatsappService } from "../services/whatsapp.service.js";


export async function verifyWAWebhook(req, res, next) {
    const { hub_mode, hub_verify_token, hub_challenge } = req.query;
    const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
    if (hub_mode && hub_verify_token) {
        if (hub_mode === "subscribe" && hub_verify_token === VERIFY_TOKEN) {
            return res.status(200).send(hub_challenge);
        } else {
            return res.sendStatus(403);
        }
    } else {
        return res.sendStatus(403);
    }
}


export async function initWaMessage(req, res, next) {
    res.status(200).send("OK");
    const wa = new WhatsappService(req, res);
    try {
        const { contacts, messages } = req.body.entry[0].changes[0].value;

        if (!contacts || !messages) {
            return sendResponse(res, 400, "Bad Request");
        }

        const isNewMessage = await wa.isNewMessage(messages[0].id);

        CodeExecutor.messageId = messages[0].id

        if (!isNewMessage) {
            return sendResponse(res, 200);
        } else {
            const replyingQuery = {
                messaging_product: "whatsapp",
                status: "read",
                message_id: messages[0].id,
                typing_indicator: {
                    type: "text"
                }
            }

            // informing user that we are replying
            await wa.sendMessage(contacts[0].wa_id, replyingQuery)

            // get user and set user information
            const user_lang = await wa.getUserLanguage(messages[0].from);
            wa.user = {
                lang: user_lang || 'dfault',
                phone: contacts[0].wa_id,
                name: contacts[0].profile.name,
            };
            await wa.updateConversation(messages[0].from, user_lang);

            // check if the message is a button reply
            const userMessage = messages[0].text?.body || messages[0].interactive?.button_reply?.id || messages[0].interactive?.list_reply?.id || messages[0].button?.payload;
            // parse the message to extract the content and the code
            const { code, content, error } = wa.parse(userMessage);

            // update the vendor plan



            if (error && code) {
                throw new Error(code);
            } else {
                const response = await wa.handleMessage(code, content)
                if (response) {
                    return sendResponse(res, 200);
                } else {
                    return sendResponse(res, 404, "Not Found");
                }
            }
        }
    } catch (err) {
        console.error("Error in initWaMessage:", err);
        const user_lang = wa._user.lang === 'dfault' ? 'en' : wa._user.lang
        const getErrorMessage = (errorMessage[err?.message] || errorMessage.UNEXPECTED_ERROR)[user_lang];
        await wa.sendMessage(wa._user.phone, formatMessage(getErrorMessage));
        return sendResponse(res, 200);
    }
}

const sendResponse = (res, statusCode, message = 'OK') => {
    if (res.headersSent) {
        return console.log("Headers already sent, not sending response again.");
    } else {
        return res.status(statusCode).send(message);
    }
}