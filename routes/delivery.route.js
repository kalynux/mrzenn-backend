import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { checkAddProductInfo, checkDeliveryInfo, checkProductIdInfo, checkUpdateProductInfo } from '../middlewares/checker.midware.js'
import { checkPermissions } from "../middlewares/permission.midware.js"
import { addDeliveryInfoEnd } from "../controllers/delivery.controller.js"

const router = express.Router()

router.post("/delivery/new", checkDeliveryInfo, addDeliveryInfoEnd)

// GETTERS
// router.post("/my/orders", authStrictToken, checkPermissions, getAllUsersMessagesEnd)

export { router as deliveryRoute }