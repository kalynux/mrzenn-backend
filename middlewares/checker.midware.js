import Utility from '../utils/util.js';
import Validation from '../managers/validation.manager.js';
import { ROLE } from '../constants/db.constant.js';
import { Resp } from '../services/response.service.js';
import { Sanitizer } from '../services/sanitiser.service.js';
import { Common } from '../services/common.service.js';

const utils = new Utility();
const validation = new Validation();
const resp = new Resp();
const sanitiser = new Sanitizer();
const common = new Common();

export function checkUserLoginInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidLoginInput(req.body.params, req.body.params?.role);

    // // there should be atleast one params
    // const { primaryPhone, email } = req.body.params;
    // if (!primaryPhone && !email) {
    //     return res.send(resp.getRes(resp.getError('auth', 'emptyData')));
    // }

    if (success && !!data) {
        req['cleanLoginUserData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    };
};

export function checkUserInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidRegistrationInput(
        req.body.params,
        req.body.params?.role
    );
    const { success: l_success, data: l_data, error: l_error } = validation.zIsValidLoginInput(req.body.params, req.body.params?.role);

    if (success && l_success && !!data && !!l_data) {
        req['cleanUserData'] = data;
        req['cleanLoginUserData'] = l_data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error?.issues || l_error.issues,
                field: 'errors',
            })
        );
    };
};

export function checkUserUpdateInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidUserUpdateInput(
        req.body.params,
        req.authInfo.role
    );

    if (success && !!data) {
        req['cleanUserUpdateInfo'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error?.issues,
                field: 'errors',
            })
        );
    };
};

export function checkAgentCodeInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidAgentCodeInput(req.body.params);

    if (success && !!data) {
        req['cleanAgentCodeInfo'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error?.issues,
                field: 'errors',
            })
        );
    };
};

export function checkResetPassInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidResetPassInput(req.body.params);

    if (success && !!data) {
        req['cleanResetPassData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error?.issues,
                field: 'errors',
            })
        );
    };
};

export function checkUserIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidUserIdInput(req.body.params);

    if (success && !!data) {
        req['cleanUserIdData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

/////// PRODUCTS
/////// PRODUCTS
export function checkAddProductInfo(req, res, next) {
    // Parse and clean store data
    req.body.isAvailable = req.body.isAvailable ? utils.stringToBoolean(req.body.isAvailable) : undefined;
    req.body.hasDeliveryFee = req.body.hasDeliveryFee ? utils.stringToBoolean(req.body.hasDeliveryFee) : undefined;
    req.body.deliveryMethods = req.body.deliveryMethods && req.body.deliveryMethods.length ? JSON.parse(req.body.deliveryMethods) : [];
    req.body.paymentOptions = req.body.paymentOptions && req.body.paymentOptions.length ? JSON.parse(req.body.paymentOptions) : [];
    req.body.region = req.body.region && req.body.region.length ? JSON.parse(req.body.region) : [];
    req.body.faqs = req.body.faqs && req.body.faqs.length ? JSON.parse(req.body.faqs) : [];

    const { success, data, error } = validation.zIsValidAddProductInput(req.body);

    if (success && !!data) {
        req['cleanProductData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

export function checkUpdateProductInfo(req, res, next) {
    // Parse and clean store data
    // req.body.params = req.body.params && req.body.params.length ? JSON.parse(req.body.params) : undefined;
    req.body.isAvailable = req.body.isAvailable ? utils.stringToBoolean(req.body.isAvailable) : undefined;
    req.body.hasDeliveryFee = req.body.hasDeliveryFee ? utils.stringToBoolean(req.body.hasDeliveryFee) : undefined;
    req.body.deliveryMethods = req.body.deliveryMethods && req.body.deliveryMethods.length ? JSON.parse(req.body.deliveryMethods) : undefined;
    req.body.paymentOptions = req.body.paymentOptions && req.body.paymentOptions.length ? JSON.parse(req.body.paymentOptions) : undefined;
    req.body.region = req.body.region && req.body.region.length ? JSON.parse(req.body.region) : undefined;
    req.body.faqs = req.body.faqs && req.body.faqs.length ? JSON.parse(req.body.faqs) : undefined;
    req.body.imagesToRemove = req.body.imagesToRemove && req.body.imagesToRemove.length ? JSON.parse(req.body.imagesToRemove) : undefined;
    // 
    // req.body.replaceImage = req.body.replaceImage ? utils.stringToBoolean(req.body.replaceImage) : false;
    // req.body.replaceGallery = req.body.replaceGallery ? utils.stringToBoolean(req.body.replaceGallery) : false;

    const { success, data, error } = validation.zIsValidUpdateProductInput(req.body);

    if (success && !!data) {
        req['cleanProductData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

export function checkUpdateProductStateInfo(req, res, next) {

    const { success, data, error } = validation.zIsValidUpdateProductInput(req.body.params);

    if (success && !!data) {
        req['cleanProductData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

export function checkProductIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidProductIdInput(req.body.params);

    if (success && !!data) {
        req['cleanProductIdData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

/////// DELIVERY
/////// DELIVERY
export function checkDeliveryInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidDeliveryInput(req.body.params);

    if (success && !!data) {
        req['cleanDeliveryData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

/////// PLANS
/////// PLANS

export function checkChangePlanInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidChangePlanInput(req.body.params);

    if (success && !!data) {
        req['cleanChangePlanStatusData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

export function checkUserPlanIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidUserPlanIdInput(req.body.params);

    if (success && !!data) {
        req['cleanUserPlanIdData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};



/////// PAYMENTS
/////// PAYMENTS
export function checkInitPaymentInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidInitPaymentInput(req.body.params);

    if (success && !!data) {
        req['cleanInitPaymentData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkPaymentStatusInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidPaymentStatusInput(req.body.params);

    if (success && !!data) {
        req['cleanPaymentStatusData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest', error),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkSearchInfo(req, res, next) {
    const searchText = req.params.text || req.body.params.text || req.query.text;
    if (!searchText) return res.send(resp.getRes(resp.getError('request', 'noData')));
    req.searchText = sanitiser.XSani(searchText);
    next();
};
