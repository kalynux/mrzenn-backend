import fs from "fs";
import { AGENT_STATUS_IN_STORE, COLLECTION, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { NotificationService } from "./notification.service.js";
import { Resp } from './response.service.js';
import FileManager from "../managers/file.manager.js";
import bcrypt from 'bcrypt';

export class ActivityService {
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

    getMyUsersMessages({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;

                const { data, status } = await this.db.getManyWithRefs({
                    modelName: COLLECTION.ACTIVITY,
                    filters: { vendorId: userId },
                    restrictions: this.restrictions,
                    refs: [
                        { path: 'productId', select: 'name image price product_code' }
                    ]
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Messages fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in getMyUsersMessages: ${error.message}`;
                reject(error);
            }
        })
    }

    getAllUsersMessages({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;
                const { whatsapp, vendorId } = req.body.params;

                const { data, status } = await this.db.getManyWithRefs({
                    modelName: COLLECTION.ACTIVITY,
                    filters: { ...(whatsapp ? { 'user.whatsapp': whatsapp } : {}), ...(vendorId ? { vendorId } : {}) },
                    restrictions: this.restrictions,
                    refs: [
                        { path: 'productId', select: 'name price product_code' },
                        { path: 'vendorId', select: 'name address whatsapp email primaryPhone' }
                    ]
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Messages fetched successfully',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in getMyUsersMessages: ${error.message}`;
                reject(error);
            }
        })
    }
}
