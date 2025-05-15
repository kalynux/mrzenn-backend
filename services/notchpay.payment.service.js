import got from "got";
import Utility from "../utils/util.js";
import { PAYMENT_CONFIG } from "../constants/db.constant.js";
import { UserService } from "./user.service.js";
import DBManager from "../managers/db.manager.js";
import { Common } from "./common.service.js";

export class NotchPayService {
    constructor() {
        this.utils = new Utility();
        this.common = new Common();
        this.paymentConfig = PAYMENT_CONFIG.NOTCHPAY
        this.headers = {
            Accept: "application/json",
            "Content-Type": "application/json",
            "Authorization": this.paymentConfig.PUBLIC_KEY,
        }
        this.xheaders = {
            Accept: "application/json",
            "Content-Type": "application/json",
            "Authorization": this.paymentConfig.PUBLIC_KEY,
            "X-Grant": this.paymentConfig.PRIVATE_KEY,
        }
    };


    processNotchPayment(paymentInfo) {
        return new Promise(async (resolve, reject) => {
            const transRef = this.utils.generateRandomString({ type: 'alphaNumeric', length: 16 });

            const test_data = {
                amount: 50,
                currency: "XAF",
                description: "N/A",
                reference: transRef,
                customer: {
                    phone: "672745831",
                    name: "New User",
                    email: "kalynuxstywall@gmail.com",
                }
            };

            const data = {
                amount: 100 || paymentInfo.amount, // please check this when going on (payment issue)
                currency: paymentInfo?.currency || "XAF",
                description: paymentInfo?.reason || "Buying Gas Bottle at HAPIGAS",
                reference: transRef,
                customer: {
                    phone: paymentInfo.phone,
                    name: paymentInfo.name,
                    email: paymentInfo?.email,
                }
            };

            console.log({ data })

            const test_responseData = {
                "status": "Accepted",
                "message": "Payment initialized",
                "code": 201,
                "transaction": {
                    "amount": 1000,
                    "amount_total": 1000,
                    "sandbox": false,
                    "fee": 0,
                    "converted_amount": 1000,
                    "customer": "cus.40jRRfanz7tKgZrl",
                    "description": "My first payment",
                    "reference": "trx.1OFePHllHoeNSL1qfsWUV1l1",
                    "status": "pending",
                    "currency": "XAF",
                    "geo": "129.0.189.24",
                    "created_at": "2024-04-25T21:39:21.000000Z",
                    "updated_at": "2024-04-25T21:39:21.000000Z"
                }
            }

            const test_chargeResponse = {
                "message": "Confirm your transaction by dialing #150#",
                "code": 202,
                "status": "Accepted",
                "action": "confirm"
            }

            // resolve({ transData: test_responseData, responseData: test_chargeResponse });
            // return

            try {
                // Initiate payment using
                console.log("STARTED REQUEST")
                const responseData = await got.post(`${this.paymentConfig.BASE_URL}/payments`, {
                    headers: this.headers,
                    // json: test_data, // Use testData for now
                    json: data,
                    throwHttpErrors: false
                }).json();

                console.log("ENDED REQUEST")

                console.log({ responseData })

                const transaction_ref = responseData.transaction.reference || undefined;

                // charge the payment
                if (responseData.code == 201 && transaction_ref) {
                    console.log("CODE IS OK")
                    const chargeData = {
                        channel: "cm.mobile",
                        // phone: "656019261"  // Use test phone for now
                        phone: data.customer.phone
                    }
                    const chargeResponse = await got.post(`${this.paymentConfig.BASE_URL}/payments/${transaction_ref}`, {
                        headers: this.headers,
                        json: chargeData,
                        throwHttpErrors: false
                    }).json();

                    console.log({ chargeResponse })

                    if (chargeResponse.code == 202) {
                        console.log("Payment initiated:", responseData.message);
                        return resolve({ transData: responseData, responseData: chargeResponse });
                    } else {
                        console.error("Payment failed:", chargeResponse.message);
                        reject(chargeResponse);
                    }
                } else {
                    reject(responseData);
                }
            } catch (error) {
                error.message = `Error in processNotchPayment: ${error.message}`
                reject(error);
            }
        });
    }


    async getNotchPaymentStatus(transaction_ref) {
        const testResponse = {
            "code": 200,
            "status": "OK",
            "message": "Payment retrieved",
            "transaction": {
                "amount": 1000,
                "amount_total": 990,
                "sandbox": true,
                "fee": 0,
                "converted_amount": 1000,
                "payment_method": "pm.test_N6z99pEtBRec8MZd",
                "customer": "cus.test_vT2MG9aNeG8sZopE",
                "description": "My first payment",
                "reference": "trx.1OFePHllHoeNSL1qfsWUV1l1",
                "status": "complete",
                "source": "customer",
                "currency": "XAF",
                "geo": "145.224.74.50",
                "created_at": "2025-02-22T17:29:30.000000Z"
            }
        }

        // return testResponse

        try {
            const response = await got.get(`${this.paymentConfig.BASE_URL}/payments/${transaction_ref}`, {
                headers: this.headers,
                throwHttpErrors: false
            }).json();

            if (response && response.code == 200) {
                return response;
            }
            return undefined;
        } catch (error) {
            console.error("Failed to fetch payment status:", error.message);
            throw error;
        }
    }

    processNotchPayCashOut({ userInfo, paymentInfo }) {
        return new Promise(async (resolve, reject) => {
            const transRef = this.utils.generateRandomString({ type: 'alphaNumeric', length: 16 });

            const recipient = {
                channel: "cm.mobile",
                number: userInfo.paymentNumber || userInfo.primaryPhone,
                phone: userInfo.paymentNumber || userInfo.primaryPhone,
                email: userInfo?.email || 'noemail@email.com',
                name: userInfo?.firstName ? `${userInfo?.firstName} ${userInfo?.lastName}` : userInfo?.nickName ? userInfo?.nickName : userInfo?.username || userInfo.role,
                reference: transRef
            };

            const test_recipient = {
                channel: "cm.mobile",
                number: "699009900",
                phone: "699009900",
                email: "bob@mail.com",
                name: "Walter Cast",
                reference: transRef,
            };

            // const test_responseData = {
            //     "status": "success",
            //     "message": "Successful transaction !",
            //     "transaction_ref": "17178321-c6d229f2-5c12-43a7-85d3-2c687425e2fe"
            // }

            // resolve({ transData: test_payload, responseData: test_responseData });
            // return

            try {
                // create recipient if no recipient Id exist
                let recipientId = userInfo?.notchRecipientId || undefined
                if (!recipientId) {
                    const recipientData = await got.post(`${this.paymentConfig.BASE_URL}/recipients`, {
                        headers: this.xheaders,
                        json: recipient,
                        throwHttpErrors: false
                    }).json();

                    if (recipientData.code == 201 && recipientData.recipient.id) {
                        // update the user with his notch recipient
                        const db = new DBManager();
                        const modelName = this.common.getCollectionForRole[userInfo.role];
                        const { data: userData, status: userStatus } = db.updateOne({
                            modelName,
                            filters: { _id: userInfo._id },
                            updateData: { notchRecipientId: recipientData.recipient.id },
                            restrictions: { _id: 1, notchRecipientId: 1 },
                        })

                        if (userStatus === 'error' || !userData) {
                            reject(new Error(userData))
                        }

                        recipientId = userData.notchRecipientId;
                    } else if (recipientData.code == 422) {
                        resolve({ responseData: recipientData, error: true })
                    }
                }

                // inititate payout using recipientId
                const payoutUrl = `${this.paymentConfig.BASE_URL}/transfers`;
                const payoutData = {
                    recipient: recipientId,
                    amount: paymentInfo.amount,
                    currency: paymentInfo?.currency || "XAF",
                    description: paymentInfo?.reason || "N/A",
                };

                const payoutResponse = await got.post(payoutUrl, {
                    headers: this.xheaders,
                    json: payoutData,
                    throwHttpErrors: false
                }).json();

                if (payoutResponse.code == 201) {
                    return resolve({ transData: payoutData, responseData: payoutResponse })
                } else if (payoutResponse.code == 422) {
                    return resolve({ transData: payoutData, responseData: payoutResponse, error: true })
                }


                reject(new Error(payoutResponse))
            } catch (error) {
                error.message = `Payout Failed: ${error.response ? error.response.body : error.message}`;
                reject(error)
            }

        });
    }


    async getNotchCheckoutStatus(transaction_ref) {
        const testResponse = {
            "code": 200,
            "status": "OK",
            "message": "Transfer retrieved",
            "transfer": {
                "amount": 230,
                "amount_total": 233,
                "sandbox": true,
                "fee": 3,
                "converted_amount": 230,
                "beneficiary": "rcp.test_vatSbmUcuWs8ismK",
                "description": "At et veniam ut laboriosam aut sint id voluptas.",
                "reference": "po.0nnotrNMZf5d3TH3f37JcdlgO4MJxjpO",
                "trxref": null,
                "statement": null,
                "status": "complete",
                "currency": "XAF",
                "geo": "217.142.18.36",
                "created_at": "2025-02-23T13:20:53.000000Z"
            }
        }
        try {
            const response = await got.get(`${this.paymentConfig.BASE_URL}/transfers/${transaction_ref}`, {
                headers: this.xheaders,
                throwHttpErrors: false
            }).json();

            if (response && response.code === 200) {
                return response;
            }
            return undefined;
        } catch (error) {
            console.error("Failed to fetch payment status:", error.message);
            throw error;
        }
    }
}