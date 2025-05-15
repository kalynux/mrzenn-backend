import { COLLECTION, ORDER_STATUS, PAYMENT_CONFIG, PAYMENT_GATEWAY, PAYMENT_REQUEST_STATUS, PAYMENT_STATUS, PAYMENT_TYPE, ROLE } from "../constants/db.constant.js";
import successCode from "../constants/success.constant.js";
import bcrypt from 'bcrypt';
import DBManager from "../managers/db.manager.js";
import Utility from "../utils/util.js";
import { PaymentService } from "./payment.service.js";
import { Resp } from "./response.service.js";
import { Common } from "./common.service.js";

export class RequestService extends PaymentService {
    constructor(req, res, next) {
        super(req, res, next);
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility(req, res, next);
        this.db = new DBManager(req, res, next);
        this.resp = new Resp();
        this.orderService = new OrderService(req, res, next);
        this.restrictions = { __v: 0, published: 0 };
    }

    addRequest({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, storeId } = req.authInfo;
                const { requestType, orderId } = req.cleanRequestInfo;

                const isCashout = requestType === PAYMENT_TYPE.CASHOUT;
                const isRefund = requestType === PAYMENT_TYPE.REFUND;

                const canRequest = {
                    [ROLE.ADMIN]: isCashout || isRefund,
                    [ROLE.DELIVERY_AGENT]: isCashout,
                    [ROLE.ASSISTANT]: isRefund,
                }

                if (isRefund) {
                    if (!orderId) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'Order ID is required to make a refund request.')));
                    }

                    const { data: orderData, status: orderStatus } = await this.db.getOneWithARef({
                        modelName: COLLECTION.ORDERS,
                        filters: { _id: orderId },
                        restrictions: { paymentInfo: 1, status: 1, userId: 1, storeId: 1 },
                        referenceField: {
                            path: "userId",
                            select: "role"
                        },
                    });

                    // return console.log({ orderData, orderStatus })

                    if (orderStatus === 'error' || !orderData) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, orderData)));
                    }

                    if (orderData.paymentInfo.amountPaid <= 0) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `The amount paid: ${orderData.paymentInfo.amountPaid} XAF, is not a valid request amount.`)));
                    }

                    const allowedStatus = [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED];

                    if (!allowedStatus.includes(orderData.status)) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Orders with the ${(orderData.status).toLowerCase()} status can not be refunded, Please have status in ${(allowedStatus.join(', ')).toLowerCase()} before proceeding.`)));
                    }

                    req.cleanRequestInfo.requesterId = orderData.userId._id
                    req.cleanRequestInfo.requesterRole = orderData.userId.role
                    req.cleanRequestInfo.storeId = orderData.storeId
                    // req.cleanRequestInfo.amount = orderData.paymentInfo.amountPaid
                } else if (isCashout) {
                    console.log("IN CASHOUT")
                    // check if total cashin is greater than amount
                    const isStore = role === ROLE.ADMIN && storeId
                    const modelName = isStore ? COLLECTION.AGENCE_STORES : COLLECTION.DELIVERY_AGENT
                    const { data: userInfo, status: userStatus } = await this.db.getOne({
                        modelName,
                        filters: isStore ? { _id: storeId } : { _id: userId },
                        restrictions: { totalCashin: 1, totalCashOut: 1 }
                    })

                    console.log({ userInfo, userStatus })

                    if (userStatus === 'error' || !userInfo) {
                        return reject(!userInfo ? new Error("No user found") : new Error(userInfo));
                    }

                    if (req.cleanRequestInfo.amount > userInfo.totalCashin && (userInfo.totalCashin - userInfo.totalCashOut) > req.cleanRequestInfo.amount) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `The amount requester is not valid, max amount is ${userInfo.totalCashin - userInfo.totalCashOut}`)));
                    }
                } else {
                    req.cleanRequestInfo.amount = 0
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `Your request is not valid. Please contact our support line for more info.`)));
                }

                if (canRequest[role]) {
                    const dataToSave = {
                        ...req.cleanRequestInfo,
                        ...(isCashout ? { requesterId: userId } : {}),
                        ...(isCashout ? { requesterRole: role } : {}),
                        ...(isRefund ? { typeId: orderId } : {}),
                        ...(storeId ? { storeId } : {}),
                        ...(isRefund ? {
                            conditions: {
                                additionalInfo: {
                                    push: JSON.stringify({
                                        userId,
                                        role,
                                    })
                                }
                            }
                        } : {})
                    }

                    const { data, status } = await this.db.save({
                        modelName: COLLECTION.REQUEST_PAYMENTS,
                        data: dataToSave
                    })

                    if (status === 'error' || !data) {
                        return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                    }

                    return resolve(this.resp.setCustomRes({
                        response: this.resp.getRes(data),
                        message: 'Request added suucessfully',
                        field: 'info',
                    }));
                } else {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, 'You are not authorize to place a request')));
                }
            } catch (error) {
                error.message = `Error in addRequest: ${error.message}`;
                reject(error);
            }
        })
    }

    getPaymentRequests({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role, storeId } = req.authInfo;
                const { requestType, storeId: storeUId, requesterId, status, userId: userUId } = req.body.params;


                let filter = {}
                if (role === ROLE.USER) {
                    return resolve(this.resp.getRes("Invalid Request"))
                } else if (role === ROLE.DELIVERY_AGENT || role === ROLE.ADMIN) {
                    filter = {
                        requesterId: userId,
                        requestType: PAYMENT_TYPE.CASHOUT,
                        ...(status ? { status } : {}),
                    }
                } else if (role === ROLE.ASSISTANT) {
                    filter = {
                        storeId,
                        requestType: PAYMENT_TYPE.REFUND,
                        ...(requesterId ? { requesterId: userUId } : {}),
                        ...(status ? { status } : {}),
                    }
                } else if (role === ROLE.SUPER_ADMIN || ROLE.SUPER_ASSISTANT) {
                    filter = {
                        ...(requestType ? { requestType } : {}),
                        ...(storeUId ? { storeId: storeUId } : {}),
                        ...(requesterId ? { requesterId } : {}),
                        ...(status ? { status } : {}),
                    }
                }

                const { data: requestData, status: fetchStatus } = await this.db.getMany({
                    modelName: COLLECTION.REQUEST_PAYMENTS,
                    filter,
                    restrictions: this.restrictions
                })

                if (fetchStatus === 'error') {
                    return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, requestData)));
                }

                return resolve(this.resp.getRes(requestData));
            } catch (error) {
                error.message = `Error in getPaymentRequests: ${error.message}`;
                reject(error);
            }
        })
    }

    changeRequestStatus({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;
                const { requestId, newStatus, password } = req.cleanChangeRequestStatusInfo;

                // Fetch the payment request with requester information
                const { data: request, status: fetchStatus } = await this.db.getOneWithARef({
                    modelName: COLLECTION.REQUEST_PAYMENTS,
                    filters: { _id: requestId },
                    referenceField: 'requester',
                    restrictions: this.restrictions,
                });

                // // prevent duplicating the request with the same status
                // if (request.status.toUpperCase() === newStatus.toUpperCase() || request.status.toUpperCase() === PAYMENT_REQUEST_STATUS.REJECTED) {
                //     return resolve(this.resp.getRes(
                //         this.resp.getError(undefined, undefined, `Request status is already set to ${request.status.toUpperCase()} status`)
                //     ));
                // }

                if (fetchStatus === 'error' || !request) {
                    return reject(new Error(!request ? 'Payment request not found' : 'Error fetching payment request'));
                }

                // Verify admin password
                const { data: admin, status: adminStatus } = await this.db.getOne({
                    modelName: COLLECTION.ADMINS,
                    filters: { _id: userId },
                    restrictions: { password: 1 },
                });

                if (adminStatus === 'error' || !admin) {
                    return reject(new Error("Unable to processing your Information. Please try again"))
                }

                const isPasswordValid = await bcrypt.compare(password, admin.password);
                if (!isPasswordValid) {
                    return resolve(this.resp.getRes(
                        this.resp.getError(undefined, undefined, 'Incorrect password')
                    ));
                }

                // Prepare update data with approver information
                const updateData = {
                    status: newStatus,
                    approverId: userId,
                    approverRole: role
                };

                // Update the request status
                const { data: updatedRequest, status: updateStatus } = await this.db.updateOne({
                    modelName: COLLECTION.REQUEST_PAYMENTS,
                    filters: { _id: requestId },
                    updateData,
                    restrictions: this.restrictions,
                });

                if (updateStatus === 'error' || !updatedRequest) {
                    return reject(new Error("Failed to update request status"));
                }

                // Handle payout for approved requests
                let payoutResult = null;
                if (newStatus === PAYMENT_REQUEST_STATUS.APPROVED) {
                    payoutResult = await this.processApprovedPayout(updatedRequest, userId);
                    console.log({ payoutResult })
                    if (payoutResult.status === 'error') {
                        return resolve(payoutResult.data);
                    }
                }

                // Return success response
                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes(updatedRequest),
                    message: `Request ${newStatus.toLowerCase()} successfully${newStatus === PAYMENT_REQUEST_STATUS.APPROVED ? ' and payout initiated' : ''}`,
                    field: 'info',
                    payout: payoutResult?.data
                }));
            } catch (error) {
                error.message = `Error in changeRequestStatus: ${error.message}`;
                reject(error);
            }
        });
    }

    async processApprovedPayout(request, payerId) {
        try {
            // Get requester information based on request type
            let userInfo;
            const isStore = request.storeId && request.requesterRole === ROLE.ADMIN;

            if (isStore) {
                // For store requests
                const { data: storeInfo, status: storeStatus } = await this.db.getOneWithARef({
                    modelName: COLLECTION.AGENCE_STORES,
                    filters: { _id: request.storeId },
                    referenceField: 'owner',
                    restrictions: {
                        _id: 1,
                        paymentNumber: 1,
                        owner: 1
                    },
                });

                if (storeStatus === 'error' || !storeInfo || !storeInfo.owner) {
                    return this.resp.getRes(
                        this.resp.getError(undefined, undefined, !storeInfo ? 'Store not found' : 'Store owner not found')
                    );
                }

                userInfo = storeInfo.owner;
            } else {
                // For direct requester (like delivery agent)
                const common = new Common();
                const requesterModel = common.getCollectionForRole[request.requesterRole];

                if (!requesterModel) {
                    return this.resp.getRes(
                        this.resp.getError(undefined, undefined, `Invalid requester role: ${request.requesterRole}`)
                    );
                }

                const { data: requesterInfo, status: requesterStatus } = await this.db.getOne({
                    modelName: requesterModel,
                    filters: { _id: request.requesterId },
                    restrictions: {
                        _id: 1,
                        paymentNumber: 1,
                        primaryPhone: 1,
                        firstName: 1,
                        lastName: 1,
                        username: 1,
                        nickName: 1,
                        email: 1,
                        role: 1,
                        language: 1,
                        notchRecipientId: 1
                    },
                });

                if (requesterStatus === 'error' || !requesterInfo) {
                    return this.resp.getRes(
                        this.resp.getError(undefined, undefined, 'Requester not found')
                    );
                }

                userInfo = requesterInfo;
            }

            // Setup payment request information
            const paymentRequestInfo = {
                userInfo: {
                    ...userInfo,
                    payerId
                },
                paymentInfo: {
                    amount: request.amount,
                    currency: request.currency || 'XAF',
                    reason: request.requestType
                },
                requestInfo: request,
            };

            console.log({ paymentRequestInfo })

            // Initialize the payout
            const payout = await super.initMobileCashOut(paymentRequestInfo);

            console.log({ payout })

            // On successful payout, update the request with transaction ID if available
            if (payout.message === 'SUCCESS' && payout.data?.transactionId) {
                await this.db.updateOne({
                    modelName: COLLECTION.REQUEST_PAYMENTS,
                    filters: { _id: request._id },
                    updateData: {
                        $push: { paymentTransactionId: payout.data.transactionId },
                        status: PAYMENT_REQUEST_STATUS.APPROVED
                    }
                });
            } else {
                await this.db.updateOne({
                    modelName: COLLECTION.REQUEST_PAYMENTS,
                    filters: { _id: request._id },
                    updateData: { status: PAYMENT_REQUEST_STATUS.FAILED }
                });
            }

            return payout.message === 'SUCCESS'
                ? { status: 'success', data: payout }
                : { status: 'error', data: payout };
        } catch (error) {
            error.message = `Error processing payout: ${error.message}`
            throw error;
        }
    }
}



// userInfo: _id, paymentNumber, primaryPhone, firstName, lastName, username, nickName, email, role, language, notchRecipientId
// paymentInfo: amount, currency, reason

// cleanRequestInfo: "amount", "reason", "requestType", "requesterId", "requesterRole"
