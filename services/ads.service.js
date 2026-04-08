import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { NotificationService } from "./notification.service.js";
import { Resp } from './response.service.js';
import { formatMessage, notificationMessage, textMessage } from "./message.service.js";
import { WhatsappService } from "./whatsapp.service.js";
import redisClient from "../managers/redis.manager.js";
import Products_v1 from "../models/products_v1.model.js";
import { ProductService } from "./product.service.js";

export class AdsService {
    constructor(req = {}, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.wa = new WhatsappService()
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0, notchRecipientId: 0, bottles: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
        this.products = new ProductService();
        this.redis = redisClient;
        this.db1Client = null;
        this.db1ClientConnecting = null;
        this.STATE_TTL = 86400;
        this.DAILY_TOKENS = 200000;
    }

    // check user plan : does plan allow ads
    // get users ads-state
    // should send ads or send request to show ads
    // get a product from products that qualify for ads
    // notify vendor of the product being displayed for the ads

    // on approved, show ads and notify vendor

    // notification should include if the ads was on approval shown or forced.
    // notification should keep track of the user who viewd the ads and thier next action toward the ads

    ensureDb1Client() {
        if (this.db1Client && this.db1Client.isOpen) return this.db1Client;
        if (this.db1ClientConnecting) return this.db1ClientConnecting;

        // duplicate the shared client to avoid changing the global client's DB
        this.db1Client = redisClient.duplicate();
        this.db1ClientConnecting = (async () => {
            await this.db1Client.connect();
            try {
                // select logical DB 1; some Redis providers may not support this
                await this.db1Client.select(1);
            } catch (err) {
                console.error('Failed to select Redis DB 1:', err);
                throw err;
            }
            this.db1ClientConnecting = null;
            return this.db1Client;
        })();

        return this.db1ClientConnecting;
    }

    keyFor(phone) {
        return `ads_state:${phone}`;
    }

    async getState(phone) {
        const client = await this.ensureDb1Client();
        const key = this.keyFor(phone);
        const raw = await client.get(key);
        if (!raw) return await this.initState(phone);
        try {
            return JSON.parse(raw);
        } catch (err) {
            // If data is corrupted, remove it and return null
            console.warn(`Corrupted state for ${key}, deleting.`);
            await client.del(key);
            return await this.initState(phone);
        }
    }

    async setState(phone, state) {
        const client = await this.ensureDb1Client();
        const key = this.keyFor(phone);
        await client.set(key, JSON.stringify(state), { EX: this.STATE_TTL });
    }

    async initState(phone) {
        const state = {
            tokensRemaining: this.DAILY_TOKENS,
            personalCount: 0,
            // pendingAd: null | { status: 'requested'|'approved'|'sent', requestedAt, approvedAt?, sentAt?, product: {...} }
            pendingAd: null,
            lastAdSentAt: null
        };
        await this.setState(phone, state);
        return state;
    }

    /**
 * Call this when a user makes a personal request.
 * - Decrements tokens by `cost` (can go negative)
 * - Increments `personalCount`
 * - Every 5 personal requests: either send an ad-approval request or, if there
 *   is an existing unapproved request from before, send the ad directly.
 *
 * Returns { action, state } where action is one of:
 * - null: nothing to do
 * - 'requestApproval': send an ads template request and wait for approval
 * - 'sendAdDirect': send the ad directly (no approval)
 */
    async incrementPersonalRequest() {
        const { cost = 1, phone, lang, region } = this.req.body
        const now = Date.now();
        let state = await this.getState(phone);
        if (!state) state = await this.initState(phone);

        state.tokensRemaining = (typeof state.tokensRemaining === 'number' ? state.tokensRemaining : this.DAILY_TOKENS) - cost;
        state.personalCount = (typeof state.personalCount === 'number' ? state.personalCount : 0) + 1;

        let action = null;

        // Every 5th personal request triggers ad flow
        if (state.personalCount % 5 === 0) {
            if (state.pendingAd && state.pendingAd.status === 'requested') {
                action = 'sendAdDirect';

                // send the ad directly
                let adProduct = state.pendingAd.product
                if (adProduct) {
                    console.log({ product: adProduct, phone, lang, compactMode: true, region })
                    const template = this.products._createSingleProductTemplate({ product: adProduct, lang, compactMode: true, region });
                    const respo = await this.wa.sendMessage(phone, template);
                    console.log({ respo: JSON.stringify(respo, null, 2) })
                } else {
                    // fetch a product to send as ad
                    adProduct = await this.getProductAds();
                    console.log({ product: adProduct, phone, lang, compactMode: true, region })
                    const template = this.products._createSingleProductTemplate({ product: adProduct, lang, compactMode: true, region });
                    const respo = await this.wa.sendMessage(phone, template);
                    console.log({ respo: JSON.stringify(respo, null, 2) })
                }
                state.pendingAd = { status: 'sent', sentAt: now, product: null };
                state.lastAdSentAt = now;
                state.personalCount = 0;
            } else {
                const adProduct = await this.getProductAds();
                console.log({ product: adProduct, phone, lang, compactMode: true, region })
                const template = this.getApprovalMessageTemplate({ product: adProduct, lang });
                const respo = await this.wa.sendMessage(phone, template);
                console.log({ respo: JSON.stringify(respo, null, 2) })
                action = 'requestApproval';
                state.pendingAd = { status: 'requested', requestedAt: now, product: adProduct };
            }
        }

        await this.setState(phone, state);
        return { action, state };
    }

    async approveAd({ phone, lang, region }) {
        const now = Date.now();
        let state = await this.getState(phone);
        if (!state) state = await this.initState(phone);


        let adProduct = state.pendingAd?.product || null
        let template = null;
        if (state.pendingAd && state.pendingAd.status === 'requested') {
            if (adProduct) {
                template = this.products._createSingleProductTemplate({ product: adProduct, lang, compactMode: true, region });
                // const respo = await this.wa.sendMessage(phone, template);
                // console.log({ respo: JSON.stringify(respo, null, 2) })
            } else {
                // fetch a product to send as ad
                // should not occur, but just in case
                console.log("should not occur, but just in case")
                adProduct = await this.getProductAds();
                template = this.products._createSingleProductTemplate({ product: adProduct, lang, compactMode: true, region });
                // const respo = await this.wa.sendMessage(phone, template);
                // console.log({ respo: JSON.stringify(respo, null, 2) })
            }
            state.pendingAd = { status: 'approved', approvedAt: now, sentAt: now };
            state.lastAdSentAt = now;
            state.personalCount = 0;
        } else {
            // No pending request: treat this as an immediate approval/send
            state.pendingAd = { status: 'approved', approvedAt: now, sentAt: now };
            state.lastAdSentAt = now;
            state.personalCount = 0;
        }

        await this.setState(phone, state);
        return template;
    }

    async resetDailyTokens(phone) {
        let state = await this.getState(phone);
        if (!state) state = await this.initState(phone);
        state.tokensRemaining = this.DAILY_TOKENS;
        await this.setState(phone, state);
        return state;
    }

    async getProductAds() {
        const docs = await Products_v1.aggregate([{ $sample: { size: 1 } }])
        return docs[0] || null;
    }

    getApprovalMessageTemplate({ product, lang }) {
        const message = {
            type: 'button',
            message: (textMessage.adApproval[lang] || textMessage.adApproval['en']).replace('{{product_name}}', product.name),
            buttons: [
                {
                    type: "reply",
                    reply: {
                        id: `/approved_ads`,
                        title: textMessage.adApprovalButton[lang]
                    }
                },
            ]
        }

        return formatMessage(message, 'interactive');
    }

}