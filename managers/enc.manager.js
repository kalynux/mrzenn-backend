import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { refreshTokenExpireIn, tokenExpireIn } from '../constants/utils.constant.js';
dotenv.config();

class ENC {
    constructor() {}

    signToken(data) {
        return jwt.sign(data, process.env.TOKEN_ENCRYPTION_KEY, {
            expiresIn: tokenExpireIn,
        });
    }

    signRefreshToken(data) {
        return jwt.sign(data, process.env.REFRESH_TOKEN_ENCRYPTION_KEY, {
            expiresIn: refreshTokenExpireIn,
        });
    }

    getTokenInfo(token) {
        try {
            const info = jwt.verify(token, process.env.TOKEN_ENCRYPTION_KEY);
            return info;
        } catch (error) {
            if (error instanceof jwt.TokenExpiredError) {
                return "EXPIRED";
            }
            return false;
        }
    }

    validateRefreshToken(token) {
        try {
            const info = jwt.verify(token, process.env.REFRESH_TOKEN_ENCRYPTION_KEY);
            return info;
        } catch (error) {
            if (error instanceof jwt.TokenExpiredError) {
                return "EXPIRED";
            }
            return false;
        }
    }

    generateAccessToken(token) {
        const { userId, role } = token;
        // 
        const accessToken = this.signRefreshToken({ userId, role, valid: true });
        return accessToken;
    }
}

const enc = new ENC();
export default enc;
