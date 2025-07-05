import fs from "fs";
import { AGENT_STATUS_IN_STORE, COLLECTION, PLAN_STATUS, PLAN_TYPE, ROLE, TRIAL_DURATION } from '../constants/db.constant.js';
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

    startFreeTrial({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;

                const { userPlanId } = req.cleanUserPlanIdData
                // check if user has a plan already
                const { data, status } = await this.db.getOne({
                    modelName: COLLECTION.VENDORS_PLAN,
                    filters: { vendorId: userId }
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                if (data) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Trial subscribtions are available only once.')));

                const { data: planData, status: planStatus } = await this.getPlanById(userPlanId);
                if (planStatus === 'error' || !planData) throw new Error(planData ?? 'Un expected error occured');

                const dataToSave = {
                    vendorId: userId,
                    planId: userPlanId,
                    plan_type: planData.type,
                    price: planData.promotion ? planData.promotion_price : planData.actual_price,
                    status: PLAN_STATUS.TRIAL,
                    availability: true,
                    ...(planData.type === PLAN_TYPE.AUTO
                        ? {}
                        : { end_date: new Date(Date.now() + Number(TRIAL_DURATION)) }
                    ),
                }

                // const { data: userPlan, status: statusPlan } = await this.db.save({
                //     modelName: COLLECTION.VENDORS_PLAN,
                //     data: dataToSave
                // })

                const { data: userPlan, status: statusPlan } = await this.db.updateOne({
                    modelName: COLLECTION.VENDORS_PLAN,
                    filters: { vendorId: userId, plan_type: planData.type },
                    updateData: dataToSave,
                    option: { upsert: true }
                })

                if (statusPlan === 'error' || !userPlan) throw new Error(userPlan ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: userPlan }),
                    message: 'Free trial created successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in startFreeTrial: ${error.message}`;
                reject(error);
            }
        })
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


    async getTrialPlanStatistics() {
        try {
            const currentDate = new Date();

            const stats = await VendorPlan.aggregate([
                {
                    $match: {
                        status: PLAN_STATUS.TRIAL
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalTrialPlans: { $sum: 1 },
                        activeTrials: {
                            $sum: {
                                $cond: [
                                    { $and: [{ $gt: ["$end_date", currentDate] }, { $eq: ["$availability", true] }] },
                                    1,
                                    0
                                ]
                            }
                        },
                        expiredTrials: {
                            $sum: {
                                $cond: [
                                    { $lt: ["$end_date", currentDate] },
                                    1,
                                    0
                                ]
                            }
                        },
                        expiredButStillAvailable: {
                            $sum: {
                                $cond: [
                                    { $and: [{ $lt: ["$end_date", currentDate] }, { $eq: ["$availability", true] }] },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                }
            ]);

            return stats[0] || {
                totalTrialPlans: 0,
                activeTrials: 0,
                expiredTrials: 0,
                expiredButStillAvailable: 0
            };

        } catch (error) {
            console.error('Error getting trial plan statistics:', error);
            throw error;
        }
    }
}
