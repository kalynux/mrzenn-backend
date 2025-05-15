/*eslint-disable*/
import libphonenumber from 'google-libphonenumber';
import { ROLE } from '../constants/db.constant.js';
import {
    agentSchema,
    newBottleSchema,
    adminSchema,
    userLoginSchema,
    userSchema,
    userSocialLoginSchema,
    agenceAdminSchema,
    updateBottleSchema,
    newOrderSchema,
    updateOrderSchema,
    agentUpdateSchema,
    agenceAdminUpdateSchema,
    adminUpdateSchema,
    userUpdateSchema,
    changeOrderStatusSchema,
    initPaymentSchema,
    newTicketSchema,
    updateTicketSchema,
    bottleIdSchema,
    adminLoginSchema,
    storeIdSchema,
    updateStoreSchema,
    newStoreSchema,
    storeOwnerSchema,
    storeBottlesSchema,
    storeSingleBottleSchema,
    userIdSchema,
    requestSchema,
    changeRequestStatusSchema,
    resetPassSchema,
    bottleIdsSchema,
    orderIdSchema,
    paymentStatusSchema,
    initCashPaymentSchema,
} from '../models/validation.model.js';
// import Joi from 'joi';

class Validation {
    constructor() { }

    isValidUsername = (data) => {
        const regex = /^(?![_\.])(?!.*[_.]{2})[a-zA-Z0-9_]{3,16}$/;
        return regex.test(data);
    };

    isValidEmailO = (data) => {
        const regex = /\w+@\w+\.\w+/;
        return regex.test(data);
    };

    isValidEmail = (data) => {
        const regex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$/;
        return regex.test(data);
    };

    isValidPhone = (data) => {
        const regex = /^\+(?:[0-9]●?){6,14}[0-9]$/;
        if (!regex.test(data)) return false;
        try {
            const phoneUtil = libphonenumber.PhoneNumberUtil.getInstance();
            const phoneNumber = phoneUtil.parse(data);
            return phoneUtil.isValidNumber(phoneNumber);
        } catch (error) {
            return null;
        }
    };

    isValidNumberO = (data) => {
        const regex = /^(?=.{8,100}$)\d+$/;
        return regex.test(data);
    };

    isValidNumber = (data) => {
        const regex = /^-?\d*\.?\d+$/;
        return regex.test(data);
    };

    isValidText = (data) => {
        const regex = /^[A-Za-z\s]+$/;
        return regex.test(data);
    };

    isValidUserPass = (data) => {
        const regex = /^[a-zA-Z0-9@#&]{4,100}$/;
        return regex.test(data);
    };

    isValidPassword = (data) => {
        const regex = /^(?!.*(--))(?!.*[<>])(?!.*[<>])[A-Za-z\d@$!%*?&#£]{4,16}$/;
        return regex.test(data);
        // const regex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{4,16}$/; // the strongest regex pass
        // const regex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{4,16}$/;
        // const regex = /^(?![_\.])(?!.*[_.]{2})[a-zA-Z0-9._]{3,16}$/;
    };

    isValidAddress(data) {
        const regex = /^[A-Za-z0-9\s\-\.,#]+$/;
        return regex.test(data);
        const regexe = /^[a-zA-Z0-9,-]+$/;
    }

    isValidFacebook(data) {
        const regex =
            /^(?:(?:https?:\/\/)?(?:www\.)?(?:facebook\.com|fb\.watch|fb\.me|fb\.com|)\/(?:[\w\-]+\/?)*(?:\?.*)?(?:#.*)?)$/;
        return regex.test(data);
    }

    isValidLink(data) {
        const regex = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.){1,}[a-zA-Z]{2,}$/;
        return regex.test(data);
    }

    isValidOrgName = (data) => {
        const regex = /^[a-zA-Z0-9-]+$/;
        return regex.test(data);
    };

    isValidOrgLoc = (data) => {
        const regex = /^[a-zA-Z0-9,-]+$/;
        return regex.test(data);
    };

    isValidOrgPass = (data) => {
        const regex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*\W).{6,}$/;
        return regex.test(data);
    };

    zIsValidLoginInput(input, role = '') {
        if (!role || role === ROLE.USER) {
            return userLoginSchema.safeParse(input);
        } else {
            return adminLoginSchema.safeParse(input);
        }
    }

    zIsValidRegistrationInput(input, role = '') {
        if (role === ROLE.DELIVERY_AGENT) {
            return agentSchema.safeParse(input);
        } else if (role === ROLE.ADMIN || role === ROLE.ASSISTANT) {
            return agenceAdminSchema.safeParse(input);
        } else if (role === ROLE.SUPER_ADMIN || role === ROLE.SUPER_ASSISTANT) {
            return adminSchema.safeParse(input);
        } else {
            return userSchema.safeParse(input);
        }
    }

    zIsValidStoreOwnerRegistrationInput(input, role = '') {
        if (role === ROLE.ADMIN) {
            return storeOwnerSchema.safeParse(input);
        } else {
            return agenceAdminSchema.safeParse(input);
        }
    }

    zIsValidUserUpdateInput(input, role = '') {
        console.log({role})
        if (role === ROLE.DELIVERY_AGENT) {
            return agentUpdateSchema.safeParse(input);
        } else if (role === ROLE.ADMIN || role === ROLE.ASSISTANT) {
            return agenceAdminUpdateSchema.safeParse(input);
        } else if (role === ROLE.SUPER_ADMIN || role === ROLE.SUPER_ASSISTANT) {
            return adminUpdateSchema.safeParse(input);
        } else {
            return userUpdateSchema.safeParse(input);
        }
    }

    zIsValidResetPassInput(input) {
        return resetPassSchema.safeParse(input);
    }

    zIsValidUserSocialLogin(input) {
        return userSocialLoginSchema.safeParse(input);
    }

    zIsValidUserIdInput(input) {
        return userIdSchema.safeParse(input);
    }

    zIsValidNewBottleInput(input) {
        return newBottleSchema.safeParse(input);
    }

    zIsValidUpdateBottleInput(input) {
        return updateBottleSchema.safeParse(input);
    }

    zIsValidBottleIdInput(input) {
        return bottleIdSchema.safeParse(input);
    }

    zIsValidBottleIdsInput(input) {
        return bottleIdsSchema.safeParse(input);
    }

    zIsValidNewStoreInput(input) {
        return newStoreSchema.safeParse(input);
    }

    zIsValidUpdateStoreInput(input) {
        return updateStoreSchema.safeParse(input);
    }

    zIsValidStoreIdInput(input) {
        return storeIdSchema.safeParse(input);
    }

    zIsValidStoreSingleBottleInput(input) {
        return storeSingleBottleSchema.safeParse(input);
    }

    zIsValidStoreBottlesInput(input) {
        return storeBottlesSchema.safeParse(input);
    }

    zIsValidNewOrderInput(input) {
        return newOrderSchema.safeParse(input);
    }

    zIsValidUpdateOrderInput(input) {
        return updateOrderSchema.safeParse(input);
    }

    zIsValidOrderIdInput(input) {
        return orderIdSchema.safeParse(input);
    }

    zIsValidChangeOrderStatusInput(input) {
        return changeOrderStatusSchema.safeParse(input);
    }

    zIsValidRequestInput(input) {
        return requestSchema.safeParse(input);
    }

    zIsValidChangeRequestStatusInput(input) {
        return changeRequestStatusSchema.safeParse(input);
    }

    zIsValidInitPaymentInput(input) {
        return initPaymentSchema.safeParse(input);
    }

    zIsValidPaymentStatusInput(input) {
        return paymentStatusSchema.safeParse(input);
    }

    zIsValidInitCashPaymentInput(input) {
        return initCashPaymentSchema.safeParse(input);
    }

    zIsValidNewTicketInput(input) {
        return newTicketSchema.safeParse(input);
    }

    zIsValidUpdateTicketInput(input) {
        return updateTicketSchema.safeParse(input);
    }
}
export default Validation;
