import fs from "fs";
import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { NotificationService } from "./notification.service.js";
import { Resp } from './response.service.js';
import FileManager from "../managers/file.manager.js";
import bcrypt from 'bcrypt';

export class PlanService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
        this.fileManager = new FileManager()
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0, notchRecipientId: 0, bottles: 0 };
    }

    async getPlanById(_id) {
        return await this.db.getOne({
            modelName: COLLECTION.PLANS,
            filters: { _id, active: true },
            restrictions: this.restrictions
        });
    }

    getPlans({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { data, status } = await this.db.getMany({
                    modelName: COLLECTION.PLANS,
                    filters: { active: true },
                    restrictions: this.restrictions,
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Plans fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in getMyPlans: ${error.message}`;
                reject(error);
            }
        })
    }

    getMyPlans({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;

                const { data, status } = await this.db.getManyWithRefs({
                    modelName: COLLECTION.VENDORS_PLAN,
                    filters: { vendorId: userId },
                    restrictions: this.restrictions,
                    refs: [
                        { path: 'planId', select: 'name type actual_price promotion_price promotion duration conversation_limit interaction options' }
                    ]
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Plans fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in getMyPlans: ${error.message}`;
                reject(error);
            }
        })
    }

    changePlanStatus({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;
                const { userPlanId, newStatus } = req.cleanChangePlanStatusData

                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.VENDORS_PLAN,
                    filters: { vendorId: userId, _id: userPlanId, availability: true },
                    updateData: { status: newStatus },
                    restrictions: this.restrictions,
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');
                if (!data) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'A valid plan could not found. If this is should not happen, please contact our support team')));

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Plan updated successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in changePlanStatus: ${error.message}`;
                reject(error);
            }
        })
    }

    getPlanTransactions({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;
                const { userPlanId } = req.cleanUserPlanIdData

                const { data, status } = await this.db.getMany({
                    modelName: COLLECTION.PAYMENT_TRANSACTIONS,
                    filters: { typeId: userPlanId, payerId: userId },
                    restrictions: this.restrictions,
                    sort: { createdAt: -1 }
                });

                if (status === 'error' || !data) throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Transaction fetch successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in getPlanTransactions: ${error.message}`;
                reject(error);
            }
        })
    }
}
