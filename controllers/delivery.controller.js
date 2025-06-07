import { DeliveryService } from "../services/delivery.service.js";

export async function addDeliveryInfoEnd(req, res, next) {
    const delivery = new DeliveryService(req, res);
    return delivery.addDeliveryInfo({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}



