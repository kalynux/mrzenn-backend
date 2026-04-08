import fs from 'fs/promises'
import path from 'path';
import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { NotificationService } from "./notification.service.js";
import { Resp } from './response.service.js';
import bcrypt from 'bcrypt';
import enc from "../managers/enc.manager.js";
import { formatMessage, notificationMessage, textMessage } from "./message.service.js";
import { LANG_LABEL, SERVICED_COUNTRIES } from "../constants/utils.constant.js";
import PendingCountries from "../models/pendingCountry.model.js";
import Users from "../models/user.jovi.model.js";
import { AdsService } from "./ads.service.js";

export class UserService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0, notchRecipientId: 0, bottles: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
    }

    async updateUserLanguage(waPhoneId, language) {
        const allowed = ["en", "fr", "es", "pt", "ar"]; // optional guardrail

        if (!allowed.includes(language)) {
            throw new Error('UNKNOWN_LANGUAGE');
        }

        const result = await Users.findOneAndUpdate(
            { "wa_binding.wa_phone_id": waPhoneId },
            {
                $set: {
                    "persona.preferences.language": language,
                    "persona.updated_at": new Date(),
                }
            },
            { new: true } // return updated document
        );

        return result;
    }

    async updateUserRegion(waPhoneId, region) {
        const normalized = this.normalizePhone(waPhoneId);
        if (!normalized) throw new Error('INVALID_PHONE_NUMBER');

        const detectedCountry = this.detectCountryFromPhone(normalized);
        const allowed = Object.keys(detectedCountry.regions); // optional guardrail

        if (!allowed.includes(region)) {
            throw new Error('UNKNOWN_REGION');
        }

        const result = await Users.findOneAndUpdate(
            { "wa_binding.wa_phone_id": waPhoneId },
            { $set: { "region": region } },
            { new: true } // return updated document
        );

        return result;
    }

    async getUserInfo({ userId, role, restrictions = {} }) {
        const modelName = this.common.getCollectionForRole[role.toUpperCase()]
        return await this.db.getOne({
            modelName,
            filters: { _id: userId },
            restrictions: this.utils.isEmpty(restrictions) ? this.restrictions : restrictions
        });
    }

    resetPassword({ req, res }) {
        // send a new password to teh user on her primary phone
        return new Promise(async (resolve, reject) => {
            try {
                const { whatsapp, role } = req.cleanResetPassData


                const modelName = this.common.getCollectionForRole[role.toUpperCase()]
                const { data, status } = await this.db.getOne({
                    modelName,
                    filters: { whatsapp },
                    restrictions: { _id: 1 }
                })

                if (status === 'error') return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                if (!data) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `We could not find a ${role} account with your whatsapp number : ${whatsapp}`)));

                const resetCode = enc.encryptData({ data: { whatsapp, role } })

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: `@reset_password:${resetCode}` }),
                    message: 'Key generated successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in resetPassword: ${error.message}`
                reject(error)
            }
        })
    }

    getMyProfile({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role } = req.authInfo;
            const { data, status } = await this.getUserInfo({ userId, role });
            if (status === 'error') return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            resolve(this.resp.getRes(data));
        });
    }

    getUserProfile({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role } = req.body.params;
            if (!userId || !role) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'The user Id and role is required')));
            const restrictions = { name: 1, shopName: 1, email: 1, primaryPhone: 1, whatsapp: 1, role: 1, ratings: 1, logo: 1, banner: 1, address: 1, website: 1, region: 1, bio: 1, language: 1, delivery_fee: 1, isVerify: 1 }
            const { data, status } = await this.getUserInfo({ userId, role, restrictions });
            if (status === 'error') return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            resolve(this.resp.getRes(data));
        });
    }

    updateMyProfile({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId, role } = req.authInfo;
            const { password, newPassword, ...updateData } = req.cleanUserUpdateInfo;
            const modelName = this.common.getCollectionForRole[role];
            try {
                // Handle password update
                if (newPassword && password) {
                    const { data: userData, status: userStatus } = await this.db.getOne({
                        modelName,
                        filters: { _id: userId },
                        restrictions: { password: 1 },
                    });

                    if (userStatus === 'error' || !userData) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, userData)));

                    const isOldPasswordValid = await bcrypt.compare(password, userData.password);

                    if (!isOldPasswordValid) {
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }

                    updateData.password = await bcrypt.hash(newPassword, 12);
                }

                // Update the user's profile in the database
                const { data: updatedUser, status: updateStatus } = await this.db.updateOne({
                    modelName,
                    filters: { _id: userId },
                    updateData,
                    restrictions: this.restrictions,
                });

                if (updateStatus === 'error' || !updatedUser) {
                    if (updatedUser.includes('11000')) {
                        const match = updatedUser.match(/\{[^}]+\}/);
                        if (match) {
                            return resolve(this.resp.setCustomRes({
                                response: this.resp.getRes(this.resp.getError('auth', 'alreadyExist')),
                                message: `A user already exist with: ${match[0]}`,
                                field: 'info',
                            }));
                        } else {
                            return resolve(
                                this.resp.getRes(this.resp.getError('auth', 'alreadyExist'))
                            );
                        };
                    }
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedUser)));
                }

                // Return success response with updated profile data
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(updatedUser),
                    message: 'Profile updated successfully',
                    field: 'info',
                }));
            } catch (error) {
                console.error('Error in updateMyProfile:', error.message);
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, error)));
            }
        });
    }

    getAgents({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { data, status } = await this.db.getMany({
                    modelName: COLLECTION.DELIVERY_AGENT,
                    filters: { isPublic: true, isActive: true },
                    restrictions: { name: 1, language: 1, region: 1, delivery_fee: 1, isVerify: 1, logo: 1, isActive: 1, shopName: 1 }
                })

                if (status === 'error' || !data) throw new Error(data ?? 'An unexpected error occured')

                return resolve(this.resp.getRes({ message: data }));
            } catch (error) {
                error.message = `Error in getAgents: ${error.message}`;
                reject(error);
            }
        })
    }

    getAgentByCode({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { agent_code } = req.cleanAgentCodeInfo
            try {
                const { data, status } = await this.db.getOne({
                    modelName: COLLECTION.DELIVERY_AGENT,
                    filters: { agent_code },
                    restrictions: { name: 1, language: 1, region: 1, delivery_fee: 1, isVerify: 1, logo: 1, isActive: 1, shopName: 1 }
                })

                if (status === 'error') throw new Error(data ?? 'An unexpected error occured')

                return resolve(this.resp.getRes({ message: data }));
            } catch (error) {
                error.message = `Error in getAgents: ${error.message}`;
                reject(error);
            }
        })
    }


    // async notifyVendor({ message, vendors }) {
    //     try {
    //         // Validate input
    //         if (!message || !vendors || !Array.isArray(vendors)) {
    //             throw new Error('Invalid input: message and vendors array are required');
    //         }

    //         // Prepare log file path
    //         const logFilePath = path.join(__dirname, 'logs', 'text-message-log.txt');

    //         // Process vendors in parallel
    //         const notificationPromises = vendors.map(async (vendor) => {
    //             if (!vendor?.vendorId || !vendor?.role) {
    //                 console.warn('Invalid vendor data:', vendor);
    //                 return null;
    //             }

    //             try {
    //                 const noti = new NotificationService();
    //                 const msgResp = await noti.sendSMS({
    //                     message,
    //                     sendTo: { userId: vendor.vendorId, role: vendor.role }
    //                 });

    //                 // Destructure response
    //                 const { encrypted, send_time, request_received_at, order_timestamp,
    //                     last_attempted_at, scheduled_at, scheduled_send_time,
    //                     expired_at, can_be_polled, send_attempt_count,
    //                     max_send_attempts, ...rest
    //                 } = msgResp;

    //                 return `${JSON.stringify(rest)}\n`;
    //             } catch (error) {
    //                 console.error(`Failed to notify vendor ${vendor.vendorId}:`, error);
    //                 return `Error for vendor ${vendor.vendorId}: ${error.message}\n`;
    //             }
    //         });

    //         // Wait for all notifications to complete
    //         const logEntries = await Promise.all(notificationPromises);

    //         // Filter out null entries and join logs
    //         const logMessage = logEntries.filter(entry => entry !== null).join('');

    //         // Write to log file (async, don't wait for completion)
    //         fs.appendFile(logFilePath, logMessage)
    //             .catch(err => console.error('Failed to write to log file:', err));

    //     } catch (error) {
    //         error.message = `Error in notifyVendor: ${error.message}`;
    //         console.error(error);
    //         throw error;
    //     }
    // }

    async notifyVendor({ message, vendors }) {
        if (!message || !vendors?.length) {
            throw new Error('Message and vendors array are required');
        }

        const logFilePath = 'logs/text-message-log.txt';
        const notificationPromises = vendors.map(async (vendor) => {
            if (!vendor?.vendorId || !vendor?.role) {
                console.warn('Invalid vendor data:', vendor);
                return;
            }

            try {
                const noti = new NotificationService();
                const msgResp = await noti.sendSMS({
                    message,
                    sendTo: { userId: vendor.vendorId, role: vendor.role }
                });

                const {
                    encrypted, send_time, request_received_at, order_timestamp,
                    last_attempted_at, scheduled_at, scheduled_send_time,
                    expired_at, can_be_polled, send_attempt_count,
                    max_send_attempts, ...rest
                } = msgResp;

                return `${JSON.stringify(rest)}\n`;
            } catch (error) {
                console.error(`Failed to notify vendor ${vendor.vendorId}:`, error);
                return `ERROR: ${vendor.vendorId} - ${error.message}\n`;
            }
        });

        try {
            const logEntries = await Promise.all(notificationPromises);
            const logMessage = logEntries.filter(Boolean).join('');

            if (logMessage) {
                fs.appendFile(logFilePath, logMessage, (err) => {
                    if (err) console.error('Log write error:', err);
                });
            }

            return { success: true, notifiedCount: vendors.length };
        } catch (error) {
            console.error('Notification process failed:', error);
            throw new Error(`Failed to complete notifications: ${error.message}`);
        }
    }

    normalizePhone(phone) {
        if (!phone) return null;
        let p = phone.trim();
        p = p.replace(/[\s\-\(\)]/g, '');
        if (p.startsWith('00')) p = '+' + p.slice(2);
        if (!p.startsWith('+') && /^\d+$/.test(p)) p = '+' + p;
        return p;
    }

    detectCountryFromPhone(e164Phone) {
        const PHONE_CODE_LIST = SERVICED_COUNTRIES
            .map(c => c.phoneCode)
            .sort((a, b) => b.length - a.length);
        // e.g. '+237672...' -> try to match phoneCode '237'
        if (!e164Phone) return null;
        const digits = e164Phone.replace(/^\+/, '');
        for (const code of PHONE_CODE_LIST) {
            if (digits.startsWith(code)) {
                return SERVICED_COUNTRIES.find(c => c.phoneCode === code);
            }
        }
        return null;
    }

    // Build a language selection list template (interactive list)
    buildLanguageListTemplate(targetLangOptions = [], userLang = 'fr', userName = '') {
        // targetLangOptions: array of { code: 'fr', label: 'Français' }
        const rows = targetLangOptions.map(opt => ({
            id: `/lang:${opt.code}`,
            title: opt.label,
            description: textMessage.defineLanguageAs[userLang].replace('{{label}}', opt.label)
        }));

        const message = {
            message: textMessage.selectLanguage[userLang].replace('{{name}}', userName),
            type: 'list',
            button: textMessage.chooseLanguage[userLang],
            sections: [
                {
                    title: textMessage.languages[userLang],
                    rows
                }
            ],
        };

        return message;
    }

    buildRegionListTemplate(targetRegionOptions = [], userLang = 'fr') {
        const rows = targetRegionOptions.map(opt => ({
            id: `/region:${opt.code}`,
            title: opt.label,
        }));

        const message = {
            message: textMessage.selectRegion[userLang],
            type: 'list',
            button: textMessage.chooseRegion[userLang],
            sections: [
                {
                    title: textMessage.regions[userLang],
                    rows
                }
            ],
        };

        return message;
    }


    // ---------- CORE: upsertUserFlow ----------
    /**
     * payload: { phone: string, name?: string, incomingMessage?: string, wa_phone_id?: string }
     */
    async upsertUser({ req, res }) {

        return new Promise(async (resolve, reject) => {
            try {
                const { phone, name } = req.body;
                const normalized = this.normalizePhone(phone);

                if (!normalized) throw new Error('INVALID_PHONE_NUMBER');

                const detectedCountry = this.detectCountryFromPhone(normalized);

                // get users ads state
                const ads_state = await (new AdsService()).getState(phone);

                // default return shape
                const result = {
                    template: null,
                    message: null,
                    status: 'ok',
                    user: null,
                    note: null,
                    ads_state,
                };

                if (!detectedCountry) {
                    // create pending record for monitoring and allow creation of user with minimal data
                    await PendingCountries.create({ phone: normalized, name: name || null });
                    // create a lightweight user with unknown country but record phone and name
                    const doc = await Users.findOneAndUpdate(
                        { phone: normalized },
                        {
                            $setOnInsert: {
                                phone: normalized,
                                name: name || null,
                                country: null,
                                region: null,
                                locale: 'en', // fallback
                                currency: 'XAF',
                                persona: { preferences: { language: 'en' } }
                            }
                        },
                        { upsert: true, new: true }
                    );
                    const template = formatMessage({ message: `Sorry, unfortunately we do not yet support your country. Coming soon!!!` }, 'text')
                    result.template = { to: '237672745831' || phone, ...template }; // send all templates to my phone for testing
                    result.status = 'created_pending_country';
                    result.note = 'country_not_detected';
                    result.user = doc;
                    result.message = 'New user created; country could not be detected. Will monitor for future deployment.';
                    resolve(result);
                }

                // If country found, prepare locale and language
                const countryConfig = detectedCountry;
                const defaultLangCode = countryConfig.languages[0];

                // Upsert user document
                // const update = {
                //     $setOnInsert: {
                //         phone: normalized,
                //         name: name || null
                //     },
                //     $set: {
                //         country: countryConfig.countryCode,
                //         locale: countryConfig.locale,
                //         currency: countryConfig.currency,
                //         timezone: 'Africa/Douala' // as per your default
                //     },
                //     $set: {
                //         // we assign locale and currency; persona preferences language only if newly created or if missing
                //         country: countryConfig.countryCode,
                //         locale: countryConfig.locale,
                //         currency: countryConfig.currency
                //     }
                // };

                // let’s perform more controlled upsert to handle persona.language defaulting neatly
                let user = await Users.findOne({ phone: normalized });
                if (!user) {
                    const persona = { preferences: { language: defaultLangCode } };
                    const wa_binding = { wa_phone_id: phone }
                    user = await Users.create({
                        phone: normalized,
                        name: name || null,
                        country: countryConfig.countryCode,
                        region: Object.keys(countryConfig.regions)[0],
                        locale: countryConfig.locale,
                        currency: countryConfig.currency,
                        persona,
                        wa_binding
                    });

                    // If multiple languages, ask for preferred language
                    if (countryConfig.languages.length > 1) {
                        const options = countryConfig.languages.map(code => ({ code, label: LANG_LABEL[code] || code }));
                        const listMessage = this.buildLanguageListTemplate(options, defaultLangCode, name);
                        const template = formatMessage(listMessage, 'interactive');
                        result.template = { to: '237672745831' || phone, ...template }; // send all templates to my phone for testing
                        result.message = 'new user, need language info';
                        result.status = 'created_awaiting_language';
                        result.user = user;
                        resolve(result);
                    } else {
                        // single-language default: set language and send basic commands template
                        result.user = user;
                        result.status = 'created_with_default_language';
                        result.message = 'new user, language set to default';
                        // basic commands template (link style)
                        const basicCmd = textMessage.welcomeMessage[defaultLangCode].replace('{{name}}', user.name ? ` *${user.name}*` : '');

                        const template = formatMessage(basicCmd, 'text');
                        result.template = { to: '237672745831' || phone, ...template }; // send all templates to my phone for testing
                        resolve(result);
                    }
                } else {
                    // existing user: ensure persona.language is set
                    if (!user.persona || !user.persona.preferences || !user.persona.preferences.language) {
                        user.persona = user.persona || {};
                        user.persona.preferences = user.persona.preferences || {};
                        user.persona.preferences.language = defaultLangCode;
                    }
                    // Update country/locale/currency if changed
                    user.country = countryConfig.countryCode;
                    user.locale = countryConfig.locale;
                    user.currency = countryConfig.currency;
                    await user.save();

                    const template = formatMessage({ message: 'Welcome back!' }, 'text')
                    result.template = { to: '237672745831' || phone, ...template }; // send all templates to my phone for testing
                    result.user = user;
                    result.status = 'existing_user';
                    result.message = 'existing user upserted';
                    resolve(result);
                }
            } catch (error) {
                error.message = `Error in upsertUSer: ${error.message}`;
                reject(error);
            }
        })
    }

}
