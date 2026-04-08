import { takeTokens, initRateLimitForUser } from "../services/rateLimiter.service.js";

// expects req.rateLimit = { userId, cost?, heavy? }
export default async function RateLimitGuard(req, res, next) {
    try {
        const { userId, cost = 1, heavy = false } = req.rateLimit || {};
        if (!userId) return next();
        await initRateLimitForUser(userId, {});
        const result = await takeTokens({ userId, cost, heavy });
        if (!result.allowed) return res.status(429).json(result);
        return next();
    } catch (err) {
        return res.status(500).send('Rate limit error');
    }
}


