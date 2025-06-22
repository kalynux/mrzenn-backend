import { COLLECTION, MIN_PAYABLE_AMOUNT, PAYMENT_CONFIG, PAYMENT_GATEWAY, PLAN_STATUS, PLAN_TYPE, ROLE } from "../constants/db.constant.js";
import successCode from "../constants/success.constant.js";
import DBManager from "../managers/db.manager.js";
import Utility from "../utils/util.js";
import { Common } from "./common.service.js";
import { MyCoolPayService } from "./mycoolpay.payment.service.js";
import { NotchPayService } from "./notchpay.payment.service.js";
import { PlanService } from "./plan.service.js";
import { Resp } from "./response.service.js";

export class PaymentService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.db = new DBManager(req, res, next);
        this.common = new Common();
        this.resp = new Resp();
        this.planService = new PlanService(req, res, next);
        this.defaultGateway = PAYMENT_GATEWAY.NOTCHPAY
        this.gateway = req.body.gateway?.toUpperCase() || this.defaultGateway;
        this.restrictions = { __v: 0, published: 0 };
    }

    get paymentConfig() {
        return PAYMENT_CONFIG[this.gateway] || PAYMENT_CONFIG[this.defaultGateway];
    }

    initMobilePayment({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { planId, paymentInfo, paymentType } = req.cleanInitPaymentData;

            try {
                if (this.gateway === PAYMENT_GATEWAY.MYCOOLPAY) {
                    // Get the plan cx want to activate
                    const { data: planData, status: planStatus } = await this.planService.getPlanById(planId);

                    if (planStatus === 'error' || !planData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, planData)));
                    }

                    const planPrice = planData.promotion ? planData.promotion_price : planData.actual_price

                    // check plan type and validate the amount
                    if (planData.type === PLAN_TYPE.FIX && paymentInfo.amount !== planPrice) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Incorrect amount, the amount ${paymentInfo.amount} FCFA is different from ${planPrice} FCFA`)));
                    } else if (planData.type === PLAN_TYPE.AUTO && paymentInfo.amount < MIN_PAYABLE_AMOUNT) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Amount paid is less than the minimum amount (${MIN_PAYABLE_AMOUNT} FCFA)`)));
                    }

                    // Initiate payment using MyCoolPay
                    const coolPay = new MyCoolPayService()
                    const { transData, responseData } = await coolPay.processMyCoolPayment(paymentInfo);

                    // create the vendor plan
                    const dataToSave = {
                        vendorId: userId,
                        planId,
                        plan_type: planData.type,
                        price: planPrice,
                        ...(planData.type === PLAN_TYPE.AUTO
                            ? {}
                            : { end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
                        )
                    }
                    const { data: vendorPlanData, status: vendorPlanStatus } = await this.db.updateOne({
                        modelName: COLLECTION.VENDORS_PLAN,
                        filters: { vendorId: userId, plan_type: planData.type },
                        updateData: dataToSave,
                        option: { upsert: true }
                    })

                    if (vendorPlanStatus === 'error' || !vendorPlanData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, vendorPlanData)));
                    }

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userId, // User making the payment
                        typeId: vendorPlanData._id, // Reference to the order
                        amount: transData.transaction_amount, // Amount paid
                        paymentMethod: paymentType, // Payment method (e.g., MOMO, OM, CASH)
                        status: this.paymentConfig.DEFAULT_STATUS.toUpperCase(), // Payment status (e.g., COMPLETED, PENDING)
                        gateway: this.gateway,
                        transactionId: responseData.transaction_ref,
                        additionalInfo: [JSON.stringify({ transData, responseData })] // Additional info as a JSON string
                    };

                    // Save the payment transaction
                    const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                    if (paymentStatus === 'error' || !savedPayment) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                    }

                    const { amount, paymentMethod, transactionId, _id, status } = savedPayment.toObject()

                    const ussdCode = this.extractUSSDCode(responseData.ussd)
                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes({ message: { amount, paymentMethod, transactionId, _id, status, gateway: this.gateway, planId, ussdCode } }),
                        message: "Payment initiated successfully",
                        field: 'info',
                    }));
                } else if (this.gateway === PAYMENT_GATEWAY.NOTCHPAY) {
                    // Get the plan cx want to activate
                    const { data: planData, status: planStatus } = await this.planService.getPlanById(planId);

                    if (planStatus === 'error' || !planData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, planData)));
                    }

                    const planPrice = planData.promotion ? planData.promotion_price : planData.actual_price

                    // check plan type and validate the amount
                    if (planData.type === PLAN_TYPE.FIX && paymentInfo.amount !== planPrice) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Incorrect amount, the amount ${paymentInfo.amount} FCFA is different from ${planPrice} FCFA`)));
                    } else if (planData.type === PLAN_TYPE.AUTO && paymentInfo.amount < MIN_PAYABLE_AMOUNT) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Amount paid is less than the minimum amount (${MIN_PAYABLE_AMOUNT} FCFA)`)));
                    }

                    // Initiate payment using NotchPay
                    const notchPay = new NotchPayService()
                    const { transData, responseData } = await notchPay.processNotchPayment(paymentInfo);

                    // create the vendor plan
                    const dataToSave = {
                        vendorId: userId,
                        planId,
                        plan_type: planData.type,
                        price: planPrice,
                        ...(planData.type === PLAN_TYPE.AUTO
                            ? {}
                            : { end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
                        )
                    }
                    const { data: vendorPlanData, status: vendorPlanStatus } = await this.db.updateOne({
                        modelName: COLLECTION.VENDORS_PLAN,
                        filters: { vendorId: userId, plan_type: planData.type },
                        updateData: dataToSave,
                        option: { upsert: true }
                    })

                    if (vendorPlanStatus === 'error' || !vendorPlanData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, vendorPlanData)));
                    }

                    // Save payment information
                    const paymentTransaction = {
                        payerId: userId, // User making the payment
                        typeId: vendorPlanData._id, // Reference to the order
                        amount: transData.transaction.amount, // Amount paid
                        paymentMethod: paymentType, // Payment method (e.g., MOMO, OM, CASH)
                        status: this.paymentConfig.DEFAULT_STATUS.toUpperCase(), // Payment status (e.g., COMPLETED, PENDING)
                        gateway: this.gateway,
                        transactionId: transData.transaction.reference,
                        additionalInfo: [JSON.stringify({ transData, responseData })] // Additional info as a JSON string
                    };

                    // Save the payment transaction
                    const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

                    if (paymentStatus === 'error' || !savedPayment) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                    }

                    const { amount, paymentMethod, transactionId, _id, status } = savedPayment.toObject()

                    const ussdCode = this.extractUSSDCode(responseData.message)
                    // Return success response
                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes({ message: { amount, paymentMethod, transactionId, _id, status, gateway: this.gateway, orderId: planId, ussdCode } }),
                        message: "Payment initiated successfully",
                        field: 'info',
                    }));
                }
            } catch (error) {
                error.message = `Error in initMobilePayment: ${error.message}`;
                reject(error);
            }
        });
    }

    checkPaymentStatus({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId } = req.authInfo;
            const { transaction_ref, paymentId } = req.cleanPaymentStatusData;

            try {
                // get the transaction info from the db
                const { data, status } = await this.getPaymentTransaction({ paymentId, transaction_ref });

                if (status === 'error' || this.utils.isEmpty(data)) {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                }

                // // if the payment is already completed, just return "completed" as to avoid duplicates checking
                // if (data.status.toUpperCase() === PAYMENT_CONFIG[data.gateway].COMPLETED_STATUS.toUpperCase()) {
                //     const { paymentMethod, transactionId, _id, status } = data
                //     return resolve(this.resp.getRes({ message: { paymentMethod, transactionId, _id, status, gateway: data.gateway } }));
                // }

                if (data.gateway === PAYMENT_GATEWAY.MYCOOLPAY) {
                    const coolPay = new MyCoolPayService()
                    const response = await coolPay.getMyCoolPaymentStatus(data.transactionId)

                    if (response && response.transaction_status.toUpperCase() !== data.status.toUpperCase()) {
                        // update transaction and vendor plan
                        const paymentInfo = {
                            status: response.transaction_status.toUpperCase(),
                            conditions: {
                                additionalInfo: {
                                    push: JSON.stringify({ ...response, timestamp: new Date(), userId })
                                }
                            }
                        }

                        // Save the payment transaction
                        const { data: savedPayment, status: paymentStatus } = await this.updatePaymentTransaction({ paymentId: data._id, updateData: paymentInfo });

                        if (paymentStatus === 'error' || !savedPayment) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                        }

                        const amountPaid = response.transaction_status === PAYMENT_CONFIG[data.gateway].COMPLETED_STATUS ? response.transaction_amount : 0;

                        // Update the plan only if the amountpaid is different from 0
                        if (amountPaid > 0) {
                            const { data: updatedVendorPlanData, status: updateVendorPlanStatus } = await this.updateVendorPlanPayment({ planId: savedPayment.typeId, amountPaid, planType: data.typeId.plan_type });

                            if (updateVendorPlanStatus === 'error' || !updatedVendorPlanData) {
                                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedVendorPlanData)));
                            }
                        }
                        const { paymentMethod, transactionId, _id, status } = savedPayment.toObject()

                        // Return success response
                        return resolve(this.resp.getRes({ message: { paymentMethod, transactionId, _id, status, gateway: data.gateway } }));
                    } else {
                        return resolve(this.resp.setCustomRes({
                            response: this.resp.getRes({ message: { ...req.body.params, status: response.transaction_status, gateway: data.gateway } }),
                            message: 'Same status. Please check later',
                            field: 'info',
                        }))
                    }
                } else if (data.gateway === PAYMENT_GATEWAY.NOTCHPAY) {
                    const notchPay = new NotchPayService()
                    const response = await notchPay.getNotchPaymentStatus(data.transactionId)

                    if (response && response.transaction.status.toUpperCase() !== data.status.toUpperCase()) {
                        // update transaction and vendor plan
                        const paymentInfo = {
                            status: response.transaction.status.toUpperCase(),
                            conditions: {
                                additionalInfo: {
                                    push: JSON.stringify({ ...response, timestamp: new Date(), userId })
                                }
                            }
                        }

                        // Save the payment transaction
                        const { data: savedPayment, status: paymentStatus } = await this.updatePaymentTransaction({ paymentId: data._id, updateData: paymentInfo });

                        if (paymentStatus === 'error' || !savedPayment) {
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
                        }

                        const amountPaid = response.transaction.status === PAYMENT_CONFIG[data.gateway].COMPLETED_STATUS ? response.transaction.amount : 0;

                        // Update the plan only if the amountpaid is different from 0
                        if (amountPaid > 0) {
                            const { data: updatedVendorPlanData, status: updateVendorPlanStatus } = await this.updateVendorPlanPayment({ planId: savedPayment.typeId, amountPaid, planType: data.typeId.plan_type });

                            if (updateVendorPlanStatus === 'error' || !updatedVendorPlanData) {
                                return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedVendorPlanData)));
                            }
                        }

                        const { paymentMethod, transactionId, _id, status } = savedPayment.toObject()

                        // Return success response
                        return resolve(this.resp.getRes({ message: { paymentMethod, transactionId, _id, status, gateway: data.gateway } }));
                    } else {
                        return resolve(this.resp.setCustomRes({
                            response: this.resp.getRes({ message: { ...req.body.params, status: response.transaction.status, gateway: data.gateway } }),
                            message: 'Same status. Please check later',
                            field: 'info',
                        }))
                    }
                }
            } catch (error) {
                error.message = `Error in checkPaymentStatus: ${error.message}`;
                reject(error);
            }
        })
    }



    // initCashPayment({ req, res }) {
    //     return new Promise(async (resolve, reject) => {
    //         const { userId, role } = req.authInfo; // User confirming the payment (e.g., store admin or delivery agent)
    //         const { orderId, amountCollected } = req.cleanInitCashPaymentData;

    //         try {
    //             // Fetch the order
    //             const { data: orderData, status: orderStatus } = await this.orderService.getOrderWithRefs({
    //                 orderId,
    //                 refs: [], // Add any necessary references
    //             });

    //             if (orderStatus === 'error' || !orderData) {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
    //             }

    //             // Validate the payment method // should not be use as a customer can pay part by MOBILE and the rest in CASH
    //             // if (orderData.paymentInfo.paymentMethod !== PAYMENT_METHODS.CASH) {
    //             //     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Invalid payment method")));
    //             // }

    //             // Validate the amount collected
    //             if (amountCollected < 1000 || amountCollected > orderData.paymentInfo.amountLeft) {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "Amount collected either less than the mininum (1000 XAF) or is more than the amount left to pay")));
    //             }

    //             // Save payment information
    //             const paymentTransaction = {
    //                 payerId: orderData.userId, // User who placed the order
    //                 receiverId: orderData.storeId, // Store receiving the payment
    //                 middleManId: orderData.agentId, // Delivery agent who collected the cash
    //                 paymentType: PAYMENT_TYPE.ORDER, // Payment type is ORDER
    //                 typeId: orderId, // Reference to the order
    //                 amount: amountCollected, // Amount collected
    //                 paymentMethod: PAYMENT_METHODS.CASH, // Payment method is CASH
    //                 status: PAYMENT_STATUS.COMPLETED, // Payment status is COMPLETED
    //                 transactionId: `CASH-${orderId}-${Date.now()}`, // Generate a unique transaction ID for cash payments
    //                 gateway: PAYMENT_GATEWAY.CASH_IN_HAND,
    //                 additionalInfo: [JSON.stringify({
    //                     collectedBy: userId, // User confirming the payment
    //                     amountCollected,
    //                     role,
    //                     timestamp: new Date(),
    //                 })], // Additional info as a JSON string
    //             };

    //             // Save the payment transaction
    //             const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

    //             if (paymentStatus === 'error' || !savedPayment) {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
    //             }

    //             // Update the order
    //             const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId, amountPaid: amountCollected, savedPaymentId: savedPayment._id });

    //             if (updateStatus === 'error' || !updatedOrder) {
    //                 return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
    //             }

    //             // Return success response
    //             return resolve(this.resp.setCustomRes({
    //                 response: this.resp.getRes(savedPayment),
    //                 message: 'Cash payment saved successfully',
    //                 field: 'info',
    //             }));
    //         } catch (error) {
    //             error.message = `Error in initCashPayment: ${error.message}`;
    //             reject(error);
    //         }
    //     });
    // }

    // initMobileCashOut(paymentRequestInfo) {
    //     return new Promise(async (resolve, reject) => {
    //         const { userInfo, paymentInfo, requestInfo } = paymentRequestInfo;
    //         const isCashout = requestInfo.requestType === PAYMENT_TYPE.CASHOUT;
    //         const isRefund = requestInfo.requestType === PAYMENT_TYPE.REFUND;

    //         try {
    //             if (this.gateway === PAYMENT_GATEWAY.MYCOOLPAY) {
    //                 return resolve(this.resp.setCustomRes({
    //                     response: this.resp.getError(undefined, undefined, `Payout is not implemented for this gateway: ${this.gateway}`),
    //                     message: 'An error occured',
    //                     field: 'info',
    //                 }));

    //                 const coolPay = new MyCoolPayService()

    //                 // apply the system fee on cashout
    //                 if (requestInfo.requestType === PAYMENT_TYPE.CASHOUT) {
    //                     paymentInfo.amount = this.applySystemCashOutFee(paymentInfo.amount);
    //                 }

    //                 // Process MyCoolPay cash out
    //                 const { transData, responseData } = await coolPay.processMyCoolPayCashOut({ userInfo, paymentInfo });

    //                 // Save payment information
    //                 const paymentTransaction = {
    //                     payerId: userInfo.payerId, // User making the payment
    //                     receiverId: userInfo._id, // Store receiving the payment
    //                     middleManId: 'SYSTEM',
    //                     paymentType: PAYMENT_TYPE.CASHOUT, // Payment type is ORDER
    //                     typeId: requestInfo._id, // Reference to the request
    //                     amount: paymentInfo.amount, // Amount paid
    //                     paymentMethod: PAYMENT_METHODS.MOBILE, // Payment method (e.g., MOMO, OM, CASH)
    //                     status: requestInfo.requestType === PAYMENT_TYPE.CASHOUT ? PAYMENT_STATUS.COMPLETED : PAYMENT_STATUS.REFUNDED, // Payment status (e.g., COMPLETED, PENDING)
    //                     gateway: this.gateway,
    //                     transactionId: responseData.transaction_ref,
    //                     conditions: {
    //                         additionalInfo: {
    //                             push: JSON.stringify({ transData, responseData })
    //                         }
    //                     } // Additional info as a JSON string
    //                 };

    //                 // Save the payment transaction
    //                 const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

    //                 if (paymentStatus === 'error' || !savedPayment) {
    //                     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
    //                 }

    //                 // Save the transaction Id in the request
    //                 const { data: savedRequest, status: requestStatus } = await this.updateRequestPayment({ requestId: requestInfo._id, savedPaymentId: savedPayment._id });

    //                 if (requestStatus === 'error' || !savedRequest) {
    //                     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedRequest)));
    //                 }

    //                 // update the order or the user's cashout amount
    //                 if (isRefund) {
    //                     const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId: requestInfo.typeId, amountPaid: -paymentInfo.amount, savedPaymentId: savedPayment._id });

    //                     if (updateStatus === 'error' || !updatedOrder) {
    //                         return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
    //                     }
    //                 } else {
    //                     const { data: updatedUser, status: updateStatus } = await this.updateUserCashoutAmount({ userInfo, amount: paymentInfo.amount });

    //                     if (updateStatus === 'error' || !updatedUser) {
    //                         return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedUser)));
    //                     }
    //                 }

    //                 // Return success response
    //                 return resolve(this.resp.setCustomRes({
    //                     response: this.resp.getRes('SUCCESS'),
    //                     message: 'Cash out proceed successfully',
    //                     field: 'info',
    //                 }));

    //             } else if (this.gateway === PAYMENT_GATEWAY.NOTCHPAY) {

    //                 const notchPay = new NotchPayService()

    //                 // apply the system fee on cashout
    //                 if (isCashout) {
    //                     paymentInfo.amount = this.applySystemCashOutFee(paymentInfo.amount);
    //                 }

    //                 // Process NotchPay cash out
    //                 const { transData, responseData, error } = await notchPay.processNotchPayCashOut({ userInfo, paymentInfo });

    //                 if (error)
    //                     return resolve(this.resp.setCustomRes({
    //                         response: this.resp.getError(undefined, undefined, responseData.message),
    //                         message: 'An error occured',
    //                         field: 'info',
    //                     }));

    //                 const getTrxStatus = responseData.transfer.status === this.paymentConfig.PAYMENT_STATUS.FAILED ? PAYMENT_STATUS.FAILED : responseData.transfer.status !== this.paymentConfig.COMPLETED_STATUS ? PAYMENT_STATUS.PENDING : isCashout ? PAYMENT_STATUS.COMPLETED : PAYMENT_STATUS.REFUNDED;

    //                 // Save payment information
    //                 const paymentTransaction = {
    //                     payerId: isRefund ? requestInfo.storeId : userInfo.payerId, // store if REFUND
    //                     receiverId: userInfo._id, // Store receiving the payment OR Agent OR USER if refund
    //                     middleManId: isRefund ? userInfo.payerId : 'SYSTEM',
    //                     paymentType: isRefund ? PAYMENT_TYPE.REFUND : PAYMENT_TYPE.CASHOUT,
    //                     typeId: requestInfo._id, // Reference to the request
    //                     amount: paymentInfo.amount, // Amount paid
    //                     paymentMethod: PAYMENT_METHODS.MOBILE, // Payment method (e.g., MOMO, OM, CASH)
    //                     status: getTrxStatus, // Payment status (e.g., COMPLETED, PENDING)
    //                     gateway: this.gateway,
    //                     transactionId: responseData.transfer.reference,
    //                     conditions: {
    //                         additionalInfo: {
    //                             push: JSON.stringify({ transData, responseData })
    //                         }
    //                     } // Additional info as a JSON string
    //                 };

    //                 // Save the payment transaction
    //                 const { data: savedPayment, status: paymentStatus } = await this.savePaymentTransaction(paymentTransaction);

    //                 if (paymentStatus === 'error' || !savedPayment) {
    //                     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedPayment)));
    //                 }

    //                 // Save the transaction Id in the request
    //                 const { data: savedRequest, status: requestStatus } = await this.updateRequestPayment({ requestId: requestInfo._id, savedPaymentId: savedPayment._id });

    //                 if (requestStatus === 'error' || !savedRequest) {
    //                     return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, savedRequest)));
    //                 }

    //                 // update the order or the user's cashout amount
    //                 if (isRefund) {
    //                     const { data: updatedOrder, status: updateStatus } = await this.updateOrderPayment({ orderId: requestInfo.typeId, amountPaid: -responseData.transfer.amount, savedPaymentId: savedPayment._id });

    //                     if (updateStatus === 'error' || !updatedOrder) {
    //                         return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedOrder)));
    //                     }
    //                 } else {
    //                     const { data: updatedUser, status: updateStatus } = await this.updateUserCashoutAmount({ userInfo, amount: responseData.transfer.amount_total });

    //                     if (updateStatus === 'error' || !updatedUser) {
    //                         return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, updatedUser)));
    //                     }
    //                 }

    //                 // Return success response
    //                 return resolve(this.resp.setCustomRes({
    //                     response: this.resp.getRes('SUCCESS'),
    //                     message: 'Cash out proceed successfully',
    //                     field: 'info',
    //                 }));
    //             }
    //         } catch (error) {
    //             error.message = `Error in initMobileCashOut: ${error.message}`;
    //             reject(error);
    //         }
    //     });
    // }

    // applySystemCashOutFee(amount, apply = true) {
    //     if (typeof amount !== 'number' || amount < 0) {
    //         throw new Error('Invalid amount');
    //     }

    //     // Calculate the fee
    //     const percentageFee = this.paymentConfig.SYSTEM_PAYOUT_FEE || 2;

    //     const fee = (amount * percentageFee) / 100

    //     // Calculate the net amount after deducting the fee
    //     const netAmount = apply ? amount - fee : amount + fee;

    //     // Ensure the net amount is not negative
    //     if (netAmount < 0) {
    //         throw new Error('Amount after fee deduction is negative');
    //     }

    //     return netAmount;
    // }

    extractUSSDCode(message) {
        if (!message || typeof message !== 'string') {
            return null;
        }

        // This regex pattern looks for sequences that start with * or # and contain
        // digits, *, and # characters, ending with #
        const ussdPattern = /[*#][*#0-9]+#/g;

        const matches = message.match(ussdPattern);

        // Return the first match or null if no matches found
        return matches && matches.length > 0 ? matches[0] : null;
    }

    ///////////////////////////////
    ///////////////////////////////
    ///////////////////////////////

    async savePaymentTransaction(paymentTransaction) {
        return await this.db.save({
            modelName: COLLECTION.PAYMENT_TRANSACTIONS,
            data: paymentTransaction,
        });
    }

    async getPaymentTransaction({ paymentId, transaction_ref, restrictions = {} }) {
        const filters = {
            ...(paymentId ? { _id: paymentId } : {}),
            ...(transaction_ref ? { transactionId: transaction_ref } : {})
        }
        return await this.db.getOneWithRefs({
            modelName: COLLECTION.PAYMENT_TRANSACTIONS,
            filters,
            restrictions: this.utils.isEmpty(restrictions) ? this.restrictions : restrictions,
            refs: [
                {
                    path: 'typeId',
                    select: 'plan_type'
                }
            ]
        });
    }

    async updatePaymentTransaction({ paymentId, updateData }) {
        return await this.db.updateOne({
            modelName: COLLECTION.PAYMENT_TRANSACTIONS,
            filters: { _id: paymentId },
            updateData,
            restrictions: this.restrictions
        });
    }

    async updateVendorPlanPayment({ planId, amountPaid, planType }) {
        const updatedPlan = await this.db.updateOne({
            modelName: COLLECTION.VENDORS_PLAN,
            filters: { _id: planId },
            updateData: {
                $set: {
                    status: PLAN_STATUS.ACTIVE,
                    availability: true,
                    notified: 0,
                    last_charged: new Date(),
                    ...(planType !== PLAN_TYPE.AUTO && {
                        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                    })
                },
                $inc: {
                    balance: amountPaid
                }
            },
            restrictions: { _id: 1, vendorId: 1 }
        });

        await this.db.update({
            modelName: COLLECTION.PRODUCTS,
            filters: { vendorId: updatedPlan.data.vendorId },
            updateData: { isActive: true },
            restrictions: this.restrictions,
        })

        return updatedPlan
    }

    // async updateRequestPayment({ requestId, savedPaymentId }) {
    //     const allowedUpdates = {
    //         conditions: { paymentTransactionId: { push: savedPaymentId } }
    //     };

    //     return await this.db.updateOne({
    //         modelName: COLLECTION.REQUEST_PAYMENTS,
    //         filters: { _id: requestId },
    //         updateData: allowedUpdates,
    //         restrictions: { _id: 1 },
    //     });
    // }

    // async updateUserCashoutAmount({ userInfo, amount }) {
    //     const newAmount = this.applySystemCashOutFee(amount, false) // reapply the deducted fee before updating the user info
    //     const isStore = userInfo.role === ROLE.ADMIN
    //     if (isStore && !userInfo.storeId) throw new Error(`Error associating the admin ${userInfo._id} to with store`)
    //     const modelName = isStore ? COLLECTION.AGENCE_STORES : COLLECTION.DELIVERY_AGENT

    //     const dataToUpdate = {
    //         $set: {
    //             'totalCashout': { $add: ['$totalCashout', newAmount] },
    //         }
    //     }

    //     return await this.db.updateOne({
    //         modelName,
    //         filters: { _id: isStore ? userInfo.storeId : userInfo._id },
    //         updateData: dataToUpdate,
    //         restrictions: { _id: 1 },
    //     });
    // }
}
