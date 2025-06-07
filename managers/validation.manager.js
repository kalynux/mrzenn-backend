/*eslint-disable*/
import libphonenumber from 'google-libphonenumber';
import { ROLE } from '../constants/db.constant.js';
import {
    agentSchema,
    userLoginSchema,
    agentUpdateSchema,
    initPaymentSchema,
    adminLoginSchema,
    userIdSchema,
    resetPassSchema,
    paymentStatusSchema,
    addProductSchema,
    updateProductSchema,
    vendorSchema,
    vendorUpdateSchema,
    productIdSchema,
    deliverySchema,
    changePlanSchema,
    userPlanIdSchema,
    agentCodeSchema
} from '../models/validation.model.js';

class Validation {
    constructor() { }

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

    isValidLink(data) {
        const regex = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.){1,}[a-zA-Z]{2,}$/;
        return regex.test(data);
    }

    zIsValidLoginInput(input, role = '') {
        if (role === ROLE.ADMIN || role === ROLE.ASSISTANT) {
            return adminLoginSchema.safeParse(input);
        } else {
            return userLoginSchema.safeParse(input);
        }
    }

    zIsValidRegistrationInput(input, role = '') {
        if (role === ROLE.DELIVERY_AGENT) {
            return agentSchema.safeParse(input);
        } else if (role === ROLE.ADMIN || role === ROLE.ASSISTANT) {
            return { error: { issues: 'NOT YET DEFINED' } }
            // return adminSchema.safeParse(input);
        } else {
            return vendorSchema.safeParse(input);
        }
    }

    zIsValidUserUpdateInput(input, role = '') {
        if (role === ROLE.DELIVERY_AGENT) {
            return agentUpdateSchema.safeParse(input);
        } else if (role === ROLE.ADMIN || role === ROLE.ASSISTANT) {
            return { error: { issues: 'NOT YET DEFINED' } }
            // return adminUpdateSchema.safeParse(input);
        } else {
            return vendorUpdateSchema.safeParse(input);
        }
    }

    zIsValidAgentCodeInput(input) {
        return agentCodeSchema.safeParse(input);
    }

    zIsValidResetPassInput(input) {
        return resetPassSchema.safeParse(input);
    }

    zIsValidUserIdInput(input) {
        return userIdSchema.safeParse(input);
    }
    // PRODUCT
    zIsValidAddProductInput(input) {
        return addProductSchema.safeParse(input);
    }

    zIsValidUpdateProductInput(input) {
        return updateProductSchema.safeParse(input);
    }

    zIsValidProductIdInput(input) {
        return productIdSchema.safeParse(input);
    }

    // PLANS
    zIsValidChangePlanInput(input) {
        return changePlanSchema.safeParse(input);
    }

    zIsValidUserPlanIdInput(input) {
        return userPlanIdSchema.safeParse(input);
    }

    // DELIVERY
    zIsValidDeliveryInput(input) {
        return deliverySchema.safeParse(input);
    }

    // PAYMENTS
    zIsValidInitPaymentInput(input) {
        return initPaymentSchema.safeParse(input);
    }

    zIsValidPaymentStatusInput(input) {
        return paymentStatusSchema.safeParse(input);
    }
}
export default Validation;
