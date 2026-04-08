import express from 'express'
import { initWaMessage, sendMessageEnd, verifyWAWebhook } from "../controllers/whatsapp.controller.js"
import { searchProductsHybrid } from "../services/vector_search.service.js"
import n8nIntegrationAuth from "../middlewares/auth.midware.js"

const router = express.Router()

// router.post("/webhook/pay", paymentWebhook)
router.get("/webhook/whatsapp", verifyWAWebhook)
router.post("/webhook/whatsapp", initWaMessage)


// N8N ENDPOINTS
// N8N ENDPOINTS
// N8N ENDPOINTS
// N8N ENDPOINTS
router.post("/send/message", n8nIntegrationAuth, sendMessageEnd)
router.post("/product-rag-search", n8nIntegrationAuth, searchProductsHybrid)

export { router as webhookRoute }