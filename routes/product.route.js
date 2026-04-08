import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import n8nIntegrationAuth, { authStrictToken, authToken } from '../middlewares/auth.midware.js'
import { checkAddProductInfo, checkProductIdInfo, checkUpdateProductInfo, checkUpdateProductStateInfo } from '../middlewares/checker.midware.js'
import { checkPermissions, setUserPlans } from "../middlewares/permission.midware.js"
import { getFile } from "../controllers/upload.controller.js"
import { addProductEnd, bulkPreUploadProductsEnd, deleteProductByIdEnd, getMyProductEnd, getProductByIdEnd, getProductsFromRAGSearchEnd, updateProductEnd } from "../controllers/product.controller.js"
// import { createWebSocketRoute } from "../middlewares/ws.middleware.js"

const router = express.Router()

router.post("/product/new", authStrictToken, setUserPlans, getFile, checkPermissions, checkAddProductInfo, addProductEnd)
router.put("/product/update", authStrictToken, setUserPlans, getFile, checkPermissions, checkUpdateProductInfo, updateProductEnd)
router.patch("/product/update", authStrictToken, checkPermissions, checkUpdateProductStateInfo, updateProductEnd)
router.delete("/product/id", authStrictToken, checkPermissions, checkProductIdInfo, deleteProductByIdEnd)

// GETTERS
router.post("/product/id", authToken, checkProductIdInfo, getProductByIdEnd)
router.post("/my/products", authStrictToken, checkPermissions, getMyProductEnd)

// N8N ENDPOINTS
// N8N ENDPOINTS
// N8N ENDPOINTS
// N8N ENDPOINTS
router.post("/bulk/pre-upload", n8nIntegrationAuth, bulkPreUploadProductsEnd)
router.post("/gen/product/templates", n8nIntegrationAuth, getProductsFromRAGSearchEnd)

export { router as productRoute }