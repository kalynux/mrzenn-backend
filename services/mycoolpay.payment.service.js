import got from "got";
import Utility from "../utils/util.js";
import { PaymentService } from "./payment.service.js";
import { PAYMENT_CONFIG } from "../constants/db.constant.js";

export class MyCoolPayService {
    constructor() {
        this.utils = new Utility();
        this.paymentConfig = PAYMENT_CONFIG.MYCOOLPAY
        this.headers = {
            Accept: "application/json",
            "Content-Type": "application/json"
        }
        this.xheaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-PRIVATE-KEY': this.paymentConfig.PRIVATE_KEY,
        }
    };

    processMyCoolPayment(paymentInfo) {
        return new Promise(async (resolve, reject) => {
            const transRef = this.utils.generateRandomString({ type: 'alphaNumeric', length: 16 });

            const test_data = {
                transaction_amount: 15,
                transaction_currency: "XAF",
                transaction_reason: "NA",
                app_transaction_ref: transRef,
                customer_phone_number: "672745831",
                customer_name: "New User",
                customer_email: "kalynuxstywall@gmail.com",
                customer_lang: "en",
            };

            const data = {
                transaction_amount: 100 || paymentInfo.amount, // please check this when going on (payment issue)
                transaction_currency: paymentInfo?.currency || "XAF",
                transaction_reason: paymentInfo?.reason || "Buying Gas Bottle at HAPIGAS",
                app_transaction_ref: transRef,
                customer_phone_number: paymentInfo.phone,
                customer_name: paymentInfo.name,
                customer_email: paymentInfo?.email,
                customer_lang: paymentInfo?.language || "en",
            };
            const test_responseData = {
                "status": "success",
                "action": "PENDING",
                "transaction_ref": "13bec0bf-58c5-4484-884e-3bc996ee050b",
                "ussd": "*126#"
            }

            // resolve({ transData: test_data, responseData: test_responseData });
            // return

            try {
                // Initiate payment using got
                const responseData = await got.post(`${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/payin`, {
                    headers: this.headers,
                    json: data, // Use testData for now
                    throwHttpErrors: false
                }).json();

                console.log("Payment initiated:", responseData);

                resolve({ transData: data, responseData });
            } catch (error) {
                console.error("Payment initiation failed:", error.message);
                throw error;
            }
        });
    }


    async getMyCoolPaymentStatus(transaction_ref) {
        const testResponse = {
            "status": "success",
            "app_transaction_ref": "35c4387cc2d6880481eb4373",
            "operator_transaction_ref": "MP240529.1618.C67751",
            "transaction_ref": "b28a36b2-f9ef-4666-b634-3dd60b610bf5",
            "transaction_type": "PAYIN",
            "transaction_amount": 200,
            "transaction_fees": 0,
            "transaction_currency": "USD",
            "transaction_operator": "CM_OM",
            "transaction_status": "SUCCESS",
            "transaction_reason": "NA",
            "transaction_message": "Votre transaction a été effectuée avec succès !",
            "customer_phone_number": "696464397"
        }

        // return testResponse

        try {
            const response = await got.get(`${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/checkStatus/${transaction_ref}`, {
                throwHttpErrors: false
            }).json();

            if (response && response.transaction_ref) {
                return response;
            }
            return undefined;
        } catch (error) {
            console.error("Failed to fetch payment status:", error.message);
            throw error;
        }
    }

    processMyCoolPayCashOut({ userInfo, paymentInfo }) {
        return new Promise(async (resolve, reject) => {
            const transRef = this.utils.generateRandomString({ type: 'alphaNumeric', length: 16 });

            const url = `${this.paymentConfig.BASE_URL}/api/${this.paymentConfig.PUBLIC_KEY}/payout`;

            const payload = {
                transaction_amount: paymentInfo.amount,
                transaction_currency: paymentInfo?.currency || 'XAF',
                transaction_reason: paymentInfo?.reason || 'Customer refund',
                transaction_operator: 'CM_OM',
                app_transaction_ref: transRef,
                customer_phone_number: userInfo.paymentNumber || userInfo.primaryPhone,
                customer_name: userInfo?.firstName ? `${userInfo?.firstName} ${userInfo?.lastName}` : userInfo?.nickName ? userInfo?.nickName : userInfo?.username || userInfo.role,
                customer_email: userInfo?.email || 'noemail@email.com',
                customer_lang: userInfo?.language || "en",
            };
            const test_payload = {
                "transaction_amount": 15,
                "transaction_currency": "XAF",
                "transaction_reason": "Customer refund",
                "transaction_operator": "CM_OM",
                "app_transaction_ref": transRef,
                "customer_phone_number": "699009900",
                "customer_name": "Bob MARLEY",
                "customer_email": "bob@mail.com",
                "customer_lang": "en",
            };

            const test_responseData = {
                "status": "success",
                "message": "Successful transaction !",
                "transaction_ref": "17178321-c6d229f2-5c12-43a7-85d3-2c687425e2fs"
            }

            // resolve({ transData: test_payload, responseData: test_responseData });
            // return

            try {
                const responseData = await got.post(url, {
                    headers: this.xheaders,
                    json: payload,
                    // json: test_payload,
                    throwHttpErrors: false
                });

                console.log('Payout successful:', responseData);
                resolve({ transData: payload, responseData });
            } catch (error) {
                console.error('Payout failed:', error.response ? error.response.body : error.message);
                throw error
            }

        });
    }
}