import fs from "fs";
import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { NotificationService } from "./notification.service.js";
import { Resp } from './response.service.js';
import bcrypt from 'bcrypt';
import { languageMessage, textMessage } from "./message.service.js";
import got from "got";
import { CodeExecutor } from "./waCodeExecutor.service.js";
import redis from 'redis';
import redisClient from "../managers/redis.manager.js";
import { WhatsAppMessageParser } from "./parser.service.js";


export class WhatsappService extends WhatsAppMessageParser {
    constructor(req, res, next) {
        super();
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0, notchRecipientId: 0, bottles: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.openConversationTime = 23 * 60 * 60; // 24 hours
        this._user = {
            lang: 'dfault',
            phone: null,
            name: null,
        }
        this.redis = redisClient;
        this.codeEx = new CodeExecutor(this.redis, this._user);
    }

    set user(newUser) {
        this._user = newUser;
        this.codeEx.user = newUser;
        return this._user
    }

    async isNewMessage(messagesId) {
        const key = `whatsapp_message_id:${messagesId}`
        const exists = await this.redis.exists(key);
        if (exists === 1) {
            return false;
        } else {
            await this.redis.set(key, 'processed');
            await this.redis.expire(key, 2 * 60 * 60); // Set 2h TTL
            return true;
        }
    }

    async sendMessage(to, message) {
        const url = process.env.WHATSAPP_API_URL;
        const headers = {
            'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json'
        }
        const response = await got.post(url, {
            headers,
            json: { ...message, ...(to ? { to } : {}) },
            throwHttpErrors: false
        }).json();

        return response;
    }

    async updateConversation(customerNumber, lang = this._user.lang) {
        const key = `whatsapp:${customerNumber}`;
        await this.redis.set(key, lang);
        await this.redis.expire(key, this.openConversationTime); // Set 24h TTL
    }

    async isWithin24hrWindow(customerNumber) {
        const key = `whatsapp:${customerNumber}`;
        const exists = await this.redis.exists(key);
        return exists === 1;
    }

    async hasSendTemplate(customerNumber, template) {
        const key = `whatsapp:${template}:${customerNumber}`;
        const exists = await this.redis.get(key);
        if (exists) {
            return true
        } else {
            await this.redis.set(key, 1);
            await this.redis.expire(key, this.openConversationTime);
            return false
        }
    }

    async getUserLanguage(customerNumber) {
        const key = `whatsapp:${customerNumber}`;
        const lang = await this.redis.get(key);
        if (!lang) {
            const user_lang = await this.codeEx.getUserLanguage(customerNumber);
            if (!user_lang) {
                return this._user.lang;
            } else {
                await this.redis.set(key, user_lang);
                await this.redis.expire(key, this.openConversationTime); // Set 24h TTL
                return user_lang;
            }
        } else {
            return lang;
        };
    }

    async handleMessage(code, content) {
        // save the product context
        // necessary as although we have ont yet done a query to get teh actual product we will have the code for next query
        if (code === 'product') {
            await this.codeEx.updateConversationCode({
                customerNumber: this._user.phone,
                code: 'product_code',
                content: typeof content === 'string' ? content : JSON.stringify(content),
            })
        }

        // ask user language if default or non
        if ((!this._user.lang || this._user.lang === 'dfault') && code !== 'lang') {
            return await this.sendMessage(this._user.phone, languageMessage);
        }

        const { error, data } = await this.codeEx[code](code, content);
        const user_message = this.personalCommands.includes(code) ? 'user_message' : `@${code}${content && ':' + content}`;

        const bot_response = error
            ? this.personalCommands.includes(code) ? 'bot_generated_message' : data
            : Array.isArray(data)
                ? this.personalCommands.includes(code)
                    ? 'bot_generated_message'
                    : data.map(this.getMessage).join('\n—————————————————————\n')
                : this.personalCommands.includes(code)
                    ? 'bot_generated_message'
                    : this.getMessage(data);

        // saved the conversion
        await this.codeEx.savedUserConversation({ message: user_message, response: bot_response, type: error ? 'error' : code })

        if (error) {
            throw new Error(data);
        } else {
            if (Array.isArray(data)) {
                for (const message of data) {
                    await this.sendMessage(this._user.phone, message);
                    await new Promise(resolve => setTimeout(resolve, 1500)); // 1-second delay
                }
                return "send";
            }
            return await this.sendMessage(this._user.phone, data);
        }
    }

    getMessage = (item) => [
        item.text?.body,
        item.image?.link,
        item.image?.caption,
        item.contacts,
        item.interactive
            ? [
                item.interactive.header?.text || item.interactive.header?.link,
                item.interactive.body?.text,
                item.interactive.footer?.text,
            ].filter(Boolean).join('\n')
            : null,
        item.reaction
    ].filter(Boolean).join('\n');
}