import { COLLECTION, PLAN_STATUS } from "../constants/db.constant.js";
import DBManager from "../managers/db.manager.js";
import PermisionManager from '../managers/perm.manager.js';
import { Resp } from '../services/response.service.js';

const resp = new Resp();

export function checkPermissions(req, res, next) {
    const perm = new PermisionManager();
    if (req.body.backAction) {
        const backAction = req.body.backAction;
        if (req.authInfo) {
            const { role } = req.authInfo;
            const hasPermission = perm.hasPermission(role, backAction);
            if (hasPermission) {
                return next();
            } else {
                const errorMessage = resp.getError('permission', backAction);
                if (errorMessage) return res.send(resp.getRes(errorMessage));
                return res.send(resp.getRes(resp.getError('permission', 'badAction')));
            }
        } else {
            return res.send(resp.getRes(resp.getError('permission', 'unknownUser')));
        }
    } else {
        return res.send(resp.getRes(resp.getError('permission', 'unknownAction')));
    }
}

export async function setUserPlans(req, res, next) {
    const db = new DBManager();
    if (req.authInfo) {
        const { userId, role } = req.authInfo;
        try {
            const { data, status } = await db.getManyWithRefs({
                modelName: COLLECTION.VENDORS_PLAN,
                filters: { vendorId: userId },
                refs: [
                    { path: 'planId', select: 'name type actual_price promotion_price promotion duration conversation_limit interaction options' }
                ]
            });

            if (status === 'error') throw new Error(data ?? 'Un expected error occured');
            if (!data || !data[0]?.planId || !data[0]?.availability) return res.send(resp.getRes(resp.getError(undefined, undefined, 'You do not have an ACTIVE plan. Please subscribe to a plan to proceed')))

            const { imagesPerProduct, products, faqs } = data[0].planId.options
            req['imagesPerProduct'] = imagesPerProduct
            req['products'] = products
            req['faqs'] = faqs
            return next()
        } catch (error) {
            return res.send(resp.getRes(resp.getError(undefined, undefined, error)))
        }
    } else {
        return res.send(resp.getRes(resp.getError('auth', 'expiredToken')));
    }
}