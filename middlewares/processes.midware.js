import Queue from "bull";
import DBManager from "../managers/db.manager.js";
import { COLLECTION, ORDER_STATUS } from "../constants/db.constant.js";

export const resetAgentProcessor = (req, res, next) => {
    const resetAgentQueue = new Queue('resetAgent', 'redis://127.0.0.1:6379');
    const db = new DBManager();

    resetAgentQueue.process(async (job) => {
        try {
            const { orderId } = job.data;
            console.log(`Processing reset agent job for order ${orderId}`);

            // Your reset agent logic here
            const { data: orderData, status } = await db.getOne({
                modelName: COLLECTION.ORDERS,
                filters: { _id: orderId },
                restrictions: { status: 1 },
            });

            if (status === 'error' || !orderData) {
                throw new Error(`Failed to fetch order: ${orderData}`);
            }

            if (orderData && [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING].includes(orderData.status)) {
                // Reset the agentId and agentAssignedAt
                await db.updateOne({
                    modelName: COLLECTION.ORDERS,
                    filters: { _id: orderId },
                    updateData: {
                        $set: {
                            agentId: null,
                            agentCheckId: null
                        }
                    },
                });
                // send notification to assistant about order not assigned after setting up biderection communication with websocket

                console.log(`Agent ID reset for order ${orderId} because status was not updated after timeout`);
            }

            return { success: true };
        } catch (error) {
            console.error(`Error processing job:`, error);
            throw error;
        }
    });
    next();
}