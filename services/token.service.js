import crypto from 'crypto';
import Token from "../models/token.model.js";
// import redisClient from '../config/redis.js'; // Assuming you have a redis client setup

export function generateTokenString(bytes = 24) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export async function createToken({ userId, phone, purpose, payload = {}, ttlSeconds = 600 }) {
  if (!userId || !phone || !purpose) throw new Error('userId, phone, and purpose are required');
  const token = generateTokenString(24);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
  const doc = await Token.create({
    token,
    user_id: userId,
    phone,
    purpose,
    payload,
    createdAt: now,
    expiresAt,
    used: false
  });
  return doc;
}

export async function consumeToken({ tokenString, phone = null, singleUse = true }) {
  const token = await Token.findOne({ token: tokenString }).exec();
  if (!token) throw new Error('Invalid token or expired');
  if (phone && token.phone !== phone) throw new Error('Token binding mismatch');
  if (singleUse && token.used) throw new Error('Token already used');
  if (singleUse) {
    token.used = true;
    token.usedAt = new Date();
    await token.save();
  }
  return token.payload;
}

// export class TokenService {

//   static async generateToken({
//     phone,
//     userId = null,
//     purpose,
//     payload = {},
//     ttlSeconds = 600,
//     maxUses = 1,
//     useRedis = true,
//     keyPrefix = 'token',
//     tokenBytes = 24,
//     replaceable = false, // if true, token will be replaced on each new generation
//   }) {
//     if (!phone || !purpose) {
//       throw new Error('phone, and purpose are required');
//     }

//     // Generate token string
//     const token = crypto.randomBytes(tokenBytes).toString('base64url');
//     const now = new Date();
//     const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);

//     // Create token data object
//     const tokenData = {
//       token,
//       user_id: userId,
//       phone,
//       purpose,
//       payload,
//       createdAt: now.toISOString(),
//       expiresAt: expiresAt.toISOString(),
//       usedCount: 0,
//       maxUses
//     };

//     // Save to Redis if enabled
//     if (useRedis) {
//       const redisKey = this.buildRedisKey(keyPrefix, phone, purpose, !replaceable ? token : null);

//       await redisClient.setex(
//         redisKey,
//         ttlSeconds,
//         JSON.stringify(tokenData)
//       );

//       // // Indexing for bulk revocation
//       // await redisClient.sadd(`token_index:user:${phone}`, redisKey);
//       // await redisClient.sadd(`token_index:user:${phone}:purpose:${purpose}`, redisKey);

//     }

//     return tokenData;
//   }

//   static async validateToken({
//     token,
//     phone = null,
//     purpose = null,
//     incrementUse = true,
//     keyPrefix = 'token'
//   }) {
//     // Try to find in Redis first
//     const redisKey = this.buildRedisKey(keyPrefix, phone, purpose, token);
//     const cached = await redisClient.get(redisKey);

//     let tokenData;

//     if (cached) {
//       tokenData = JSON.parse(cached);

//       // Check max uses
//       if (tokenData.maxUses !== null && tokenData.usedCount && tokenData.usedCount >= tokenData.maxUses) {
//         await this.revokeToken({ token, phone, purpose, keyPrefix });
//         throw new Error('Token usage limit exceeded');
//       }

//       // Increment use count if requested
//       if (incrementUse) {
//         tokenData.usedCount++;
//         await redisClient.set(redisKey, JSON.stringify(tokenData));
//       }

//       return {
//         payload: tokenData.payload,
//         tokenData,
//         valid: true
//       };
//     }

//     throw new Error('Token not found or expired');
//   }

//   static async revokeToken({ token, phone, purpose, keyPrefix = 'token' }) {
//     const redisKey = this.buildRedisKey(keyPrefix, phone, purpose, token);

//     await redisClient.del(redisKey);
//     // await redisClient.srem(`token_index:user:${phone}`, redisKey);
//     // await redisClient.srem(`token_index:user:${phone}:purpose:${purpose}`, redisKey);


//     return true;
//   }

//   static async revokeAllUserTokens(phone) {
//     //   const indexKey = `token_index:user:${phone}`;
//     //   const keys = await redisClient.smembers(indexKey);

//     //   if (keys.length) {
//     //     await redisClient.del(...keys);
//     //   }

//     //   await redisClient.del(indexKey);
//     //   return keys.length;
//   }

//   static async revokeUserPurposeTokens(phone, purpose) {
//     // const indexKey = `token_index:user:${phone}:purpose:${purpose}`;
//     // const keys = await redisClient.smembers(indexKey);

//     // if (keys.length) {
//     //   await redisClient.del(...keys);
//     // }

//     // await redisClient.del(indexKey);
//     // return keys.length;
//   }



//   static async getToken({ token, purpose, phone, keyPrefix = 'token' }) {
//     const redisKey = this.buildRedisKey(keyPrefix, phone, purpose, token);
//     const cached = await redisClient.get(redisKey);

//     if (cached) {
//       return JSON.parse(cached);
//     }

//     return null;
//   }

//   static async getAllUserTokens({ phone, keyPrefix = 'token' }) {
//     // if (!phone) {
//     //   throw new Error('phone is required');
//     // }

//     // const pattern = `${keyPrefix}:${phone}:*`;
//     // let cursor = '0';
//     // let allTokens = [];

//     // do {
//     //   const reply = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
//     //   cursor = reply[0];
//     //   const keys = reply[1];

//     //   if (keys.length > 0) {
//     //     const values = await redisClient.mget(...keys);
//     //     values.forEach(value => {
//     //       if (value) {
//     //         allTokens.push(JSON.parse(value));
//     //       }
//     //     });
//     //   }
//     // } while (cursor !== '0');

//     // return allTokens;
//   }

//   static async getAllUserTokensByPurpose({ phone, purpose, keyPrefix = 'token' }) {
//     // if (!phone || !purpose) {
//     //   throw new Error('phone and purpose are required');
//     // }

//     // const pattern = `${keyPrefix}:${phone}:${purpose}:*`;
//     // let cursor = '0';
//     // let allTokens = [];

//     // do {
//     //   const reply = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
//     //   cursor = reply[0];
//     //   const keys = reply[1];

//     //   if (keys.length > 0) {
//     //     const values = await redisClient.mget(...keys);
//     //     values.forEach(value => {
//     //       if (value) {
//     //         allTokens.push(JSON.parse(value));
//     //       }
//     //     });
//     //   }
//     // } while (cursor !== '0');

//     // return allTokens;
//   }


//   static buildRedisKey(prefix, phone, purpose, token) {
//     if (token) {
//       return `${prefix}:${phone}:${purpose}:${token}`;
//     }
//     return `${prefix}:${phone}:${purpose}`;
//     // return `${prefix}:${phone}:${purpose}${token ? `:${token}` : ''}`;
//   }
// }


