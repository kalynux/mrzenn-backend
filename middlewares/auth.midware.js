import { tokenCookieProps } from '../constants/utils.constant.js';
import enc from '../managers/enc.manager.js';
import { AuthService } from "../services/auth.service.js";
import { Resp } from '../services/response.service.js';

const resp = new Resp();

export function authStrictToken(req, res, next) {
    const token = req.headers.authorization && req.headers.authorization?.split(' ')[1];
    const refreshToken = req.cookies['refreshToken'];
    // // check block list (if REDIS)
    // const isRevoked = await redis.get(`blacklist:${refreshToken}`);
    // if (isRevoked) {
    //     return res.send(resp.getRes(resp.getError('auth', 'revokedToken')));
    // }
    if (!token || !refreshToken) return res.send(resp.getRes(resp.getError('auth', 'expiredToken')));
    const tokenInfo = enc.getTokenInfo(token);
    if (!tokenInfo) return res.send(resp.getRes(resp.getError('auth', 'invalidToken')));
    if (tokenInfo == 'EXPIRED') {
        const validRefreshToken = enc.validateRefreshToken(refreshToken);
        if (!validRefreshToken) {
            return res.send(resp.getRes(resp.getError('auth', 'invalidToken')));
        } else if (validRefreshToken === 'EXPIRED') {
            return res.send(resp.getRes(resp.getError('auth', 'expiredToken')));
        } else {
            req['refreshTokenInfo'] = validRefreshToken
            const auth = new AuthService();
            return auth.authUser({ req, res }).then(() => {
                if (res.accessToken) res.set(res.accessToken.name, res.accessToken.token);
                if (res.refreshToken) res.cookie(res.refreshToken.name, res.refreshToken.token, res.refreshToken.props);
                const tokenInfo = enc.getTokenInfo(res.accessToken.token);
                req.authInfo = tokenInfo;
                return next()
            }).catch((err) => {
                return next(err);
            });
        }
    }
    req.authInfo = tokenInfo;
    next();
}

export function authToken(req, res, next) {
    const token = req.headers.authorization && req.headers.authorization.split(' ')[1];
    const refreshToken = req.cookies['refreshToken'];

    if (!token) {
        req.authInfo = {};
        return next();
    }

    const tokenInfo = enc.getTokenInfo(token);
    if (!tokenInfo) {
        req.authInfo = {};
        return next();
    };
    if (tokenInfo == 'EXPIRED') {
        const validRefreshToken = enc.validateRefreshToken(refreshToken);
        if (!validRefreshToken || validRefreshToken === 'EXPIRED') {
            req.authInfo = {};
            return next();
        } else {
            req['refreshTokenInfo'] = validRefreshToken
            const auth = new AuthService();
            return auth.authUser({ req, res }).then(() => {
                if (res.accessToken) res.set(res.accessToken.name, res.accessToken.token);
                if (res.refreshToken) res.cookie(res.refreshToken.name, res.refreshToken.token, res.refreshToken.props);
                const tokenInfo = enc.getTokenInfo(res.accessToken.token);
                req.authInfo = tokenInfo;
                return next()
            }).catch((err) => {
                return next(err);
            });
        }
    }
    if (tokenInfo) { req.authInfo = tokenInfo };
    next();
}

export default function n8nIntegrationAuth(req, res, next) {
    const token = req.headers['x-n8n-token'];
    const expected = process.env.N8N_INTEGRATION_TOKEN;
    if (!expected) return res.status(500).send('Integration token not configured');
    if (!token || token !== expected) return res.status(401).send('Unauthorized');
    return next();
}



