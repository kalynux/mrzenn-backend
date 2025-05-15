import passport from 'passport';
import Redis from 'ioredis';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import { COLLECTION, loginAttemptCount, REDIS_DB, ROLE } from '../constants/db.constant.js';
import errors from '../constants/error.constant.js';
import { tokenCookieProps } from '../constants/utils.constant.js';
import DBManager from '../managers/db.manager.js';
import enc from '../managers/enc.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import { UserService } from './user.service.js';
import bcrypt from 'bcrypt';
import Validation from '../managers/validation.manager.js';

// const redisClient = new Redis({ enableOfflineQueue: false, db: REDIS_DB.loggingAttempts });

// const slowBruteProps = loginAttemptCount['login_fail_ip_per_day'];
// const consecutiveFailProps = loginAttemptCount['login_fail_consecutive_username_and_ip'];

// const limiterSlowBruteByIP = new RateLimiterRedis({
//     storeClient: redisClient,
//     keyPrefix: slowBruteProps.prefix,
//     points: slowBruteProps.points,
//     duration: slowBruteProps.duration,
//     blockDuration: slowBruteProps.blockFor,
// });

// const limiterConsecutiveFailsByUsernameAndIP = new RateLimiterRedis({
//     storeClient: redisClient,
//     keyPrefix: consecutiveFailProps.prefix,
//     points: consecutiveFailProps.points,
//     duration: consecutiveFailProps.duration,
//     blockDuration: consecutiveFailProps.blockFor,
// });

export class AuthService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.restrictions = { __v: 0 };
        this.common = new Common();
        this.resp = new Resp();
        this.users = new UserService();
        this.db = new DBManager();
        this.validation = new Validation();
    }

    get roleSpecificRequirements() {
        return {
            [ROLE.ADMIN]: { requiresPassword: true, requiresStore: true },
            [ROLE.ASSISTANT]: { requiresPassword: true, requiresStore: true },
            [ROLE.DELIVERY_AGENT]: { requiresPassword: false, requiresStore: false },
            [ROLE.SUPER_ADMIN]: { requiresPassword: true, requiresStore: false },
            [ROLE.SUPER_ASSISTANT]: { requiresPassword: true, requiresStore: false },
            [ROLE.USER]: { requiresPassword: false, requiresStore: false },
            [false || undefined]: { requiresPassword: false, requiresStore: false }
        }
    };

    getUsernameIPkey(name, ip) {
        return `${name}_${ip}`;
    }

    register({ req, res }) {
        return new Promise((resolve, reject) => {
            // Try to login the user first
            this.login({ req, res }).then(async (response) => {
                if (response.code === errors.auth.notFound.code) {
                    console.log(response.code);
                    console.log('Registration has STARTED');

                    // Registration starts
                    const { agreeToTerms, password, role: userRole, primaryPhone, storeCode: p_storeCode, storeId: p_storeId } = req.cleanData;
                    const userInput = req.cleanData;
                    const modelName = this.common.getCollectionForRole[userRole];

                    // Check agreeToTerms
                    if (!!!agreeToTerms)
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'terms')));

                    // Validate primaryPhone
                    if (!!!primaryPhone)
                        return resolve(this.resp.getRes(this.resp.getError('userDetails', 'primaryPhone')));

                    // Check role-specific requirements
                    if (this.roleSpecificRequirements[userRole]) {
                        const { requiresPassword, requiresStore } = this.roleSpecificRequirements[userRole];

                        // Validate password if required
                        if (requiresPassword) {
                            if (!password)
                                return resolve(this.resp.getRes(this.resp.getError('userDetails', 'passwordRequired')));
                        }

                        // Validate store information if required
                        if (requiresStore) {
                            if (!p_storeCode || !p_storeId)
                                return resolve(this.resp.getRes(this.resp.getError('userDetails', 'storeInfo')));
                        }

                        // Hash password if provided
                        const userPass = password ? await bcrypt.hash(password, 12) : null;

                        // Save User
                        const { status, data } = await this.db.save({
                            modelName,
                            data: { ...userInput, password: userPass }, // password can be null if not required
                        });

                        // Handle save errors
                        if (status === 'error') {
                            if (data.includes('11000')) {
                                const match = data.match(/\{[^}]+\}/);
                                if (match) {
                                    return resolve(this.resp.setCustomRes({
                                        response: this.resp.getRes(this.resp.getError('auth', 'alreadyExist')),
                                        message: `A user already exist with: ${match[0]}`,
                                        field: 'info',
                                    }));
                                } else {
                                    return resolve(
                                        this.resp.getRes(this.resp.getError('auth', 'alreadyExist'))
                                    );
                                };
                            }
                            return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, data)));
                        }


                        const { _id: userId, role, email, primaryPhone, storeId, storeCode, firstName, lastName, nickName, userName, isActive } = data;

                        // Prepare payload for token, including storeId and storeCode if they exist
                        const tokenPayload = {
                            userId,
                            role,
                            email,
                            primaryPhone,
                            ...(storeId && storeCode ? { storeId, storeCode } : {}),
                            ...(firstName ? { firstName } : {}),
                            ...(lastName ? { lastName } : {}),
                            ...(nickName ? { nickName } : {}),
                            ...(userName ? { userName } : {}),
                            ...(isActive ? { isActive } : {}),

                        };

                        // const token = enc.signToken(tokenPayload);
                        // res.local = { name: 'token', token, props: tokenCookieProps };

                        // const accessToken = enc.signRefreshToken({
                        //     userId,
                        //     role,
                        //     valid: true,
                        // });

                        // res.access = {
                        //     name: 'accessToken',
                        //     token: accessToken,
                        //     props: tokenCookieProps,
                        // };

                        const token = enc.signToken(tokenPayload);
                        res.accessToken = { name: 'token', token, props: tokenCookieProps };

                        const refreshToken = enc.signRefreshToken({
                            userId,
                            role,
                            valid: true,
                        });

                        res.refreshToken = {
                            name: 'refreshToken',
                            token: refreshToken,
                            props: tokenCookieProps,
                        };

                        if (data) {
                            data.password = null; // Remove password from the response
                        }

                        const { password: savedPassword, ...dataToSend } = data

                        return resolve(this.resp.getRes(dataToSend));
                    } else {
                        return resolve(
                            this.resp.getRes(this.resp.getError('userDetails', 'register'))
                        );
                    }
                } else {
                    return resolve(response);
                }
            });
        });
    }

    login({ req, res, type = null }) {
        return new Promise(async (resolve, reject) => {
            const { password, role, ...userInput } = req.cleanLData;
            const modelName = this.common.getCollectionForRole[role];
            const { status, data } = await this.db.getOne({
                modelName,
                filters: userInput,
                restrictions: this.restrictions,
            });

            if (status === 'error') return resolve(this.resp.getRes(this.resp.getError()));

            if (data && data._id) {
                // User must provide a password if one exists in the database
                if (data.password) {
                    if (!password) {
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'password')));
                    }

                    // Compare the provided password with the hashed password
                    const verifiedPassword = await bcrypt.compare(password, data.password);
                    if (!verifiedPassword) {
                        return resolve(this.resp.getRes(this.resp.getError('auth', 'wrongPassword')));
                    }
                }

                const { _id: userId, role, email, primaryPhone, storeId, storeCode, firstName, lastName, nickName, userName, isActive } = data;

                // Prepare payload for token, including storeId and storeCode if they exist
                const tokenPayload = {
                    userId,
                    role,
                    email,
                    primaryPhone,
                    ...(storeId && storeCode ? { storeId, storeCode } : {}),
                    ...(firstName ? { firstName } : {}),
                    ...(lastName ? { lastName } : {}),
                    ...(nickName ? { nickName } : {}),
                    ...(userName ? { userName } : {}),
                    ...(isActive ? { isActive } : {}),

                };

                const token = enc.signToken(tokenPayload);
                res.accessToken = { name: 'token', token, props: tokenCookieProps };

                const refreshToken = enc.signRefreshToken({
                    userId,
                    role,
                    valid: true,
                });

                res.refreshToken = {
                    name: 'refreshToken',
                    token: refreshToken,
                    props: tokenCookieProps,
                };

                // Remove password from response data
                data && data.password && (data.password = null);
                const { password: savedPassword, ...dataToSend } = data

                resolve(this.resp.getRes(dataToSend));

            } else {
                console.log('NOT FOUND');
                resolve(this.resp.getRes(this.resp.getError('auth', 'notFound')));
            }
        });
    }

    async isRegistered() {
        const { email, primaryPhone, username } = this.req.body.params;
        const userInput = this.common.removeEmptyInput({ email, primaryPhone, username });

        const { status, data } = await this.db.getOne({
            modelName: COLLECTION.USERS,
            filters: userInput,
            restrictions: this.restrictions,
        });

        if (status === 'error' || this.utils.isEmpty(data)) return false;

        return true;
    }

    socialLogin({ req, res }) {
        return new Promise((resolve, reject) => {
            const { provider } = req.profile;
            const { primaryPhone, agreeToTerms } = req.query || {};
            const { success, data, error } = this.validation.zIsValidUserSocialLogin({
                primaryPhone,
                agreeToTerms,
            });

            // return res.send({ success, data, error });

            if (success && !!data) {
                req['cleanData'] = data;
            } else {
                return resolve(
                    this.resp.setCustomRes({
                        response: this.resp.getError('request', 'badRequest'),
                        message: error.issues,
                        field: 'errors',
                    })
                );
            }

            const {
                email,
                given_name: firstName,
                family_name: lastName,
                picture: avatar,
                name: username,
            } = req.profile['_json'];
            req['cleanData'] = {
                ...req['cleanData'],
                email,
                firstName,
                lastName,
                avatar,
                provider,
                username,
            };

            this.register({ req, res }).then((response) => {
                return resolve(response);
            });
        });
    }

    authUser({ req, res }) {
        return new Promise(async (resolve, reject) => {
            const { userId: _id, role: userRole } = req.refreshTokenInfo;

            const modelName = this.common.getCollectionForRole[userRole];
            const { status, data } = await this.db.getOne({
                modelName,
                filters: { _id },
                restrictions: this.restrictions,
            });

            if (status === 'error') return resolve(this.resp.getRes(this.resp.getError()));

            const { _id: userId, role, email, primaryPhone, storeId, storeCode, firstName, lastName, nickName, userName, isActive } = data;

            // Prepare payload for token, including storeId and storeCode if they exist
            const tokenPayload = {
                userId,
                role,
                email,
                primaryPhone,
                ...(storeId && storeCode ? { storeId, storeCode } : {}),
                ...(firstName ? { firstName } : {}),
                ...(lastName ? { lastName } : {}),
                ...(nickName ? { nickName } : {}),
                ...(userName ? { userName } : {}),
                ...(isActive ? { isActive } : {}),
            };

            // const token = enc.signToken(tokenPayload);
            // res.local = { name: 'token', token, props: tokenCookieProps };

            // const accessToken = enc.signRefreshToken({
            //     userId,
            //     role,
            //     valid: true,
            // });
            // res.access = {
            //     name: 'accessToken',
            //     token: accessToken,
            //     props: tokenCookieProps,
            // };

            const token = enc.signToken(tokenPayload);
            res.accessToken = { name: 'token', token, props: tokenCookieProps };

            const refreshToken = enc.signRefreshToken({
                userId,
                role,
                valid: true,
            });

            res.refreshToken = {
                name: 'refreshToken',
                token: refreshToken,
                props: tokenCookieProps,
            };

            // Remove password from response data
            data && data.password && (data.password = null);

            resolve(this.resp.getRes(data));
        });
    }

    logoutUser({ res }) {
        // create a blacklist table in redis to store log out token for a short period of time before deleting it
        return new Promise((resolve, reject) => {
            if (!res) {
                return reject(new Error('Response object is required'));
            }
            res.cookie('refreshToken', '', {
                maxAge: 0,
                httpOnly: true,
                secure: true
            });

            // // Add access token to blocklist (if using Redis)
            // const refreshToken = req.cookies['refreshToken'];
            // if (refreshToken) {
            //     redis.set(`blacklist:${refreshToken}`, 'revoked', 'EX', 3600); // Expires in 1h
            // }
            res.clearCookie('refreshToken');
            res.clearCookie('accessToken');
            resolve(this.resp.getRes({ message: 'Logged out successfully' }));
        });
    }

    async checkLoginAttemp({ req, res }) {
        // check later if it is possible to pass the login as a callback
        return new Promise(async (resolve, reject) => {
            await this.login({ req, res }).then((response) => resolve(response));
        });

        // use the below code when all set with REDIS DB
        return new Promise(async (resolve, reject) => {
            const ipAddr = req.ip;
            const { username, primaryPhone, email, password } = req.cleanData;
            const input = primaryPhone || username || email;
            const usernameIPkey = this.getUsernameIPkey(input, ipAddr);

            const [resUsernameAndIP, resSlowByIP] = await Promise.all([
                limiterConsecutiveFailsByUsernameAndIP.get(usernameIPkey),
                limiterSlowBruteByIP.get(ipAddr),
            ]);

            let retrySecs = 0;

            // Check if IP or Username + IP is already blocked
            if (resSlowByIP !== null && resSlowByIP.consumedPoints > slowBruteProps.points) {
                retrySecs = Math.round(resSlowByIP.msBeforeNext / 1000) || 1;
            } else if (
                resUsernameAndIP !== null &&
                resUsernameAndIP.consumedPoints > consecutiveFailProps.points
            ) {
                retrySecs = Math.round(resUsernameAndIP.msBeforeNext / 1000) || 1;
            }

            if (retrySecs > 0) {
                res.set('Retry-After', String(retrySecs));
                resolve(
                    this.resp.setCustomRes({
                        response: this.resp.getError('request', 'tooManyRequests'),
                        message: `Retry in ${Math.round(retrySecs / 60)} minutes`,
                        field: 'warning',
                    })
                );
            } else {
                await this.login({ req, res }).then(async (loginData) => {
                    const isNotLogin = loginData.res !== 'OK' || loginData?.code;
                    if (isNotLogin) {
                        try {
                            const promises = [
                                limiterSlowBruteByIP.consume(ipAddr),
                                limiterConsecutiveFailsByUsernameAndIP.consume(usernameIPkey),
                            ];

                            await Promise.all(promises);

                            resolve(loginData);
                        } catch (issue) {
                            if (issue instanceof Error) {
                                resolve(this.resp.getError('auth', 'system', issue));
                            } else {
                                res.set(
                                    'Retry-After',
                                    String(Math.round(issue.msBeforeNext / 1000)) || 1
                                );
                                resolve(
                                    this.resp.setCustomRes({
                                        response: this.resp.getError('request', 'tooManyRequests'),
                                        message: `Retry in ${Math.round(retrySecs / 60)} minutes`,
                                        field: 'warning',
                                    })
                                );
                            }
                        }
                    }

                    if (!isNotLogin) {
                        if (resUsernameAndIP !== null && resUsernameAndIP.consumedPoints > 0) {
                            // Reset on successful authorisation
                            await limiterConsecutiveFailsByUsernameAndIP.delete(usernameIPkey);
                        }
                        resolve(loginData);
                    }
                });
            }
        });
    }
}
