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
        req['cleanLData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    };
};

export function checkUserInfo(req, res, next) {
    const isAssistant = req.body?.backAction && req.body?.backAction.toLowerCase().includes('assistant')
    const isAgent = req.body?.backAction && req.body?.backAction.toLowerCase().includes('agent')
    const preDefRole = isAssistant ? ROLE.ASSISTANT : isAgent ? ROLE.DELIVERY_AGENT : req.body.params?.role;
    req.body.params = { ...req.body.params, ...(req.body.params?.role ? { role: preDefRole } : req.body.params?.role) }

    const { success, data, error } = validation.zIsValidRegistrationInput(
        req.body.params,
        preDefRole
    );
    const { success: l_success, data: l_data, error: l_error } = validation.zIsValidLoginInput(req.body.params, preDefRole);

    if (success && l_success && !!data && !!l_data) {
        req['cleanData'] = data;
        req['cleanLData'] = l_data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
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
                response: resp.getError('request', 'badRequest'),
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
                response: resp.getError('request', 'badRequest'),
                message: error?.issues,
                field: 'errors',
            })
        );
    };
};

export function checkSocialUserInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidRegistrationInput(
        req.body.params,
        req.body.params?.role
    );

    // return res.send({ success, data, error });

    if (success && !!data) {
        req['cleanData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};


export function checkUserIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidUserIdInput(req.body.params);

    if (success && !!data) {
        req['cleanUserIdData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

// BOTTLES
export function checkBottleInfo(req, res, next) {
    const isNewBottle = req.body.backAction == "addBottles";

    req.body.size = req.body.size ? Number(req.body.size) : undefined;
    req.body.price = req.body.price ? Number(req.body.price) : undefined;

    // req.body.currency = JSON.parse(req.body.currency);
    req.body.sizeUnit = req.body.sizeUnit ? JSON.parse(req.body.sizeUnit) : isNewBottle ? {} : undefined;
    req.body.currency = req.body.currency ? JSON.parse(req.body.currency) : isNewBottle ? {} : undefined;
    req.body.images = req.body.images ? JSON.parse(req.body.images) : isNewBottle ? [] : undefined;
    req.body.imagesToReplace = req.body.imagesToReplace ? JSON.parse(req.body.imagesToReplace) : isNewBottle ? [] : undefined;


    const { success, data, error } = validation[isNewBottle ? 'zIsValidNewBottleInput' : 'zIsValidUpdateBottleInput'](req.body);

    if (success && !!data) {
        req['cleanBottleData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    };
};

export function checkBottleIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidBottleIdInput(req.body.params);

    if (success && !!data) {
        req['cleanBottleIdData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    };
};

export function checkBottleIdsInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidBottleIdsInput(req.body.params);

    if (success && !!data) {
        req['cleanBottleIdsData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    };
};

// STORES
export function checkStoreInfo(req, res, next) {

    const isNewStore = req.body.backAction === "addStore";

    // Parse and clean store data
    req.body.params = req.body.params ? JSON.parse(req.body.params) : isNewStore ? {} : undefined;
    req.body.location = req.body.location ? JSON.parse(req.body.location) : isNewStore ? {} : undefined;
    req.body.paymentMethods = req.body.paymentMethods ? JSON.parse(req.body.paymentMethods) : isNewStore ? [] : undefined;
    req.body.openingHours = req.body.openingHours ? JSON.parse(req.body.openingHours) : isNewStore ? [] : undefined;
    req.body.servicesOffered = req.body.servicesOffered ? JSON.parse(req.body.servicesOffered) : isNewStore ? [] : undefined;
    req.body.contactNumber = req.body.contactNumber ? JSON.parse(req.body.contactNumber) : isNewStore ? [] : undefined;
    req.body.serviceFee = req.body.serviceFee ? Number(req.body.serviceFee) : isNewStore ? [] : undefined;
    // req.body.imagesToReplace = req.body.imagesToReplace ? JSON.parse(req.body.imagesToReplace) : isNewStore ? [] : undefined;
    req.body.replaceBanner = req.body.replaceBanner ? utils.stringToBoolean(req.body.replaceBanner) : false;
    req.body.replaceLogo = req.body.replaceLogo ? utils.stringToBoolean(req.body.replaceLogo) : false;


    // Validate owner data (only for new store creation)
    if (isNewStore) {
        const { success: ownerSuccess, data: ownerData, error: ownerError } = validation.zIsValidStoreOwnerRegistrationInput(
            req.body.params,
            req.body.params?.role
        );

        if (!ownerSuccess) {
            return res.send(
                resp.setCustomRes({
                    response: resp.getError('request', 'badRequest'),
                    message: ownerError.issues,
                    field: 'errors',
                })
            );
        }
        req['cleanOwnerData'] = ownerData; // Set cleanOwnerData if validation succeeds
    };

    // Validate store data
    const { success: storeSuccess, data: storeData, error: storeError } = validation[
        isNewStore ? 'zIsValidNewStoreInput' : 'zIsValidUpdateStoreInput'
    ](req.body);

    console.log("// BODY ///// BODY ///// BODY ////// BODY //");
    console.log({ storeData });

    if (storeSuccess) {
        req['cleanStoreData'] = storeData; // Set cleanStoreData if validation succeeds
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: storeError.issues,
                field: 'errors',
            })
        );
    };
};

export function checkStoreIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidStoreIdInput(req.body.params);

    if (success && !!data) {
        req['cleanStoreIdData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};



export function checkStoreBottleInfo(req, res, next) {
    const isBulkUpdate = req.body.backAction === "updateAllBottles";

    const { success, data, error } = validation[
        isBulkUpdate ? 'zIsValidStoreBottlesInput' : 'zIsValidStoreSingleBottleInput'
    ](req.body.params);

    if (success && !!data) {
        req['cleanStoreBottleData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

// ORDERS
export function checkOrderIdInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidOrderIdInput(req.body.params);

    if (success && !!data) {
        req['cleanOrderIdData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

export function checkOrderInfo(req, res, next) {
    const isNewOrder = req.body.backAction == "addOrders";

    const { success, data, error } = validation[isNewOrder ? 'zIsValidNewOrderInput' : 'zIsValidUpdateOrderInput'](req.body.params);

    if (success && !!data) {
        req['cleanOrderData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

export function checkChangeOrderStatusInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidChangeOrderStatusInput(req.body.params);

    if (success && !!data) {
        req['cleanChangeOrderStatusData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
};

export function checkRequestInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidRequestInput(req.body.params);

    if (success && !!data) {
        req['cleanRequestInfo'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkChangeRequestStatusInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidChangeRequestStatusInput(req.body.params);

    if (success && !!data) {
        req['cleanChangeRequestStatusInfo'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkInitPaymentInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidInitPaymentInput(req.body.params);

    if (success && !!data) {
        req['cleanInitPaymentData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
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
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}

export function checkInitCashPaymentInfo(req, res, next) {
    const { success, data, error } = validation.zIsValidInitCashPaymentInput(req.body.params);

    if (success && !!data) {
        req['cleanInitCashPaymentData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    }
}


export function checkTicketInfo(req, res, next) {
    const isNewTicket = req.body.backAction == "addTicket";

    const { success, data, error } = validation[isNewTicket ? 'zIsValidNewTicketInput' : 'zIsValidUpdateTicketInput'](req.body.params);

    if (success && !!data) {
        req['cleanTicketData'] = data;
        next();
    } else {
        res.send(
            resp.setCustomRes({
                response: resp.getError('request', 'badRequest'),
                message: error.issues,
                field: 'errors',
            })
        );
    };
};

export function checkSearchInfo(req, res, next) {
    const searchText = req.params.text || req.body.params.text || req.query.text;
    if (!searchText) return res.send(resp.getRes(resp.getError('request', 'noData')));
    req.searchText = sanitiser.XSani(searchText);
    next();
};
