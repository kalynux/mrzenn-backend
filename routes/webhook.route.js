import express from 'express'
import { initWaMessage, verifyWAWebhook } from "../controllers/whatsapp.controller.js"

const router = express.Router()

// router.post("/webhook/pay", paymentWebhook)
router.get("/webhook/whatsapp", verifyWAWebhook)
router.post("/webhook/whatsapp", initWaMessage)

export { router as webhookRoute }