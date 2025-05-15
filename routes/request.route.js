import express from 'express'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { addRequestEnd, changeRequestStatusEnd, getPaymentRequestsEnd } from "../controllers/request.controller.js"
import { checkPermissions } from "../middlewares/permission.midware.js"
import { checkChangeRequestStatusInfo, checkRequestInfo } from "../middlewares/checker.midware.js"

const router = express.Router()

router.post("/requests", authStrictToken, checkPermissions, getPaymentRequestsEnd)
router.post("/request/add", authStrictToken, checkPermissions, checkRequestInfo, addRequestEnd)
router.post("/request/status", authStrictToken, checkPermissions, checkChangeRequestStatusInfo, changeRequestStatusEnd)

export { router as requestRoute }