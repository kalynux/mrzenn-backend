import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken } from '../middlewares/auth.midware.js'
import { checkPermissions } from "../middlewares/permission.midware.js"
import { getAllUsersMessagesEnd, getMyUsersMessagesEnd } from "../controllers/activity.controller.js"

const router = express.Router()

// GETTERS
router.post("/whatsapp/messages", authStrictToken, checkPermissions, getMyUsersMessagesEnd)
router.post("/all/whatsapp/messages", authStrictToken, checkPermissions, getAllUsersMessagesEnd)

export { router as activityRoute }