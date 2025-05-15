import { COLLECTION, ROLE, TICKET_STATUS } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import errorHandler from "../managers/error.manager.js";

export default class LogsService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0, assignedRole: 0, updateNotes: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
    }

    async logActivity({ req, data = null }) {
        try {
            const { userId: actioner = null, role: actionerRole = null, storeId: actionerStore = null } = req.authInfo
            const action = req.body.backAction || null;

            const processedData = data && typeof data === 'object' ? JSON.stringify(data) : data;

            const logData = {
                actioner,
                actionerRole,
                actionerStore,
                action,
                data: processedData
            };

            const { data: loggedData, status } = await this.db.save({
                modelName: COLLECTION.LOGS,
                data: logData
            });

            if (status === 'error') {
                return errorHandler.logErrorsToFile(loggedData, "addLogs")
            }

            return errorHandler.logErrorsToFile("Logs saved", "addLogs")
        } catch (error) {
            return errorHandler.logErrorsToFile(error, "addLogs")
        }
    }

    getLogs({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { role } = req.authInfo

            const { actioner, actionerRole, actionerStore, action } = req.cleanLogInfo

            if (role !== ROLE.SUPER_ADMIN) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Unauthorized")));
            }

            const { data, status } = await this.db.getManyWithRefs({
                modelName: COLLECTION.LOGS,
                filters: { actioner, actionerRole, actionerStore, action },
                refs: [
                    {
                        path: 'actionerData',
                        select: 'name nickName lastName firstName isActive'
                    },
                    {
                        path: 'actionerStore',
                        select: 'name address location owner contactNumber isActive'
                    }
                ],
            });

            if (status === 'error' || !!!data) {
                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
            }

            return resolve(this.resp.getRes(data));
        });
    }
}
