import express from 'express'
// import { loginEnd, registerEnd } from '../controllers/auth.controller.js'
import { authStrictToken, authToken } from '../middlewares/auth.midware.js'
import { checkAddProductInfo, checkProductIdInfo, checkUpdateProductInfo, checkUpdateProductStateInfo } from '../middlewares/checker.midware.js'
import { checkPermissions } from "../middlewares/permission.midware.js"
import { getFile } from "../controllers/upload.controller.js"
import { addProductEnd, deleteProductByIdEnd, getMyProductEnd, getProductByIdEnd, updateProductEnd } from "../controllers/product.controller.js"

const router = express.Router()

router.post("/product/new", authStrictToken, getFile, checkPermissions, checkAddProductInfo, addProductEnd)
router.put("/product/update", authStrictToken, getFile, checkPermissions, checkUpdateProductInfo, updateProductEnd)
router.patch("/product/update", authStrictToken, checkPermissions, checkUpdateProductStateInfo, updateProductEnd)
router.delete("/product/id", authStrictToken, checkPermissions, checkProductIdInfo, deleteProductByIdEnd)

// GETTERS
router.post("/product/id", authToken, checkProductIdInfo, getProductByIdEnd)
router.post("/my/products", authStrictToken, checkPermissions, getMyProductEnd)

export { router as productRoute }