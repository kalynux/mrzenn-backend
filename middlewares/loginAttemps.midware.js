import Redis from 'ioredis';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import { loginAttemptCount, REDIS_DB } from '../constants/db.constant.js';

const redisClient = new Redis({ enableOfflineQueue: false, db: REDIS_DB.loggingAttempts });

const slowBruteProps = loginAttemptCount['login_fail_ip_per_day'];
const consecutiveFailProps = loginAttemptCount['login_fail_consecutive_username_and_ip'];

const limiterSlowBruteByIP = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: slowBruteProps.prefix,
    points: slowBruteProps.points,
    duration: slowBruteProps.duration,
    blockDuration: slowBruteProps.blockFor,
});

const limiterConsecutiveFailsByUsernameAndIP = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: consecutiveFailProps.prefix,
    points: consecutiveFailProps.points,
    duration: consecutiveFailProps.duration,
    blockDuration: consecutiveFailProps.blockFor,
});

const getUsernameIPkey = (username, ip) => `${username}_${ip}`;

function checkLoginAttemp(req, res, { phone, isLogin }) {
    return new Promise(async (resolve) => {
        console.log('req.ip');
        console.log(req.ip);
        const ipAddr = req.ip;
        const usernameIPkey = getUsernameIPkey(phone, ipAddr);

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
            resolve(`Retry after ${retrySecs} seconds`);
            // res.status(429).send('Too Many Requests');
        } else {
            // login the user here
            if (!isLogin) {
                // Consume 1 point from limiters on wrong attempt and block if limits reached
                try {
                    const promises = [limiterSlowBruteByIP.consume(ipAddr)];
                    promises.push(limiterConsecutiveFailsByUsernameAndIP.consume(usernameIPkey));

                    await Promise.all(promises);

                    resolve(false);
                    // res.status(400).end('email or password is wrong');
                } catch (rlRejected) {
                    if (rlRejected instanceof Error) {
                        throw rlRejected;
                    } else {
                        res.set(
                            'Retry-After',
                            String(Math.round(rlRejected.msBeforeNext / 1000)) || 1
                        );
                        resolve(`Retry after ${retrySecs} seconds`);
                        // res.status(429).send('Too Many Requests');
                    }
                }
            }

            if (isLogin) {
                if (resUsernameAndIP !== null && resUsernameAndIP.consumedPoints > 0) {
                    // Reset on successful authorisation
                    await limiterConsecutiveFailsByUsernameAndIP.delete(usernameIPkey);
                }
                resolve(true);
            }
        }
    });
}

export default checkLoginAttemp;
