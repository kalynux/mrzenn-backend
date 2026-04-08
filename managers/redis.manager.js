import redis from 'redis';
import { DBINFO } from "../constants/db.constant.js";

const redisClient = redis.createClient({
    url: DBINFO.REDIS_URI,
    socket: {
        reconnectStrategy: (retries) => {
            if (retries > 5) {
                console.error('Max reconnection attempts reached');
                return new Error('Retries exhausted');
            };
            return Math.min(retries * 1000, 5000)
        },
    },
});

redisClient.on('error', (err) => {
    console.error('DB URL', DBINFO.REDIS_URI)
    console.error('Redis BY ULRICH error:', err)
});
await redisClient.connect(); // Initialize early

export default redisClient;