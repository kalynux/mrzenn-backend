import redis from 'redis';

const redisClient = redis.createClient({
    url: 'redis://localhost:6379',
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

redisClient.on('error', (err) => console.error('Redis error:', err));
await redisClient.connect(); // Initialize early

export default redisClient;