diff --git a/server.js b/server.js
--- a/server.js
+++ b/server.js
@@ -1,247 +1,346 @@
-import express from 'express';
-import dotenv from 'dotenv';
-import cookieParser from 'cookie-parser';
-import cors from 'cors';
-import helmet from 'helmet';
-import fs from 'fs';
-import https from 'https';
-import path from 'path';
-// import bodyParser from 'body-parser';
-import Limiter from './middlewares/limiter.midware.js';
-import errorHandler from './managers/error.manager.js';
-import exRate from './managers/currency.manager.js';
-import { MongoSanitizer, Sanitizer } from './middlewares/sanitisers.midware.js';
-import { authRoute } from './routes/auth.route.js';
-import { paymentRoute } from './routes/payment.route.js';
-import { userRoute } from './routes/user.route.js';
-import midErrorHandler from "./middlewares/error.midware.js";
-import { webhookRoute } from "./routes/webhook.route.js";
-import redisClient from "./managers/redis.manager.js";
-import { productRoute } from "./routes/product.route.js";
-import { activityRoute } from "./routes/activity.route.js";
-import { deliveryRoute } from "./routes/delivery.route.js";
-import { plansRoute } from "./routes/plans.route.js";
-import { appInfo } from "./constants/utils.constant.js";
-import { CronManager } from "./managers/cron.manager.js";
-import monitor from "./managers/monitor.manager.js";
-import axios from "axios";
-
-dotenv.config();
-
-const app = express();
-const PORT = appInfo.port || 8900;
-const version = appInfo.version || 'v1'
-const allSource = appInfo.client_ip;
-const allowedOrigins = [appInfo.client_url];
-
-
-// HANDLE ERROR // HANDLE ERROR // HANDLE ERROR
-// handle uncaught async exceptions
-process.on('unhandledRejection', (err) => {
-    console.log('REJECTION_ERROR : ' + err.message);
-    errorHandler.logErrorsToFile(err);
-});
-
-// handle uncaught sync exceptions
-process.on('uncaughtException', (err) => {
-    console.log('EXCEPTION_ERROR : ' + err.message);
-    errorHandler.logErrorsToFile(err);
-    // server.close(() => {
-    //     process.exit(1);
-    // });
-});
-
-process.on('SIGTERM', () => {
-    redisClient.quit().then(() => process.exit(0));
-});
-
-app.use(cookieParser());
-// app.use(helmet());
-app.use(
-    cors({
-        // origin: [process.env.CLIENT_URL],
-        origin: function (origin, callback) {
-            // Allow requests with no origin (like mobile apps, curl requests)
-            if (!origin) return callback(null, true);
-            if (allowedOrigins.indexOf(origin) === -1) {
-                const msg =
-                    'The CORS policy for this site does not allow access from the specified Origin.';
-                return callback(new Error(msg), false);
-            }
-            return callback(null, true);
-        },
-        credentials: true,
-        allowedHeaders: [
-            'Origin',
-            'X-Requested-With',
-            'Content-Type',
-            'Authorization',
-            'Content-Length',
-            'Set-Cookie'
-        ],
-        exposedHeaders: ['token'],
-        methods: 'GET, POST, PUT, DELETE, PATCH',
-    })
-);
-// app.use(bodyParser.json({ limit: "50mb" }));
-// app.use(bodyParser.urlencoded({ limit: "20mb", extended: true }));
-app.use(express.json({ limit: '5mb' }));
-app.use(express.urlencoded({ extended: true }));
-// app.use(Limiter);
-
-// sanitise the inputs
-app.use(MongoSanitizer());
-// app.use(Sanitizer) // check object validity again before activating
-
-// save the origins in a log file
-app.use((req, res, next) => {
-    if (req.originalUrl.includes('/health-check')) return next()
-    const origin = req.get('origin') || 'Unknown Origin';
-    const logMessage = `${new Date().toISOString()} - Origin: ${origin} - Method: ${req.method
-        } - URL: ${req.originalUrl} - IPAddress: ${req.ip}\n`;
-
-    fs.appendFile('logs/request-log.txt', logMessage, (err) => {
-        if (err) {
-            console.error('Failed to write to log file:', err);
-            next();
-        }
-    });
-
-    next();
-});
-
-
-// endPoints :::: V1 API
-app.use('/api/v1', authRoute);
-app.use('/api/v1', paymentRoute);
-app.use('/api/v1', userRoute);
-app.use('/api/v1', webhookRoute);
-app.use('/api/v1', productRoute);
-app.use('/api/v1', activityRoute);
-app.use('/api/v1', deliveryRoute);
-app.use('/api/v1', plansRoute);
-// app.use('/api/v1', preferenceRoute);
-// app.use('/api/v1', agentRoutes);
-
-// health check service
-app.use('/api/v1/health-check', (req, res) => { res.sendStatus(200) });
-
-// dev check endpoints
-app.use('/up', (req, res) => {
-    res.send(`Up - ${new Date().toISOString()}`);
-});
-
-// PROXY SERVER ENDPOINT
-app.all('/proxy32', async (req, res) => {
-    try {
-        // You can pass the target URL as a query param or header
-        const targetUrl = req.query.url || req.headers['x-target-url'];
-        if (!targetUrl) {
-            return res.status(400).send({ error: 'Missing target URL. Provide ?url= or x-target-url header.' });
-        }
-
-        // Forward the request using axios
-        const response = await axios({
-            method: req.method,
-            url: targetUrl,
-            headers: {
-                ...req.headers,
-                host: undefined, // don't forward host header
-            },
-            data: req.body,
-            params: req.query
-        });
-
-        res.status(200).set(response.headers).send(response.data);
-    } catch (err) {
-        const status = err.response?.status || 500;
-        res.status(status).send({
-            error: err.message,
-            response: err.response?.data || null
-        });
-    }
-});
-
-// app.all('/proxy', async (req, res) => {
-//     try {
-//         const targetUrl = req.query.url || req.headers['x-target-url'];
-//         console.log({ targetUrl })
-//         if (!targetUrl) {
-//             return res.status(400).json({ error: 'Missing target URL. Provide ?url= or x-target-url header.' });
-//         }
-
-//         const { body, headers, method, query } = req
-
-//         console.log({ body, headers, method, query })
-
-//         // Stringify the body if it's an object (for POST/PUT/PATCH requests)
-//         let requestBody = req.body;
-//         if (requestBody && typeof requestBody === 'object' && !Buffer.isBuffer(requestBody)) {
-//             requestBody = JSON.stringify(requestBody);
-//         }
-
-//         const response = await got(targetUrl, {
-//             method: req.method,
-//             headers: {
-//                 ...req.headers,
-//                 host: undefined, // don't forward host header
-//             },
-//             searchParams: req.query,
-//             body: req.method !== 'GET' && req.method !== 'HEAD' ? requestBody : undefined,
-//             throwHttpErrors: false // don't throw for 4xx/5xx, we want to forward it
-//         });
-
-//         console.log("------------------------------------------\n------------------------------------\n------------------------------------\n")
-//         console.log(response.body)
-
-//         res.status(response.statusCode)
-//             .set(response.headers)
-//             .json(response.body);
-
-//     } catch (error) {
-//         console.error('Proxy error:', error.message);
-//         res.status(500).send({
-//             error: 'Failed to proxy request',
-//             message: error.message
-//         });
-//     }
-// });
-
-// handle thrown errors 
-app.use(midErrorHandler);
-
-// START SERVER // START SERVER // START SERVER
-app.listen(PORT, allSource, () => {
-    console.log(`Server is running at http://localhost:${PORT}`);
-    const cron = new CronManager()
-    cron.everyDay(async () => {
-        await monitor.checkAndExpireTrialPlans()
-        // await monitor.checkVendorPlanState()
-    })
-});
-
-
-// START SSL SERVER // START SSL SERVER // START SSL SERVER
-// ssl options settings
-// const options = {
-//     key: fs.readFileSync('./ssl/cert.key'),
-//     cert: fs.readFileSync('./ssl/cert.crt'),
-// };
-
-// const server = https.createServer(options, app).listen(PORT, () => {
-//     console.log(`🔒 Server 🗝️ is running at https://localhost:${PORT}`);
-// });
-
-// Log memory usage every 10 seconds
-// setInterval(() => {
-//     console.log('MEMERY DIAGONATION START');
-//     console.log('MEMERY DIAGONATION START');
-//     const memoryUsage = process.memoryUsage();
-//     console.log('Memory Usage:');
-//     console.log(`RSS: ${(memoryUsage.rss / 1024 / 1024).toFixed(2)} MB`); // Resident Set Size
-//     console.log(`Heap Total: ${(memoryUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`);
-//     console.log(`Heap Used: ${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
-//     console.log(`External: ${(memoryUsage.external / 1024 / 1024).toFixed(2)} MB`);
-//     console.log('MEMERY DIAGONATION END');
-//     console.log('MEMERY DIAGONATION END');
-// }, 10000); // Log every 10 seconds
+import express from 'express';
+import dotenv from 'dotenv';
+import cookieParser from 'cookie-parser';
+import cors from 'cors';
+import helmet from 'helmet';
+import fs from 'fs';
+import https from 'https';
+import path from 'path';
+import dns from 'dns/promises';
+import net from 'net';
+// import bodyParser from 'body-parser';
+import Limiter from './middlewares/limiter.midware.js';
+import errorHandler from './managers/error.manager.js';
+import exRate from './managers/currency.manager.js';
+import { MongoSanitizer, Sanitizer } from './middlewares/sanitisers.midware.js';
+import { authRoute } from './routes/auth.route.js';
+import { paymentRoute } from './routes/payment.route.js';
+import { userRoute } from './routes/user.route.js';
+import midErrorHandler from "./middlewares/error.midware.js";
+import { webhookRoute } from "./routes/webhook.route.js";
+import redisClient from "./managers/redis.manager.js";
+import { productRoute } from "./routes/product.route.js";
+import { activityRoute } from "./routes/activity.route.js";
+import { deliveryRoute } from "./routes/delivery.route.js";
+import { plansRoute } from "./routes/plans.route.js";
+import { appInfo } from "./constants/utils.constant.js";
+import { CronManager } from "./managers/cron.manager.js";
+import monitor from "./managers/monitor.manager.js";
+import axios from "axios";
+
+dotenv.config();
+
+const app = express();
+const PORT = appInfo.port || 8900;
+const version = appInfo.version || 'v1'
+const allSource = appInfo.client_ip;
+const allowedOrigins = [appInfo.client_url];
+
+
+// HANDLE ERROR // HANDLE ERROR // HANDLE ERROR
+// handle uncaught async exceptions
+process.on('unhandledRejection', (err) => {
+    console.log('REJECTION_ERROR : ' + err.message);
+    errorHandler.logErrorsToFile(err);
+});
+
+// handle uncaught sync exceptions
+process.on('uncaughtException', (err) => {
+    console.log('EXCEPTION_ERROR : ' + err.message);
+    errorHandler.logErrorsToFile(err);
+    // server.close(() => {
+    //     process.exit(1);
+    // });
+});
+
+process.on('SIGTERM', () => {
+    redisClient.quit().then(() => process.exit(0));
+});
+
+app.use(cookieParser());
+app.use(helmet());
+app.use(
+    cors({
+        // origin: [process.env.CLIENT_URL],
+        origin: function (origin, callback) {
+            // Allow requests with no origin (like mobile apps, curl requests)
+            if (!origin) return callback(null, true);
+            if (allowedOrigins.indexOf(origin) === -1) {
+                const msg =
+                    'The CORS policy for this site does not allow access from the specified Origin.';
+                return callback(new Error(msg), false);
+            }
+            return callback(null, true);
+        },
+        credentials: true,
+        allowedHeaders: [
+            'Origin',
+            'X-Requested-With',
+            'Content-Type',
+            'Authorization',
+            'Content-Length',
+            'Set-Cookie'
+        ],
+        exposedHeaders: ['token'],
+        methods: 'GET, POST, PUT, DELETE, PATCH',
+    })
+);
+// app.use(bodyParser.json({ limit: "50mb" }));
+// app.use(bodyParser.urlencoded({ limit: "20mb", extended: true }));
+app.use(express.json({ limit: '5mb' }));
+app.use(express.urlencoded({ extended: true }));
+app.use(Limiter);
+
+// sanitise the inputs
+app.use(MongoSanitizer());
+// app.use(Sanitizer) // check object validity again before activating
+
+// save the origins in a log file
+app.use((req, res, next) => {
+    if (req.originalUrl.includes('/health-check')) return next()
+    const origin = req.get('origin') || 'Unknown Origin';
+    const logMessage = `${new Date().toISOString()} - Origin: ${origin} - Method: ${req.method
+        } - URL: ${req.originalUrl} - IPAddress: ${req.ip}\n`;
+
+    fs.appendFile('logs/request-log.txt', logMessage, (err) => {
+        if (err) {
+            console.error('Failed to write to log file:', err);
+            next();
+        }
+    });
+
+    next();
+});
+
+
+// endPoints :::: V1 API
+app.use('/api/v1', authRoute);
+app.use('/api/v1', paymentRoute);
+app.use('/api/v1', userRoute);
+app.use('/api/v1', webhookRoute);
+app.use('/api/v1', productRoute);
+app.use('/api/v1', activityRoute);
+app.use('/api/v1', deliveryRoute);
+app.use('/api/v1', plansRoute);
+// app.use('/api/v1', preferenceRoute);
+// app.use('/api/v1', agentRoutes);
+
+// health check service
+app.use('/api/v1/health-check', (req, res) => { res.sendStatus(200) });
+
+// dev check endpoints
+app.use('/up', (req, res) => {
+    res.send(`Up - ${new Date().toISOString()}`);
+});
+
+// PROXY SERVER ENDPOINT
+app.all('/proxy32', async (req, res) => {
+    try {
+        const rawUrl = req.query.url || req.headers['x-target-url'];
+        if (!rawUrl) {
+            return res.status(400).send({ error: 'Missing target URL. Provide ?url= or x-target-url header.' });
+        }
+
+        let urlObj;
+        try {
+            urlObj = new URL(rawUrl);
+        } catch (_) {
+            return res.status(400).send({ error: 'Invalid target URL.' });
+        }
+
+        // Only allow HTTP/HTTPS
+        if (!['http:', 'https:'].includes(urlObj.protocol)) {
+            return res.status(400).send({ error: 'Unsupported URL protocol.' });
+        }
+
+        // Optional allowlist via env (comma-separated domains)
+        const allowedHostsEnv = process.env.PROXY_ALLOWED_HOSTS || '';
+        const allowedHosts = allowedHostsEnv
+            .split(',')
+            .map((h) => h.trim())
+            .filter(Boolean);
+
+        // Also optionally allow the configured client domain
+        const clientDomain = process.env.CLIENT_DOMAIN || process.env.CLIENT_DOMAIN_PROD;
+        if (clientDomain && !allowedHosts.includes(clientDomain)) {
+            allowedHosts.push(clientDomain);
+        }
+
+        // Block SSRF to private/internal addresses
+        const isPrivateIp = (ip) => {
+            if (!ip) return true;
+            // IPv6 loopback or link-local/private ranges
+            if (ip === '::1' || ip.startsWith('fe80:') || ip.startsWith('fc') || ip.startsWith('fd')) return true;
+            // IPv4 checks
+            const parts = ip.split('.').map((p) => parseInt(p, 10));
+            if (parts.length === 4) {
+                const [a, b] = parts;
+                if (a === 10) return true; // 10.0.0.0/8
+                if (a === 127) return true; // 127.0.0.0/8
+                if (a === 0) return true;   // 0.0.0.0/8
+                if (a === 169 && b === 254) return true; // 169.254.0.0/16
+                if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
+                if (a === 192 && b === 168) return true; // 192.168.0.0/16
+            }
+            return false;
+        };
+
+        const hostname = urlObj.hostname;
+        // If hostname is an IP, validate directly; else resolve and validate all
+        const validateHostname = async () => {
+            if (net.isIP(hostname)) {
+                if (isPrivateIp(hostname)) throw new Error('Target resolves to a private IP (blocked).');
+                return;
+            }
+            const records = await dns.lookup(hostname, { all: true });
+            if (!records || !records.length) throw new Error('DNS resolution failed.');
+            for (const rec of records) {
+                if (isPrivateIp(rec.address)) {
+                    throw new Error('Target resolves to a private IP (blocked).');
+                }
+            }
+        };
+
+        await validateHostname();
+
+        // If allowlist provided, enforce it (suffix match to allow subdomains)
+        if (allowedHosts.length) {
+            const isAllowed = allowedHosts.some((host) =>
+                hostname === host || hostname.endsWith(`.${host}`)
+            );
+            if (!isAllowed) {
+                return res.status(403).send({ error: 'Target host is not in the allowlist.' });
+            }
+        }
+
+        // Build sanitized headers: do not forward cookies/authorization or control headers
+        const incoming = req.headers || {};
+        const forwardHeaders = {};
+        const pick = (name) => {
+            const val = incoming[name];
+            if (val) forwardHeaders[name] = val;
+        };
+        pick('accept');
+        pick('accept-encoding');
+        pick('content-type');
+        pick('user-agent');
+
+        // Do not leak sensitive headers
+        delete forwardHeaders['authorization'];
+        delete forwardHeaders['cookie'];
+        delete forwardHeaders['host'];
+        delete forwardHeaders['x-target-url'];
+
+        // Do not forward our own control query (?url) to the upstream
+        const { url: _omit, ...restQuery } = req.query || {};
+
+        const response = await axios({
+            method: req.method,
+            url: urlObj.toString(),
+            headers: forwardHeaders,
+            data: req.body,
+            params: restQuery,
+            timeout: 10000,
+            maxContentLength: 2 * 1024 * 1024, // 2 MB
+            maxBodyLength: 2 * 1024 * 1024,
+            validateStatus: () => true,
+        });
+
+        // Only forward safe response headers
+        const safeResponseHeaders = {};
+        if (response.headers && response.headers['content-type']) {
+            safeResponseHeaders['content-type'] = response.headers['content-type'];
+        }
+
+        res.status(response.status || 200).set(safeResponseHeaders).send(response.data);
+    } catch (err) {
+        const status = err.response?.status || 400;
+        res.status(status).send({
+            error: err.message,
+        });
+    }
+});
+
+// app.all('/proxy', async (req, res) => {
+//     try {
+//         const targetUrl = req.query.url || req.headers['x-target-url'];
+//         console.log({ targetUrl })
+//         if (!targetUrl) {
+//             return res.status(400).json({ error: 'Missing target URL. Provide ?url= or x-target-url header.' });
+//         }
+
+//         const { body, headers, method, query } = req
+
+//         console.log({ body, headers, method, query })
+
+//         // Stringify the body if it's an object (for POST/PUT/PATCH requests)
+//         let requestBody = req.body;
+//         if (requestBody && typeof requestBody === 'object' && !Buffer.isBuffer(requestBody)) {
+//             requestBody = JSON.stringify(requestBody);
+//         }
+
+//         const response = await got(targetUrl, {
+//             method: req.method,
+//             headers: {
+//                 ...req.headers,
+//                 host: undefined, // don't forward host header
+//             },
+//             searchParams: req.query,
+//             body: req.method !== 'GET' && req.method !== 'HEAD' ? requestBody : undefined,
+//             throwHttpErrors: false // don't throw for 4xx/5xx, we want to forward it
+//         });
+
+//         console.log("------------------------------------------\n------------------------------------\n------------------------------------\n")
+//         console.log(response.body)
+
+//         res.status(response.statusCode)
+//             .set(response.headers)
+//             .json(response.body);
+
+//     } catch (error) {
+//         console.error('Proxy error:', error.message);
+//         res.status(500).send({
+//             error: 'Failed to proxy request',
+//             message: error.message
+//         });
+//     }
+// });
+
+// handle thrown errors 
+app.use(midErrorHandler);
+
+// START SERVER // START SERVER // START SERVER
+app.listen(PORT, allSource, () => {
+    console.log(`Server is running at http://localhost:${PORT}`);
+    const cron = new CronManager()
+    cron.everyDay(async () => {
+        await monitor.checkAndExpireTrialPlans()
+        // await monitor.checkVendorPlanState()
+    })
+});
+
+
+// START SSL SERVER // START SSL SERVER // START SSL SERVER
+// ssl options settings
+// const options = {
+//     key: fs.readFileSync('./ssl/cert.key'),
+//     cert: fs.readFileSync('./ssl/cert.crt'),
+// };
+
+// const server = https.createServer(options, app).listen(PORT, () => {
+//     console.log(`🔒 Server 🗝️ is running at https://localhost:${PORT}`);
+// });
+
+// Log memory usage every 10 seconds
+// setInterval(() => {
+//     console.log('MEMERY DIAGONATION START');
+//     console.log('MEMERY DIAGONATION START');
+//     const memoryUsage = process.memoryUsage();
+//     console.log('Memory Usage:');
+//     console.log(`RSS: ${(memoryUsage.rss / 1024 / 1024).toFixed(2)} MB`); // Resident Set Size
+//     console.log(`Heap Total: ${(memoryUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`);
+//     console.log(`Heap Used: ${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
+//     console.log(`External: ${(memoryUsage.external / 1024 / 1024).toFixed(2)} MB`);
+//     console.log('MEMERY DIAGONATION END');
+//     console.log('MEMERY DIAGONATION END');
+// }, 10000); // Log every 10 seconds