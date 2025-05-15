import dotenv from 'dotenv';
import { PaymentService } from "../services/payment.service.js";
dotenv.config()

export async function initMobilePaymentEnd(req, res, next) {
    const payment = new PaymentService(req, res, next);
    payment.initMobilePayment({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function checkPaymentStatusEnd(req, res, next) {
    const payment = new PaymentService(req, res, next);
    payment.checkPaymentStatus({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function initCashPaymentEnd(req, res, next) {
    const payment = new PaymentService(req, res, next);
    payment.initCashPayment({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}