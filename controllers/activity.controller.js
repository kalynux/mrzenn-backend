import { ActivityService } from "../services/activity.service.js";
import { AdsService } from "../services/ads.service.js";

export async function getMyUsersMessagesEnd(req, res, next) {
    const activity = new ActivityService(req, res);
    return activity.getMyUsersMessages({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getAllUsersMessagesEnd(req, res, next) {
    const activity = new ActivityService(req, res);
    return activity.getAllUsersMessages({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function incrementPersonalRequestEnd(req, res, next) {
    const ads = new AdsService(req, res);
    return ads.incrementPersonalRequest().then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}


