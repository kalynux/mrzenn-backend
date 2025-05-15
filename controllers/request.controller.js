import dotenv from 'dotenv';
import { RequestService } from "../services/request.service.js";
dotenv.config()

export async function getPaymentRequestsEnd(req, res, next) {
    const request = new RequestService(req, res, next);
    request.getPaymentRequests({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function addRequestEnd(req, res, next) {
    const request = new RequestService(req, res, next);
    request.addRequest({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function changeRequestStatusEnd(req, res, next) {
    const request = new RequestService(req, res, next);
    request.changeRequestStatus({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}