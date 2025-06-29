import { PlanService } from "../services/plan.service.js";

export async function getPlansEnd(req, res, next) {
    const plan = new PlanService(req, res);
    return plan.getPlans({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getMyPlansEnd(req, res, next) {
    const plan = new PlanService(req, res);
    return plan.getMyPlans({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function startFreeTrialEnd(req, res, next) {
    const plan = new PlanService(req, res);
    return plan.startFreeTrial({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function changePlanStatusEnd(req, res, next) {
    const plan = new PlanService(req, res);
    return plan.changePlanStatus({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getPlanTransactionsEnd(req, res, next) {
    const plan = new PlanService(req, res);
    return plan.getPlanTransactions({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

