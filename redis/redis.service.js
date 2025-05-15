import Redis from 'ioredis';

export class RDB {
    constructor(db) {
        this.db = db;
        this.redis = new Redis({
            db: this.db || 1,
            port: process.env.RDB_PORT || 6379,
        });
    }

    // async start() {
    //     this.redis = ;

    //     this.redis.on('connect', () => {
    //         console.log(`Connected to Redis on port ${process.env.RDB_PORT || 6379}`);
    //     });

    //     this.redis.on('error', (err) => {
    //         console.error('Redis error:', err);
    //     });

    //     // await this.redis.connect();
    // }

    // Get a value from Redis
    // async get(key) {
    //     if (!this.redis) {
    //         throw new Error('Redis client is not initialized. Call start() first.');
    //     }
    //     return await this.redis.get(key);
    // }

    // Set a value in Redis
    // async set(key, value) {
    //     if (!this.redis) {
    //         throw new Error('Redis client is not initialized. Call start() first.');
    //     }
    //     return await this.redis.set(key, value);
    // }

    async getOrSet(key, cb = () => {}) {
        return new Promise((resolve, reject) => {
            this.redis.get(key, async (error, data) => {
                if (error) return reject(error);

                if (!!data) return resolve(JSON.parse(data));

                await cb().then((res) => {
                    console.log('setting cache');
                    this.redis
                        .set(key, JSON.stringify(res))
                        .then(() => {
                            resolve(res);
                        })
                        .catch((err) => {
                            reject(err);
                        });
                });
                // const freshData = await cb();
                // this.redis.set(key, JSON.stringify(freshData))
                // resolve(freshData);
            });
        });
    }
}
