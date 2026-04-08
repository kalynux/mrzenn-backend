import RateLimit from "../models/rateLimit.model.js";

export async function initRateLimitForUser(userId, opts = {}) {
  const doc = await RateLimit.findOne({ user_id: userId }).exec();
  if (doc) return doc;
  const now = new Date();
  const capacity = opts.capacity || 60;
  const refillRatePerSec = opts.refill_rate_per_sec || (capacity / 3600.0);
  const heavyBudget = opts.heavy_calls || 20;
  const rl = await RateLimit.create({
    user_id: userId,
    tokens: capacity,
    capacity,
    refill_rate_per_sec: refillRatePerSec,
    last_refill: now,
    heavy_calls_remaining_hour: heavyBudget,
    heavy_reset_at: new Date(now.getTime() + 3600 * 1000),
    daily_count: 0,
    daily_reset_at: (() => { const d = new Date(); d.setUTCHours(0,0,0,0); return d; })()
  });
  return rl;
}

export async function takeTokens({ userId, cost = 1, heavy = false }) {
  if (!userId) throw new Error('userId required');
  let rl = await RateLimit.findOne({ user_id: userId }).exec();
  const now = new Date();
  if (!rl) {
    rl = await initRateLimitForUser(userId, {});
  }

  if (now >= rl.heavy_reset_at) {
    rl.heavy_calls_remaining_hour = 20;
    rl.heavy_reset_at = new Date(now.getTime() + 3600 * 1000);
  }

  const dailyResetBoundary = new Date(rl.daily_reset_at);
  if (now >= dailyResetBoundary.getTime() + 24 * 3600 * 1000) {
    rl.daily_count = 0;
    const d = new Date();
    d.setUTCHours(0,0,0,0);
    rl.daily_reset_at = d;
  }

  const elapsedSec = Math.max(0, (now.getTime() - rl.last_refill.getTime()) / 1000.0);
  const refillTokens = elapsedSec * rl.refill_rate_per_sec;
  const newTokens = Math.floor(Math.min(rl.capacity, rl.tokens + refillTokens));

  if (heavy && rl.heavy_calls_remaining_hour <= 0) {
    rl.tokens = newTokens;
    rl.last_refill = now;
    await rl.save();
    return { allowed: false, reason: 'heavy_quota_exhausted', remainingTokens: newTokens };
  }

  if (newTokens < cost) {
    rl.tokens = newTokens;
    rl.last_refill = now;
    await rl.save();
    return { allowed: false, reason: 'insufficient_tokens', remainingTokens: newTokens };
  }

  rl.tokens = newTokens - cost;
  rl.last_refill = now;
  if (heavy) rl.heavy_calls_remaining_hour -= 1;
  rl.daily_count += 1;
  await rl.save();

  return { allowed: true, reason: 'ok', remainingTokens: rl.tokens, heavy_remaining: rl.heavy_calls_remaining_hour, daily_count: rl.daily_count };
}


