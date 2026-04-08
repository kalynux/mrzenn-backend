import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import n8nIntegrationAuth, { authStrictToken } from '../middlewares/auth.midware.js'
import { checkPermissions } from "../middlewares/permission.midware.js"
import { getAllUsersMessagesEnd, getMyUsersMessagesEnd, incrementPersonalRequestEnd } from "../controllers/activity.controller.js"

const router = express.Router()

// GETTERS
router.post("/whatsapp/messages", authStrictToken, checkPermissions, getMyUsersMessagesEnd)
router.post("/all/whatsapp/messages", authStrictToken, checkPermissions, getAllUsersMessagesEnd)


// N8N
// N8N
// N8N
// N8N

router.post("/n8n/ads/increment-personal-request", n8nIntegrationAuth, incrementPersonalRequestEnd)

export { router as activityRoute }