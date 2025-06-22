import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import { carriers, smsGateway } from "../constants/utils.constant.js";
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import bcrypt from 'bcrypt';
import { UserService } from "./user.service.js";
import { response } from "express";
import HttpSms from "httpsms";

export class NotificationService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
        this.user = new UserService();
        // this.store = new StoreService();
        this.gateway = smsGateway.httmSms;
        this.sender = this.gateway.from.SYSTEM;
        this.httpSMSClient = new HttpSms(this.gateway.apiKey)
    }

    // async userInfo(isStoreSending) {
    //     try {
    //         const {
    //             userId,
    //             role,
    //             primaryPhone: userPrimaryPhone,
    //             name: firstName,
    //         } = this.req?.authInfo;

    //         let info = {};

    //         if (isStoreSending) {
    //             // const { data, status } = await this.store.fetchStoreInfo({
    //             //     storeId,
    //             //     restrictions: {
    //             //         contactNumber: 1,
    //             //         name: 1
    //             //     }
    //             // });

    //             // if (status === 'error' || !data) {
    //             //     throw new Error(data || 'Failed to fetch store information');
    //             // }

    //             // info = data;
    //         } else {
    //             info = {
    //                 primaryPhone: userPrimaryPhone,
    //                 firstName,
    //                 lastName,
    //                 nickName
    //             };
    //         }

    //         const {
    //             primaryPhone = userPrimaryPhone,
    //             name: storeName,
    //             contactNumber
    //         } = info;

    //         const name = this.determineName({
    //             storeName,
    //             lastName,
    //             firstName,
    //             nickName
    //         });

    //         const phone = contactNumber?.[0] || primaryPhone;

    //         return {
    //             name,
    //             phone,
    //             userId,
    //             role,
    //             storeId
    //         };
    //     } catch (error) {
    //         console.error('Error in Notification.userInfo:', error);
    //         throw error;
    //     }
    // }

    determineName({ storeName, lastName, firstName, nickName }) {
        if (storeName) return storeName;
        if (lastName) return lastName;
        if (firstName) return firstName;
        if (nickName) return nickName;
        return 'Sir/Madam';
    }

    async setHeaderFooter(isStoreSending) {
        try {
            // const { name, phone } = await this.userInfo(isStoreSending)

            // const header = isStoreSending ? this.gateway.storeHeader(name) : this.gateway.header
            // const footer = isStoreSending ? this.gateway.storeFooter({ storeName: name, storePhone: phone }) : this.gateway.footer
            const header = this.gateway.header
            const footer = this.gateway.footer
            return { header, footer }
        } catch (error) {
            console.log('Notification.setHeaderFooter:', error)
            throw error;
        }
    }

    async setMessage({ sender, message, sendTo: { userId, role } }) {
        try {
            if (!message && !userId && !role) {
                throw new Error('A message, recipient ID and recipient role is required')
            }
            const isStoreSending = !!sender && sender.toUpperCase() === this.gateway.from.STORE;
            const { header, footer } = await this.setHeaderFooter(isStoreSending);
            if (isStoreSending) {
                const { data, status } = await this.user.getUserInfo({ userId, role, restrictions: { primaryPhone: 1, name: 1 } })
                if (status === "error" || !data) {
                    throw new Error(data || 'Failed to get recipient info');
                }
                const recipientName = this.determineName(data)

                const salutation = `Hi ${recipientName};\n`
                const content = `${header}${salutation}${message}${footer}`
                const recipientCarrier = this.getPhoneCarrier(data.primaryPhone)
                const config = {
                    sender: this.gateway.sender[recipientCarrier],
                    message: content,
                    recipient: data.primaryPhone
                }
                return config
            } else {
                const { data, status } = await this.user.getUserInfo({ userId, role, restrictions: { primaryPhone: 1 } })
                if (status === "error" || !data) {
                    throw new Error(data || 'Failed to get recipient info');
                }
                const content = `${header}${message}${footer}`
                const recipientCarrier = this.getPhoneCarrier(data.primaryPhone)
                const config = {
                    sender: this.gateway.sender[recipientCarrier],
                    message: content,
                    recipient: data.primaryPhone
                }
                return config
            }
        } catch (error) {
            console.log('Notification.setMessage:', error)
            throw error;
        }
    }

    async sendSMSToAuthUser({ sender, message, sendTo: { userId, role } }) {
        const data = await this.setMessage({ sender, message, sendTo: { userId, role } })
        const response = await this.httpSMSClient.messages.postSend({
            content: data.message,
            from: data.sender,
            to: data.recipient,
        })

        return response
    }

    async sendSMS({ sender, message, sendTo: { userId, role } }) {
        const data = await this.setMessage({ sender, message, sendTo: { userId, role } })
        const response = await this.httpSMSClient.messages.postSend({
            content: data.message,
            from: data.sender,
            to: data.recipient,
        })

        return response
    }


    getPhoneCarrier(phone) {
        const cleanedPhone = phone.replace(/\D/g, '');

        let countryCode = '';
        for (const code of Object.keys(carriers)) {
            const cleanCode = code.replace(/\D/g, '');
            if (cleanedPhone.startsWith(cleanCode)) {
                countryCode = cleanCode;
                break;
            }
        }

        if (!countryCode) {
            return null;
        }

        const phoneWithoutCountryCode = cleanedPhone.slice(countryCode.length);

        if (phoneWithoutCountryCode.length < 3) {
            return null;
        }

        const countrysCarriers = carriers['+' + countryCode];

        for (const [carrierName, prefixes] of Object.entries(countrysCarriers)) {
            if (prefixes.some(prefix => phoneWithoutCountryCode.startsWith(prefix))) {
                return carrierName.toLowerCase();
            }
        }

        return null;
    }
}
