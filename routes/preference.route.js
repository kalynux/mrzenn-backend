import express from 'express';
import { authStrictToken, authToken } from '../middlewares/auth.midware.js';
import { checkSearchInfo, checkResidenceInfo } from '../middlewares/checker.midware.js';
import {
    countLikedResidenceEnd,
    disLikeResidenceEnd,
    filterResidencesEnd,
    getLikedResidenceEnd,
    getLikedResiIdsEnd,
    getUserRecommendedResidencesEnd,
    likeResidenceEnd,
    searchResidencesEnd,
} from '../controllers/preferences.controller.js';

const router = express.Router();

router.post('/set/like/residence', authStrictToken, likeResidenceEnd);
router.post('/set/dislike/residence', authStrictToken, disLikeResidenceEnd);
// router.post("/set/filters", authStrictToken)
// router.post("/set/searches", authStrictToken)

// getters
router.post('/liked/resi-ids', authStrictToken, getLikedResiIdsEnd);
router.post('/liked/residences', authStrictToken, getLikedResidenceEnd);
router.post('/liked/count/residences', authStrictToken, countLikedResidenceEnd);
router.post('/search/residences/:text?', authToken, checkSearchInfo, searchResidencesEnd);
router.post('/filter/residences', authToken, checkResidenceInfo, filterResidencesEnd);
router.post('/recommended/residences', authStrictToken, getUserRecommendedResidencesEnd);

export { router as preferenceRoute };
