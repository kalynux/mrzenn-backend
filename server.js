import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'fs';
import https from 'https';
import path from 'path';
// import bodyParser from 'body-parser';
import Limiter from './middlewares/limiter.midware.js';
import errorHandler from './managers/error.manager.js';
import exRate from './managers/currency.manager.js';
import { MongoSanitizer, Sanitizer } from './middlewares/sanitisers.midware.js';
import { authRoute } from './routes/auth.route.js';
import { paymentRoute } from './routes/payment.route.js';
import { userRoute } from './routes/user.route.js';
import midErrorHandler from "./middlewares/error.midware.js";
import { webhookRoute } from "./routes/webhook.route.js";
import redisClient from "./managers/redis.manager.js";
import { productRoute } from "./routes/product.route.js";
import { activityRoute } from "./routes/activity.route.js";
import { deliveryRoute } from "./routes/delivery.route.js";
import { plansRoute } from "./routes/plans.route.js";
import { appInfo } from "./constants/utils.constant.js";
import { CronManager } from "./managers/cron.manager.js";
import monitor from "./managers/monitor.manager.js";

dotenv.config();

const app = express();
const PORT = appInfo.port || 8900;
const version = appInfo.version || 'v1'
const allSource = appInfo.client_ip;
const allowedOrigins = [appInfo.client_url];


// HANDLE ERROR // HANDLE ERROR // HANDLE ERROR
// handle uncaught async exceptions
process.on('unhandledRejection', (err) => {
    console.log('REJECTION_ERROR : ' + err.message);
    errorHandler.logErrorsToFile(err);
});

// handle uncaught sync exceptions
process.on('uncaughtException', (err) => {
    console.log('EXCEPTION_ERROR : ' + err.message);
    errorHandler.logErrorsToFile(err);
    // server.close(() => {
    //     process.exit(1);
    // });
});

process.on('SIGTERM', () => {
    redisClient.quit().then(() => process.exit(0));
});

app.use(cookieParser());
// app.use(helmet());
app.use(
    cors({
        // origin: [process.env.CLIENT_URL],
        origin: function (origin, callback) {
            // Allow requests with no origin (like mobile apps, curl requests)
            if (!origin) return callback(null, true);
            if (allowedOrigins.indexOf(origin) === -1) {
                const msg =
                    'The CORS policy for this site does not allow access from the specified Origin.';
                return callback(new Error(msg), false);
            }
            return callback(null, true);
        },
        credentials: true,
        allowedHeaders: [
            'Origin',
            'X-Requested-With',
            'Content-Type',
            'Authorization',
            'Content-Length',
            'Set-Cookie'
        ],
        exposedHeaders: ['token'],
        methods: 'GET, POST, PUT, DELETE, PATCH',
    })
);
// app.use(bodyParser.json({ limit: "50mb" }));
// app.use(bodyParser.urlencoded({ limit: "20mb", extended: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
// app.use(Limiter);

// sanitise the inputs
app.use(MongoSanitizer());
// app.use(Sanitizer) // check object validity again before activating

// save the origins in a log file
app.use((req, res, next) => {
    if (req.originalUrl.includes('/health-check')) return next()
    const origin = req.get('origin') || 'Unknown Origin';
    const logMessage = `${new Date().toISOString()} - Origin: ${origin} - Method: ${req.method
        } - URL: ${req.originalUrl} - IPAddress: ${req.ip}\n`;

    fs.appendFile('logs/request-log.txt', logMessage, (err) => {
        if (err) {
            console.error('Failed to write to log file:', err);
            next();
        }
    });

    next();
});


// endPoints :::: V1 API
app.use('/api/v1', authRoute);
app.use('/api/v1', paymentRoute);
app.use('/api/v1', userRoute);
app.use('/api/v1', webhookRoute);
app.use('/api/v1', productRoute);
app.use('/api/v1', activityRoute);
app.use('/api/v1', deliveryRoute);
app.use('/api/v1', plansRoute);
// app.use('/api/v1', preferenceRoute);
// app.use('/api/v1', agentRoutes);

// health check service
app.use('/api/v1/health-check', (req, res) => { res.sendStatus(200) });

// dev check endpoints
app.use('/up', (req, res) => {
    res.send(`Up - ${new Date().toISOString()}`);
});


// handle thrown errors 
app.use(midErrorHandler);

// START SERVER // START SERVER // START SERVER
app.listen(PORT, allSource, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    const cron = new CronManager()
    cron.everyDay(async () => {
        await monitor.checkAndExpireTrialPlans()
        // await monitor.checkVendorPlanState()
    })
});


// START SSL SERVER // START SSL SERVER // START SSL SERVER
// ssl options settings
// const options = {
//     key: fs.readFileSync('./ssl/cert.key'),
//     cert: fs.readFileSync('./ssl/cert.crt'),
// };

// const server = https.createServer(options, app).listen(PORT, () => {
//     console.log(`🔒 Server 🗝️ is running at https://localhost:${PORT}`);
// });

// Log memory usage every 10 seconds
// setInterval(() => {
//     console.log('MEMERY DIAGONATION START');
//     console.log('MEMERY DIAGONATION START');
//     const memoryUsage = process.memoryUsage();
//     console.log('Memory Usage:');
//     console.log(`RSS: ${(memoryUsage.rss / 1024 / 1024).toFixed(2)} MB`); // Resident Set Size
//     console.log(`Heap Total: ${(memoryUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`);
//     console.log(`Heap Used: ${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
//     console.log(`External: ${(memoryUsage.external / 1024 / 1024).toFixed(2)} MB`);
//     console.log('MEMERY DIAGONATION END');
//     console.log('MEMERY DIAGONATION END');
// }, 10000); // Log every 10 seconds