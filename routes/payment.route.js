import express from 'express'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { checkPaymentStatusEnd, initCashPaymentEnd, initMobilePaymentEnd } from "../controllers/payment.controller.js"
import { checkPermissions } from "../middlewares/permission.midware.js"
import { checkInitCashPaymentInfo, checkInitPaymentInfo, checkPaymentStatusInfo } from "../middlewares/checker.midware.js"

const router = express.Router()

router.post("/payment/mobile", authStrictToken, checkPermissions, checkInitPaymentInfo, initMobilePaymentEnd)
router.post("/payment/checkstatus", authStrictToken, checkPermissions, checkPaymentStatusInfo, checkPaymentStatusEnd)
router.post("/payment/cash", authStrictToken, checkPermissions, checkInitCashPaymentInfo, initCashPaymentEnd)

export { router as paymentRoute }