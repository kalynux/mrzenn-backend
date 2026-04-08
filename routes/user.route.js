import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import n8nIntegrationAuth, { authStrictToken } from '../middlewares/auth.midware.js'
import { checkAgentCodeInfo, checkResetPassInfo, checkUserUpdateInfo } from '../middlewares/checker.midware.js'
import { getAgentByCodeEnd, getAgentsEnd, getMyProfileEnd, getUserProfileEnd, resetPasswordEnd, updateMyProfileEnd, upsertUserEnd } from '../controllers/user.controller.js'
import { checkPermissions } from "../middlewares/permission.midware.js"

const router = express.Router()

router.post("/my/profile", authStrictToken, checkPermissions, getMyProfileEnd)
router.post("/user/profile", authStrictToken, checkPermissions, getUserProfileEnd)
router.post('/user/update', authStrictToken, checkPermissions, checkUserUpdateInfo, updateMyProfileEnd);
router.post('/user/reset-password', checkResetPassInfo, resetPasswordEnd);
router.post('/agents/list', authStrictToken, checkPermissions, getAgentsEnd);
router.post('/agents/search', authStrictToken, checkPermissions, checkAgentCodeInfo, getAgentByCodeEnd);

// router.post('/store/profile/update', authStrictToken, checkPermissions, updateStoreProfileEnd);

// // Getters
// router.post('/stores', authStrictToken, checkPermissions, getAllStoresEnd);
// router.post('/store/info', authStrictToken, checkPermissions, getStoreInfoEnd);
// router.post('/store/profile', authStrictToken, checkPermissions, getStoreProfileEnd);

// router.post('/store/agents', authStrictToken, checkPermissions, getStoreAgentsEnd);
// router.post('/store/agents/request', authStrictToken, checkPermissions, requestAddAgentToStoreEnd);
// router.post('/store/agents/status', authStrictToken, checkPermissions, changeAgentStatusInStoreEnd);

// router.post('/store/assistants', authStrictToken, checkPermissions, getStoreAssistantsEnd);
// router.post('/store/assistant/add', authStrictToken, checkPermissions, addAssistantToStoreEnd);


// N8N ENDPOINTS
// N8N ENDPOINTS
// N8N ENDPOINTS
// N8N ENDPOINTS

router.post('/user/upsert',n8nIntegrationAuth, upsertUserEnd); // we will need the api check middle ware


export { router as userRoute }