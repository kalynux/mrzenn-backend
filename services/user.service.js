import fs from "fs";
import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { NotificationService } from "./notification.service.js";
import { Resp } from './response.service.js';
import bcrypt from 'bcrypt';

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
                const { primaryPhone, role } = req.cleanResetPassData
                const newPassword = `${this.utils.generateRandomString({ type: 'number', length: 4 })}HAPIGAS`;
                const modelName = this.common.getCollectionForRole[role];
                const password = await bcrypt.hash(newPassword, 12);
                console.log({ primaryPhone, role, modelName })
                const { data, status } = await this.db.updateOne({
                    modelName,
                    filters: { primaryPhone },
                    updateData: { password },
                    restrictions: this.restrictions
                })

                if (status === 'error' || !data) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data || 'Failed to update your password. please try again')));
                }

                const { _id: userId, role: userRole, email, primaryPhone: userPrimaryPhone, storeId, storeCode, firstName, lastName, nickName, userName, isActive } = data;

                req.authInfo = {
                    userId,
                    role: userRole,
                    email,
                    primaryPhone: userPrimaryPhone,
                    ...(storeId && storeCode ? { storeId, storeCode } : {}),
                    ...(firstName ? { firstName } : {}),
                    ...(lastName ? { lastName } : {}),
                    ...(nickName ? { nickName } : {}),
                    ...(userName ? { userName } : {}),
                    ...(isActive ? { isActive } : {}),

                };

                const message = `Your password has been successfully reset.\n▪ For security reasons, we recommend changing your password after signing in.\nYour new Password:\n\n${newPassword}\n\nIf you did not request this password reset, please contact an agency.`;

                const noti = new NotificationService(req);
                const msgResp = await noti.sendSMS({ message, sendTo: { userId: data._id, role: data.role } });

                const { encrypted, send_time, request_received_at, order_timestamp, last_attempted_at, scheduled_at, scheduled_send_time, expired_at, can_be_polled, send_attempt_count, max_send_attempts, ...rest } = msgResp
                const logMessage = `${JSON.stringify(rest)}\n`;

                fs.appendFile('logs/text-message-log.txt', logMessage, (err) => {
                    if (err) {
                        console.error('Failed to write to log file:', err);
                    }
                });

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ sendTo: msgResp.contact, sendFrom: msgResp.owner, status: msgResp.status }),
                    message: 'Password reset successfully',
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
            const restrictions = { name: 1, firstName: 1, lastName: 1, nickName: 1, username: 1, email: 1, primaryPhone: 1, otherPhones: 1, whatsapp: 1, role: 1, contactNumber: 1, ratings: 1, logo: 1, banner: 1, avatar: 1, address: 1, description: 1, openingHours: 1, servicesOffered: 1, serviceFee: 1, paymentMethods: 1, location: 1, website: 1, facebook: 1, region: 1, bio: 1 }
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
                // Check if sensitive fields are being updated
                const sensitiveFields = ["primaryPhone", "address", "addressDescription", "region", "cardId", "paymentNumber"];
                const isSensitiveUpdate = sensitiveFields.filter((field) => updateData[field] !== undefined);

                // Verify password if sensitive fields are being updated
                if (isSensitiveUpdate.length > 0) {
                    const formatFieldName = (fieldName) => {
                        switch(fieldName) {
                          case "primaryPhone": return "Primary Phone";
                          case "address": return "Address";
                          case "addressDescription": return "Address Description";
                          case "region": return "Region";
                          case "cardId": return "Card ID";
                          case "paymentNumber": return "Payment Number";
                          default: return fieldName;
                        }
                      };

                    if (!password) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Updating field: ${isSensitiveUpdate.map(formatFieldName).join(', ')} requires a password for security reasons`)));
                    }

                    // get user information
                    const { data: userData, status: userStatus } = await this.db.getOne({
                        modelName,
                        filters: { _id: userId },
                        restrictions: { password: 1 },
                    });

                    if (userStatus === 'error' || !userData) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, userData)));

                    // Compare the provided password with the hashed password
                    const verifiedPassword = await bcrypt.compare(password, userData.password);
                    if (!verifiedPassword) {
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }
                }

                // Handle password update
                if (newPassword && password) {
                    // get user information
                    const { data: userData, status: userStatus } = await this.db.getOne({
                        modelName,
                        filters: { _id: userId },
                        restrictions: { password: 1 },
                    });

                    if (userStatus === 'error' || !userData) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, userData)));

                    // Verify the old password
                    const isOldPasswordValid = await bcrypt.compare(password, userData.password);

                    if (!isOldPasswordValid) {
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }

                    // Hash the new password
                    updateData.password = await bcrypt.hash(newPassword, 12);
                }

                // Update the user's profile in the database
                const { data: updatedUser, status: updateStatus } = await this.db.updateOne({
                    modelName,
                    filters: { _id: userId }, // Filter by user ID
                    updateData, // Fields to update
                    restrictions: this.restrictions, // Optional restrictions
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
}
