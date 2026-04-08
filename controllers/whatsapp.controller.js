import { stringify } from "uuid";
import { errorMessage, formatMessage } from "../services/message.service.js";
import { WhatsappService } from "../services/whatsapp.service.js";
import { SendMessageService } from "../services/send.service.js";
import { WhatsAppMessageParser } from "../services/parser.service.js";

export async function sendMessageEnd(req, res, next) {
    const send = new SendMessageService(req, res);
    return send.sendMessage({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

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
    const msgParser = new WhatsAppMessageParser();
    try {
        const { contacts, messages } = req.body;

        if (!contacts || !messages) {
            return sendResponse(res, 400, "Bad Request");
        }

        const isNewMessage = await wa.isNewMessage(messages[0].id);

        // wa.messageId = messages[0].id

        if (!isNewMessage && false) {
            console.log('is not new message')
            return sendResponse(res, 200);
        } else {
            // **** no need to replay indicator as it is done by n8n before reaching here
            // const replyingQuery = {
            //     messaging_product: "whatsapp",
            //     status: "read",
            //     message_id: messages[0].id,
            //     typing_indicator: {
            //         type: "text"
            //     }
            // }

            // // informing user that we are replying
            // await wa.sendMessage(contacts[0].wa_id, replyingQuery)

            // set userinfo
            await wa.upsertUserConvoInfo({ cxPhone: contacts[0].wa_id });
            console.log("wwwwwwwwwwww")
            // check if the message type and extract the message string
            const userMessage = messages[0].text?.body || messages[0].interactive?.button_reply?.id || messages[0].interactive?.list_reply?.id || messages[0].button?.payload;
            console.log({ userMessage })
            // parse the message to extract the content and the code
            const { code, content, error } = msgParser.parse(userMessage);

            console.log({ code, content, error })
            if (error) {
                throw new Error(code);
            } else {
                const response = await wa.handleMessage(code, content)
                if (response) {
                    console.log('has send message and here is the response', response)
                    return sendResponse(res, 200);
                } else {
                    return sendResponse(res, 404, "Not Found");
                }
            }
        }
    } catch (err) {
        console.error("Error in initWaMessage:", err);
        const user_lang = wa.user.lang === 'dfault' ? 'en' : wa.user.lang
        const getErrorMessage = (errorMessage[err?.message] || errorMessage.UNEXPECTED_ERROR)[user_lang];
        await wa.sendMessage(wa.user.phone, formatMessage(getErrorMessage));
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