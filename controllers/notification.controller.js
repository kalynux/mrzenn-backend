import { COMMISSION } from "../constants/commision.constant.js";
import { COLLECTION } from "../constants/db.constant.js";
import { getError, getRes, setCustomRes } from "../functions/some.func.js";
import exRate from "../managers/currency.manager.js";
import DBManager from "../managers/db.manager.js";
import notification from "../managers/notification.manager.js";
import PermisionManager from "../managers/perm.manager.js";
import sms from "../services/sms.service.js";
import Utility from "../utils/util.js";

const dbManager = new DBManager()
const utils = new Utility()
const perm = new PermisionManager()
const restrictions = { __v: 0 }

export async function httpSmsWebHook(req, res, next) {
    console.log(req)

}