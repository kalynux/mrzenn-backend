// import { WebSocketServer } from "ws";
// import { v4 as uuid } from "uuid";

class WebSocketManager {
    constructor(server) {
        this.server = server;
        this.wss = new WebSocketServer({ noServer: true });
        this.pendingConnections = new Map(); // Track connections awaiting WebSocket
        this.activeConnections = new Map();  // Active WebSocket connections

        this.setupUpgradeHandler();
    }

    setupUpgradeHandler() {
        this.server.on('upgrade', (request, socket, head) => {
            const pathname = request.url;

            if (pathname.startsWith('/ws/')) {
                this.wss.handleUpgrade(request, socket, head, (ws) => {
                    this.wss.emit('connection', ws, request);
                });
            } else {
                socket.destroy();
            }
        });

        this.wss.on('connection', (ws, req) => {
            ws.on('message', (message) => {
                try {
                    const { connectionId } = JSON.parse(message);
                    if (this.pendingConnections.has(connectionId)) {
                        // Move from pending to active
                        this.activeConnections.set(connectionId, ws);
                        this.pendingConnections.delete(connectionId);

                        ws.connectionId = connectionId;
                        ws.send(JSON.stringify({
                            type: 'connection_established',
                            connectionId
                        }));
                    }
                } catch (e) {
                    console.error('Invalid connection message', e);
                }
            });

            ws.on('close', () => {
                if (ws.connectionId) {
                    this.activeConnections.delete(ws.connectionId);
                }
            });
        });
    }

    createConnection() {
        const connectionId = uuid();
        this.pendingConnections.set(connectionId, null); // Reserve ID

        return {
            connectionId,
            send: (message) => {
                const ws = this.activeConnections.get(connectionId);
                if (ws) {
                    ws.send(JSON.stringify(message));
                } else {
                    // Queue message if WebSocket isn't connected yet
                    setTimeout(() => ws.send(connectionId, message), 100);
                }
            },
            close: () => {
                const ws = this.activeConnections.get(connectionId);
                if (ws) ws.close();
                this.activeConnections.delete(connectionId);
                this.pendingConnections.delete(connectionId);
            }
        };
    }
}

// Create a map to store WebSocket servers per route
const routeWssMap = new Map();


function createWebSocketRoute(server, routePath) {
    const wss = new WebSocketServer({ noServer: true });
    routeWssMap.set(routePath, wss);

    // Store active connections for this route
    const connections = new Set();
    console.log('INIT THE WEB SOCKET CONNECTION')

    wss.on('connection', (ws, req) => {
        console.log('Requeqt from soket connection', req)
        console.log(`New connection on ${JSON.stringify(ws, null, 2)}`);
        connections.add(ws);

        ws.on('message', (message) => {
            console.log('WEbSCOKEt RESPONSE', message)
            console.log(`Received on ${routePath}: ${message}`);
            // Echo back or process message
            ws.send(JSON.stringify({
                type: 'test',
                body: `Hey! Connected on ${routePath}`,
            }));
        });

        ws.on('close', () => {
            console.log(`Connection closed on ${routePath}`);
            connections.delete(ws);
        });
    });

    server.once('upgrade', (request, socket, head) => {
        console.log('WEB_REQUEST', request)
        if (request.url === routePath) {
            wss.handleUpgrade(request, socket, head, (ws) => {
                wss.emit('connection', ws, request);
            });
        } else {
            socket.destroy();
        }
    });

    // Return middleware function
    return (req, res, next) => {
        next();
    };
}

function closeWebSocketRoute(routePath) {
    return (req, res, next) => {
        const wss = routeWssMap.get(routePath);
        if (wss) {
            wss.clients.forEach(client => {
                if (client.readyState === WebSocket.OPEN) {
                    client.close(1000, 'Route connection closed');
                }
            });
            res.json({ message: `WebSocket connections for ${routePath} closed` });
        } else {
            res.status(404).json({ error: 'WebSocket route not found' });
        }
    };
}