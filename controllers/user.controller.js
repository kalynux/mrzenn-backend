import { AdsService } from "../services/ads.service.js";
import { UserService } from '../services/user.service.js';

export async function getMyProfileEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.getMyProfile({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getUserProfileEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.getUserProfile({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function updateMyProfileEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.updateMyProfile({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function resetPasswordEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.resetPassword({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getAgentsEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.getAgents({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getAgentByCodeEnd(req, res, next) {
    const user = new UserService(req, res);
    return user.getAgentByCode({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function upsertUserEnd(req, res, next) {
    console.log('Has REACH HERE')
    const user = new UserService(req, res);
    return user.upsertUser({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

// export async function getStoreInfoEnd(req, res, next) {
//     const user = new UserService(req, res);
//     return user.getStoreInfo({ req, res }).then((response) => {
//         res.send(response);
//     }).catch((err) => {
//         next(err);
//     });
// }

// export async function getStoreProfileEnd(req, res, next) {
//     const user = new UserService(req, res);
//     return user.getStoreProfile({ req, res }).then((response) => {
//         res.send(response);
//     }).catch((err) => {
//         next(err);
//     });
// }

// export async function updateStoreProfileEnd(req, res, next) {
//     const user = new UserService(req, res);
//     return user.updateStoreProfile({ req, res }).then((response) => {
//         res.send(response);
//     }).catch((err) => {
//         next(err);
//     });
// }

// export async function getStoreAssistantsEnd(req, res, next) {
//     const user = new UserService(req, res);
//     return user.getStoreAssistants({ req, res }).then((response) => {
//         res.send(response);
//     }).catch((err) => {
//         next(err);
//     });
// }

// export async function getStoreAgentsEnd(req, res, next) {
//     const user = new UserService(req, res);
//     return user.getStoreAgents({ req, res }).then((response) => {
//         res.send(response);
//     }).catch((err) => {
//         next(err);
//     });
// }

// export async function requestAddAgentToStoreEnd(req, res, next) {
//     const user = new UserService(req, res);
//     return user.requestAddAgentToStore({ req, res }).then((response) => {
//         res.send(response);
//     }).catch((err) => {
//         next(err);
//     });
// }

// export async function changeAgentStatusInStoreEnd(req, res, next) {
//     const user = new UserService(req, res);
//     return user.changeAgentStatusInStore({ req, res }).then((response) => {
//         res.send(response);
//     }).catch((err) => {
//         next(err);
//     });
// }

