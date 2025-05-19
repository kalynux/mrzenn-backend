import { errorMessage, formatMessage, languageMessage } from "../services/message.service.js";
import { WhatsappService } from "../services/whatsapp.service.js";


export async function verifyWAWebhook(req, res, next) {
    console.log(req.query)
    const { hub_mode, hub_verify_token, hub_challenge } = req.query;
    const { VERIFY_TOKEN } = process.env;
    if (hub_mode && hub_verify_token) {
        if (hub_mode === "subscribe" && hub_verify_token === VERIFY_TOKEN) {
            console.log("WEBHOOK_VERIFIED");
            return res.status(200).send(hub_challenge);
        } else {
            console.log("WEBHOOK_NOT_VERIFIED");
            return res.sendStatus(403);
        }
    } else {
        console.log("WEBHOOK_NOT_VERIFIED");
        return res.sendStatus(403);
    }
}


export async function initWaMessage(req, res, next) {
    res.status(200).send("OK");
    const wa = new WhatsappService(req, res);
    try {
        const { contacts, messages } = req.body.entry[0].changes[0].value;

        if (!contacts || !messages) {
            console.log("No contacts or messages found in the request body.");
            return sendResponse(res, 400, "Bad Request");
        }

        console.log(JSON.stringify(messages, null, 2))


        const isNewMessage = await wa.isNewMessage(messages[0].id);

        console.log({ isNewMessage })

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
            
            // info user about replying
            await wa.sendMessage(contacts[0].wa_id, replyingQuery)
            
            // get user and set user information
            const user_lang = await wa.getUserLanguage(messages[0].from);
            console.log({ user_lang })
            wa.user = {
                lang: user_lang || 'dfault',
                phone: contacts[0].wa_id,
                name: contacts[0].profile.name,
            };
            await wa.updateConversation(messages[0].from, user_lang);

            // check if the message is a button reply
            const userMessage = messages[0].text?.body || messages[0].interactive?.button_reply?.id || messages[0].interactive?.list_reply?.id;
            console.log({ userMessage })
            const { code, content, error } = wa.parse(userMessage);
            console.log({ code, content, error })
            if (error && code) {
                throw new Error(code);
            } else {
                const response = await wa.handleMessage(code, content)
                console.log({ response, CALLINGHANDLEMESSAGE: 'CALLINGHANDLEMESSAGE' })
                if (response) {
                    return sendResponse(res, 200);
                } else {
                    return sendResponse(res, 404, "Not Found");
                }


                // 

                // if (!user_lang || user_lang === 'dfault') {
                //     const response = await wa.sendMessage(messages[0].from, languageMessage);
                //     console.log({ response: JSON.stringify(response, null, 2) })
                //     return sendResponse(res, 200);
                // } else {
                //     wa.user = {
                //         lang: user_lang,
                //         phone: contacts[0].wa_id,
                //         name: contacts[0].profile.name,
                //     };
                //     return await wa.handleMessage(messages[0], contacts);
                // }
            }
        }
    } catch (err) {
        console.error("Error in initWaMessage:", err);
        const user_lang = wa._user.lang === 'dfault' ? 'en' : wa._user.lang
        const getErrorMessage = (errorMessage[err?.message] || errorMessage.UNEXPECTED_ERROR)[user_lang];
        console.log({ getErrorMessage })
        console.log({ FormatedText: formatMessage(getErrorMessage) })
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