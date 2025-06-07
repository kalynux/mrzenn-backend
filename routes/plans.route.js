import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { checkChangePlanInfo, checkUserPlanIdInfo } from '../middlewares/checker.midware.js'
import { checkPermissions } from "../middlewares/permission.midware.js"
import { changePlanStatusEnd, getMyPlansEnd, getPlansEnd, getPlanTransactionsEnd } from "../controllers/plan.controller.js"

const router = express.Router()

router.post("/my/plans/status", authStrictToken, checkPermissions, checkChangePlanInfo, changePlanStatusEnd)

// GETTERS
router.post("/my/plans/transactions", authStrictToken, checkPermissions, checkUserPlanIdInfo, getPlanTransactionsEnd)
router.post("/my/plans", authStrictToken, checkPermissions, getMyPlansEnd)
router.get("/plans", getPlansEnd)

export { router as plansRoute }