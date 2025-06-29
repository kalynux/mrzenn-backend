import mongoose from "mongoose";
import { NOTIFICATION_TYPE, PLAN_STATUS, PLAN_TYPE, ROLE, TRIAL_DURATION } from "../constants/db.constant.js";
import Plans from "../models/plans.model.js";
import Products from "../models/products.model.js";
import VendorsPlan from "../models/vendors_plan.model.js";
import { WhatsappService } from "../services/whatsapp.service.js";
import { formatMessage, notificationMessage, textMessage } from "../services/message.service.js";
import { appInfo } from "../constants/utils.constant.js";
import { UserService } from "../services/user.service.js";

class Monitor {
    constructor() {
        this.wa = new WhatsappService()
        this.userService = new UserService()
    }

    // async checkVendorPlanStates() {
    //     const now = new Date();

    //     // Step 1: Mark overdue plans as expired (non-AUTO only)
    //     const expiredPlans = await VendorsPlan.find({
    //         plan_type: { $ne: 'AUTO' },
    //         end_date: { $lte: now },
    //         status: { $ne: PLAN_STATUS.EXPIRED },
    //         availability: true
    //     }).lean();

    //     if (expiredPlans.length > 0) {
    //         // Update plans to expired
    //         await VendorsPlan.updateMany(
    //             { _id: { $in: expiredPlans.map(p => p._id) } },
    //             { $set: { status: PLAN_STATUS.EXPIRED } }
    //         );

    //         // Step 2: Mark grace-period plans as unavailable after 3 days
    //         const cutoff = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    //         const gracePeriodPlans = expiredPlans.filter(
    //             p => p.end_date <= cutoff
    //         );

    //         if (gracePeriodPlans.length > 0) {
    //             console.log('IN MONITOR PLAN TO UPDATE PLAN TO UNAVAILABLE')
    //             await VendorsPlan.updateMany(
    //                 { _id: { $in: gracePeriodPlans.map(p => p._id) } },
    //                 { $set: { availability: false } }
    //             );

    //             // Step 3: Deactivate products for unavailable plans
    //             await Products.updateMany(
    //                 { vendorId: { $in: gracePeriodPlans.map(p => p.vendorId) } },
    //                 { $set: { isActive: false, isAvailable: false } }
    //             );
    //         }
    //     }

    //     // Step 4: Reset conversations for active plans (non-AUTO)
    //     await VendorsPlan.updateMany(
    //         {
    //             plan_type: { $ne: 'AUTO' },
    //             end_date: { $gt: now },
    //             status: { $ne: PLAN_STATUS.EXPIRED },
    //             availability: true
    //         },
    //         { $set: { conversations: 0 } }
    //     );
    // }

    async checkVendorPlanState() {
        const session = await mongoose.startSession();

        try {
            await session.withTransaction(async () => {
                const now = new Date();
                const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

                console.log(`Starting vendor plan state check at: ${now.toISOString()}`);

                const summary = {
                    timestamp: now.toISOString(),
                    expiredPlans: 0,
                    unavailablePlans: 0,
                    deactivatedProducts: 0,
                    notificationsSent: 0,
                    notificationsSentForExpiredPlans: 0,
                    conversationsReset: 0
                };

                // Step 1: Handle expired plans (non-AUTO only)
                const expiredPlans = await VendorsPlan.find({
                    plan_type: { $ne: PLAN_TYPE.AUTO },
                    end_date: { $lte: now },
                    status: { $ne: PLAN_STATUS.EXPIRED },
                    availability: true
                }).populate('vendorId').populate('planId').session(session);

                if (expiredPlans.length > 0) {
                    console.log(`Found ${expiredPlans.length} expired plans`);

                    // Mark plans as expired
                    const expiredUpdateResult = await VendorsPlan.updateMany(
                        { _id: { $in: expiredPlans.map(p => p._id) } },
                        { $set: { status: PLAN_STATUS.EXPIRED, availability: false } },
                        { session }
                    );

                    summary.expiredPlans = expiredUpdateResult.modifiedCount;
                    console.log(`Marked ${summary.expiredPlans} plans as expired`);

                    const productUpdateResult = await Products.updateMany(
                        {
                            vendorId: { $in: expiredUpdateResult.map(p => p.vendorId) },
                            isActive: true,
                        },
                        { $set: { isActive: false } },
                        { session }
                    );

                    console.log(`Found ${expiredPlans.length} plans requiring expiration alert`);

                    // Send notifications and update notified field
                    const notificationPromises = expiredPlans.map(async (plan) => {
                        try {
                            // Send notification to vendor
                            await this.sendNotification(plan, true);

                            // Mark as notified
                            await VendorsPlan.updateOne(
                                { _id: plan._id },
                                { $inc: { notified: 1 } },
                                { session }
                            );

                            return true;
                        } catch (error) {
                            console.error(`Failed to notify vendor ${plan.vendorId._id}:`, error);
                            return false;
                        }
                    });

                    const notificationResults = await Promise.allSettled(notificationPromises);
                    summary.notificationsSentForExpiredPlans = notificationResults.filter(
                        result => result.status === 'fulfilled' && result.value === true
                    ).length;

                    console.log(`Sent ${summary.notificationsSentForExpiredPlans} expiration alert`);
                    summary.deactivatedProducts = productUpdateResult.modifiedCount;
                    console.log(`Deactivated ${summary.deactivatedProducts} products`);
                }

                // Step 4: Send expiration warnings for plans expiring in 3 days (one-time notification)
                const plansToNotify = await VendorsPlan.find({
                    plan_type: { $ne: PLAN_TYPE.AUTO },
                    end_date: {
                        $gte: now,
                        $lte: threeDaysFromNow
                    },
                    status: { $in: [PLAN_STATUS.ACTIVE, PLAN_STATUS.TRIAL] },
                    availability: true,
                    notified: { $lt: 1 } // Only notify once
                }).populate('vendorId').populate('planId').session(session);

                if (plansToNotify.length > 0) {
                    console.log(`Found ${plansToNotify.length} plans requiring expiration notification`);

                    // Send notifications and update notified field
                    const notificationPromises = plansToNotify.map(async (plan) => {
                        try {
                            // Send notification to vendor
                            await this.sendNotification(plan);

                            // Mark as notified
                            await VendorsPlan.updateOne(
                                { _id: plan._id },
                                { $inc: { notified: 1 } },
                                { session }
                            );

                            return true;
                        } catch (error) {
                            console.error(`Failed to notify vendor ${plan.vendorId._id}:`, error);
                            return false;
                        }
                    });

                    const notificationResults = await Promise.allSettled(notificationPromises);
                    summary.notificationsSent = notificationResults.filter(
                        result => result.status === 'fulfilled' && result.value === true
                    ).length;

                    console.log(`Sent ${summary.notificationsSent} expiration notifications`);
                }

                // Step 5: Reset conversations for active non-AUTO plans
                const conversationResetResult = await VendorsPlan.updateMany(
                    {
                        plan_type: { $ne: PLAN_TYPE.AUTO },
                        end_date: { $gt: now },
                        status: { $ne: PLAN_STATUS.EXPIRED },
                        availability: true,
                        conversations: { $gt: 0 } // Only reset if there are conversations to reset
                    },
                    { $set: { conversations: 0 } },
                    { session }
                );

                summary.conversationsReset = conversationResetResult.modifiedCount;
                console.log(`Reset conversations for ${summary.conversationsReset} active plans`);

                console.log('Plan state check completed successfully:', summary);
                // return summary;
            });

        } catch (error) {
            console.error('Error during vendor plan state check:', error);
            throw error;
        } finally {
            console.log('closing session PLan')
            await session.endSession().catch(e => console.error('Error closing session:', e));
        }
    }

    async sendNotification(plan, expired = false) {
        const canSendToVendor = await this.wa.isWithin24hrWindow(plan.vendorId.whatsapp.replace('+', ''))

        const url = new URL(`${appInfo.client_url}/#pricing`);
        url.searchParams.set('planId', plan.planId._id);
        const text = notificationMessage[expired ? NOTIFICATION_TYPE.PLAN_EXPIRED : NOTIFICATION_TYPE.PLAN_WILL_EXPIRED]

        if (canSendToVendor) {
            // send whatsapp message to vendor
            const message = {
                type: 'cta_url',
                header: { type: 'text', text: text.subject[plan.vendorId.language] },
                message: text.message[plan.vendorId.language].replace('{{name}}', plan.vendorId.name).replace('{{plan_type}}', plan.planId.name),
                cta_url: {
                    name: 'cta_url',
                    parameters: {
                        display_text: textMessage.renew_plan_btn[plan.vendorId.language],
                        url: url.toString()
                    }
                }
            }
            await this.wa.sendMessage(plan.vendorId.whatsapp.replace('+', ''), formatMessage(message, 'interactive'))
        } else {
            const message = `${text.message[plan.vendorId.language].replace('{{name}}', plan.vendorId.name).replace('{{plan_type}}', plan.planId.name)}\n\n${url.toString()}`
            await this.userService.notifyVendor({ message, vendors: [{ vendorId: plan.vendorId._id, role: ROLE.VENDOR }] })
        }
    }

    async checkAndExpireTrialPlans() {
        const session = await mongoose.startSession();

        try {
            await session.withTransaction(async () => {
                const currentDate = new Date();

                console.log(`Starting trial expiration check at: ${currentDate.toISOString()}`);

                // Step 1: Find all TRIAL plans that have expired
                const expiredTrialPlans = await VendorsPlan.find({
                    status: PLAN_STATUS.TRIAL,
                    availability: true, // Only check plans that are still available
                    $or: [
                        // Method 1: Check end_date (your original approach)
                        {
                            end_date: { $exists: true, $lt: currentDate }
                        },
                        // Method 2: Check start_date + trial duration for plans without end_date
                        {
                            end_date: { $exists: false },
                            start_date: { $exists: true, $lt: new Date(currentDate - Number(TRIAL_DURATION)) }
                        },
                        // Method 3: Double validation - both start and end date checks
                        {
                            start_date: { $exists: true, $lt: new Date(currentDate - Number(TRIAL_DURATION)) },
                            end_date: { $exists: true, $lt: currentDate }
                        }
                    ]
                }).populate('vendorId').populate('planId').session(session);

                if (expiredTrialPlans.length === 0) {
                    console.log('No expired trial plans found.');
                    return;
                }

                console.log(`Found ${expiredTrialPlans.length} expired trial plans`);

                // Step 2: Update expired trial plans
                const expiredPlanIds = expiredTrialPlans.map(plan => plan._id);
                const expiredVendorIds = expiredTrialPlans.map(plan => plan.vendorId._id);

                const planUpdateResult = await VendorsPlan.updateMany(
                    { _id: { $in: expiredPlanIds } },
                    {
                        $set: {
                            status: PLAN_STATUS.EXPIRED,
                            availability: false
                        }
                    },
                    { session }
                );

                console.log(`Updated ${planUpdateResult.modifiedCount} expired trial plans`);


                console.log(`Found ${expiredTrialPlans.length} plans requiring expiration alert`);

                // Send notifications and update notified field
                const notificationPromises = expiredTrialPlans.map(async (plan) => {
                    try {
                        // Send notification to vendor
                        await this.sendNotification(plan, true);

                        // Mark as notified
                        await VendorsPlan.updateOne(
                            { _id: plan._id },
                            { $inc: { notified: 1 } },
                            { session }
                        );

                        return true;
                    } catch (error) {
                        console.error(`Failed to notify vendor ${plan.vendorId._id}:`, error);
                        return false;
                    }
                });

                const notificationResults = await Promise.allSettled(notificationPromises);
                const msgToLog = notificationResults.filter(
                    result => result.status === 'fulfilled' && result.value === true
                ).length;

                console.log(`Sent ${msgToLog} expiration alert`);



                // Step 3: Find and deactivate products for vendors with expired plans
                const productsToDeactivate = await Products.find({
                    vendorId: { $in: expiredVendorIds },
                    isActive: true // Only update currently active products
                }).session(session);

                if (productsToDeactivate.length > 0) {
                    const productUpdateResult = await Products.updateMany(
                        {
                            vendorId: { $in: expiredVendorIds },
                            isActive: true
                        },
                        {
                            $set: {
                                isActive: false
                            }
                        },
                        { session }
                    );

                    console.log(`Deactivated ${productUpdateResult.modifiedCount} products for vendors with expired trial plans`);

                    // Log details of affected vendors and products
                    const affectedVendorProducts = {};
                    productsToDeactivate.forEach(product => {
                        if (!affectedVendorProducts[product.vendorId]) {
                            affectedVendorProducts[product.vendorId] = [];
                        }
                        affectedVendorProducts[product.vendorId].push({
                            productId: product._id,
                            productName: product.name,
                            productCode: product.product_code
                        });
                    });

                    console.log('Affected vendors and their products:', JSON.stringify(affectedVendorProducts, null, 2));
                } else {
                    console.log('No products found to deactivate');
                }

                // Step 4: Log summary
                const summary = {
                    timestamp: currentDate.toISOString(),
                    expiredTrialPlans: expiredTrialPlans.length,
                    updatedPlans: planUpdateResult.modifiedCount,
                    deactivatedProducts: productsToDeactivate.length,
                    affectedVendors: expiredVendorIds.length
                };

                console.log('Trial expiration check completed successfully:', summary);

                // return summary;
            });

        } catch (error) {
            console.error('Error during trial expiration check:', error);
            throw error;
        } finally {
            console.log('closing session')
            await session.endSession();
        }
    }
}

const monitor = new Monitor()
export default monitor