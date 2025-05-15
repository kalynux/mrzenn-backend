import mongoose from 'mongoose';
import { COLLECTION, PAYMENT_GATEWAY, PAYMENT_METHODS, PAYMENT_STATUS, PAYMENT_TYPE } from "../constants/db.constant.js";
import { Common } from "../services/common.service.js";

const paymentSchema = new mongoose.Schema({
    payerId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the User for ORDER Payments or Agence for Request Payments model
        required: true,
        index: true,
    },
    receiverId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Agency for ORDER Payment or Delivery Agent for Request Payments model
        required: true,
        index: true,
    },
    middleManId: {
        type: String, // Will take the Id of the agent who will receive the payment in cash, or will be 'SYSTEM' for othe rpayment method
        required: false,
    },
    paymentType: {
        type: String,
        enum: Object.keys(PAYMENT_TYPE),
        required: true,
    },
    typeId: {
        type: mongoose.Schema.Types.ObjectId, // Reference to the Order or Request model
        required: true,
        index: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0, // Amount must be non-negative
    },
    paymentMethod: {
        type: String,
        enum: Object.keys(PAYMENT_METHODS),
        required: true,
    },
    status: {
        type: String,
        enum: Object.keys(PAYMENT_STATUS),
        default: 'PENDING',
    },
    gateway: {
        type: String,
        enum: Object.keys(PAYMENT_GATEWAY),
        required: true
    },
    transactionId: {
        type: String,
        required: true,
        unique: true, // Ensure unique transaction IDs
    },
    additionalInfo: { // Optional field for any extra payment-related information
        type: [String],
        maxlength: 500,
    },
}, { timestamps: true });


paymentSchema.virtual('payerInfo', {
    ref: function () {
        if (this.paymentType === PAYMENT_TYPE.ORDER) {
            return COLLECTION.USERS
        } else if (this.paymentType === PAYMENT_TYPE.REFUND) {
            return COLLECTION.AGENCE_STORES
        } else {
            return COLLECTION.ADMINS
        }
    },
    localField: 'payerId',
    foreignField: '_id',
    justOne: true,
});

paymentSchema.virtual('receiverInfo', {
    ref: function () {
        if (this.paymentType === PAYMENT_TYPE.ORDER) {
            return COLLECTION.AGENCE_STORES
        } else if (this.paymentType === PAYMENT_TYPE.REFUND) {
            return COLLECTION.USERS
        } else { // can the the Id of a store owner or agent/ thier info will be gooten from eht request, not from the payment
            return COLLECTION.DELIVERY_AGENT || COLLECTION.AGENCE_ADMIN
        }
    },
    localField: 'receiverId',
    foreignField: '_id',
    justOne: true,
});

paymentSchema.virtual('middleManInfo', {
    ref: function () {
        if (this.paymentType === PAYMENT_TYPE.ORDER) {
            return COLLECTION.DELIVERY_AGENT
        } else if (this.paymentType === PAYMENT_TYPE.REFUND) {
            return COLLECTION.ADMINS
        } else { // it is only system when cashout
            return 'SYSTEM'
        }
    },
    localField: 'middleManId',
    foreignField: '_id',
    justOne: true,
});

const PaymentTransactions = mongoose.model(COLLECTION.PAYMENT_TRANSACTIONS, paymentSchema);
export default PaymentTransactions;
