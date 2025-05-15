import { COLLECTION, FEETYPE } from '../constants/db.constant.js';
import successCode from '../constants/success.constant.js';
import DBManager from '../managers/db.manager.js';
import PermisionManager from '../managers/perm.manager.js';
import { Analysis } from '../services/analysis.service.js';
import { ResiService } from '../services/residence.service.js';
import { Resp } from '../services/response.service.js';
import Utility from '../utils/util.js';
import { getUserCredits } from './user.controller.js';

const perm = new PermisionManager();
const dbManager = new DBManager();
const utils = new Utility();
const resp = new Resp();
const analysis = new Analysis();
const restrictions = { __v: 0 };

export async function getUserRecommendedResidencesEnd(req, res, next) {
    const { userId } = req.authInfo;
    const savedSearches = await dbManager.getOne({
        modelName: COLLECTION.ANALYSIS,
        filters: { user: userId },
        restrictions,
    });

    if (savedSearches.status === 'error')
        return res.send(
            resp.getRes(
                resp.setCustomRes({ response: savedSearches.data, message: resp.getError() })
            )
        );
    if (!!!savedSearches.data)
        return res.send(resp.getRes(resp.getError('request', 'noDataFound')));

    const { filters, searches } = savedSearches.data;
    const startWithSearch = (searches || []).length >= (filters || []).length;

    const { preferredFilter, preferredSearch } = analysis.processAnalysis({ searches, filters });

    const firstFilterResidences = await dbManager.getManyBy2Ref({
        modelName: COLLECTION.RESIDENCES,
        restrictions,
        filters: !!startWithSearch ? { conditions: { lookFor: preferredSearch } } : preferredFilter,
        referenceField: {
            path: 'agentId',
            select: '_id name phone whatsapp facebook logo',
        },
        referenceField2: {
            path: 'hotelId',
            select: '_id hotelName phone whatsapp facebook logo',
        },
    });

    if (firstFilterResidences.status === 'error')
        return res.send(
            resp.getRes(
                resp.setCustomRes({
                    response: firstFilterResidences.data,
                    message: resp.getError(),
                })
            )
        );

    // check if the first filtering is less than 20 to proceed with the next filtering
    if (firstFilterResidences.data && firstFilterResidences.data.length >= 20) {
        return res.send(resp.getRes(firstFilterResidences));
    }

    const secondFilterResidences = await dbManager.getManyBy2Ref({
        modelName: COLLECTION.RESIDENCES,
        restrictions,
        filters: !startWithSearch ? { conditions: { lookFor: preferredSearch } } : preferredFilter,
        referenceField: {
            path: 'agentId',
            select: '_id name phone whatsapp facebook logo',
        },
        referenceField2: {
            path: 'hotelId',
            select: '_id hotelName phone whatsapp facebook logo',
        },
    });

    if (secondFilterResidences.status === 'error')
        return res.send(
            resp.getRes(
                resp.setCustomRes({
                    response: secondFilterResidences.data,
                    message: resp.getError(),
                })
            )
        );

    firstFilterResidences.data = [...firstFilterResidences.data, ...secondFilterResidences.data];

    if (!!!firstFilterResidences.data)
        return res.send(resp.getRes(resp.getError('request', 'noDataFound')));

    res.send(resp.getRes(firstFilterResidences));
}

// export async function likeResidenceEnd(req, res, next) {
//     const residenceId = req.params.residenceId || req.body.params.residenceId || req.query.residenceId
//     const { userId } = req.authInfo
//     const likedResidence = await dbManager.updateOne({ modelName: COLLECTION.LIKED_RESIDENCES, filters: { user: userId }, updateData: { conditions: { residences: { pushUnique: residenceId } } }, option: { upsert: true }, restrictions })

//     if (likedResidence.status === "error" || !!!likedResidence.data) return res.send(resp.getRes(resp.setCustomRes({response: likedResidence.data, message: resp.getError()})))

//     res.send(resp.getRes(likedResidence))
// }

// export async function disLikeResidenceEnd(req, res, next) {
//     const residenceId = req.params.residenceId || req.body.params.residenceId || req.query.residenceId
//     const { userId } = req.authInfo
//     const likedResidence = await dbManager.updateOne({ modelName: COLLECTION.LIKED_RESIDENCES, filters: { user: userId }, updateData: { conditions: { residences: { remove: residenceId } } }, option: { upsert: true }, restrictions })

//     if (likedResidence.status === "error" || !!!likedResidence.data) return res.send(resp.getRes(resp.setCustomRes({response: likedResidence.data, message: resp.getError()})))

//     res.send(resp.getRes(likedResidence))
// }

export async function likeResidenceEnd(req, res, next) {
    const resi = new ResiService();
    resi.likeResidence({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function disLikeResidenceEnd(req, res, next) {
    const resi = new ResiService();
    resi.disLikeResidence({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getLikedResiIdsEnd(req, res, next) {
    const resi = new ResiService();
    resi.getLikedResiIds({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function getLikedResidenceEnd(req, res, next) {
    const resi = new ResiService();
    resi.getLikedResidence({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function countLikedResidenceEnd(req, res, next) {
    const resi = new ResiService();
    resi.countLikedResidence({ req, res }).then((response) => {
        res.send(response);
    }).catch((err) => {
        next(err);
    });
}

export async function searchResidencesEnd(req, res, next) {
    const text = req.searchText;

    // if user is auth, then save the search before searching
    if (req.authInfo.userId) {
        await savedSearchFilter({ userId: req.authInfo.userId, data: text });
    }

    const searchedResidences = await dbManager.getMany({
        modelName: COLLECTION.RESIDENCES,
        filters: { conditions: { lookFor: text } },
        restrictions,
    });

    if (searchedResidences.status === 'error' || !!!searchedResidences.data)
        return res.send(
            resp.getRes(
                resp.setCustomRes({ response: searchedResidences.data, message: resp.getError() })
            )
        );

    res.send(resp.getRes(searchedResidences));
}

export async function filterResidencesEnd(req, res, next) {
    const filters = req.body.params;

    // check if filters has array and prepare it for conditional filtering
    for (const filter in filters) {
        if (Array.isArray(filters[filter])) {
            filters.conditions = { ...filters.conditions, [filter]: { in: filters[filter] } };
        }
    }

    // if user is auth, then save the search before searching
    if (req.authInfo.userId) {
        await savedSearchFilter({ userId: req.authInfo.userId, data: filters, field: 'filters' });
    }

    const filteredResidences = await dbManager.getMany({
        modelName: COLLECTION.RESIDENCES,
        filters,
        restrictions,
    });

    if (filteredResidences.status === 'error' || !!!filteredResidences.data)
        return res.send(
            resp.getRes(resp.setCustomRes({ response: residence.data, message: resp.getError() }))
        );

    res.send(resp.getRes(filteredResidences));
}

export async function savedSearchFilter({ userId, data, field = 'searches' }) {
    if (!userId || !data) return null;

    const updateData = {
        conditions: {
            [`${field}`]: {
                pushUnique: JSON.stringify({ item: data, date: new Date().toUTCString() }),
            },
        },
    };
    return await dbManager.updateOne({
        modelName: COLLECTION.ANALYSIS,
        filters: { user: userId },
        updateData,
        option: { upsert: true },
        restrictions,
    });
}
