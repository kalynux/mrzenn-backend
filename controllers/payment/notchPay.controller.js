import axios from "axios";
import dotenv from 'dotenv'
import Utility from "../../utils/util.js";
dotenv.config()

const utils = new Utility()

export async function initNotchPayment(req, res, next) {

    const url = "https://api.notchpay.co/payments/initialize";
    const data = {
        email: 'ulrichdilane770@email.com',
        currency: 'XAF',
        amount: '100',
        phone: '672745831',
        reference: utils.getRandomString(),
        description: 'Payment description',
        environment: "production"
    };
    const headers = {
        'Authorization': process.env.NPAY_PUBLIC_KEY,
        'Accept': 'application/json'
    };

    axios.post(url, data, { headers: headers })
        .then(response => {
            console.log("URLCIH: INIT")
            console.log(response.data)
            verifyNotchPayment(response.data.transaction.reference)
            // console.log(response.data);
        })
        .catch(error => {
            console.error(error);
        });


}

export async function verifyNotchPayment(ref) {
    axios.get(`https://api.notchpay.co/payments/${ref}`, {
        headers: {
            'Authorization': process.env.NPAY_PUBLIC_KEY
        }
    })
        .then(response => {
            console.log("URLCIH: VERIFIED")
            console.log(response.data)
            completeNotchPayment(response.data.transaction.reference)
        })
        .catch(error => {
            console.error(error);
        });
}

export async function completeNotchPayment(ref) {
    const url = `https://api.notchpay.co/payments/${ref}`;
    const data = {
        channel: 'cm.mobile',
        data: {
            // phone: '+237656019261',
            phone: '+237674481721'
        }
    };
    const headers = {
        'Authorization': process.env.NPAY_PUBLIC_KEY,
        'Accept': 'application/json'
    };

    axios.put(url, data, { headers: headers })
        .then(response => {
            console.log("URLCIH: COMPLETED")
            console.log(response.data);
        })
        .catch(error => {
            console.error(error);
        });
}



// initNotchPayment()
// completePayment()