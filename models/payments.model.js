import mongoose from 'mongoose';
import { COLLECTION, PAYMENT_GATEWAY, PAYMENT_METHODS, PAYMENT_STATUS } from "../constants/db.constant.js";

const paymentSchema = new mongoose.Schema({
    payerId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true,
    },
    typeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: COLLECTION.VENDORS_PLAN,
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
        unique: true,
    },
    additionalInfo: { // Optional field for any extra payment-related information
        type: [String],
        maxlength: 500,
    },
}, { timestamps: true });


// paymentSchema.virtual('payerInfo', {
//     ref: function () {
//         if (this.paymentType === PAYMENT_TYPE.ORDER) {
//             return COLLECTION.USERS
//         } else if (this.paymentType === PAYMENT_TYPE.REFUND) {
//             return COLLECTION.AGENCE_STORES
//         } else {
//             return COLLECTION.ADMINS
//         }
//     },
//     localField: 'payerId',
//     foreignField: '_id',
//     justOne: true,
// });

// paymentSchema.virtual('receiverInfo', {
//     ref: function () {
//         if (this.paymentType === PAYMENT_TYPE.ORDER) {
//             return COLLECTION.AGENCE_STORES
//         } else if (this.paymentType === PAYMENT_TYPE.REFUND) {
//             return COLLECTION.USERS
//         } else { // can the the Id of a store owner or agent/ thier info will be gooten from eht request, not from the payment
//             return COLLECTION.DELIVERY_AGENT || COLLECTION.AGENCE_ADMIN
//         }
//     },
//     localField: 'receiverId',
//     foreignField: '_id',
//     justOne: true,
// });

// paymentSchema.virtual('middleManInfo', {
//     ref: function () {
//         if (this.paymentType === PAYMENT_TYPE.ORDER) {
//             return COLLECTION.DELIVERY_AGENT
//         } else if (this.paymentType === PAYMENT_TYPE.REFUND) {
//             return COLLECTION.ADMINS
//         } else { // it is only system when cashout
//             return 'SYSTEM'
//         }
//     },
//     localField: 'middleManId',
//     foreignField: '_id',
//     justOne: true,
// });

const PaymentTransactions = mongoose.model(COLLECTION.PAYMENT_TRANSACTIONS, paymentSchema);
export default PaymentTransactions;
