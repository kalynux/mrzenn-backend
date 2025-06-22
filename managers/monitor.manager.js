import { PLAN_STATUS } from "../constants/db.constant";
import Plans from "../models/plans.model";
import Products from "../models/products.model";
import VendorsPlan from "../models/vendors_plan.model";

export class Monitor {
    constructor() { }

    async checkVendorPlanState() {
        const now = new Date();

        // Step 1: Mark overdue plans as expired (non-AUTO only)
        const expiredPlans = await VendorsPlan.find({
            plan_type: { $ne: 'AUTO' },
            end_date: { $lte: now },
            status: { $ne: PLAN_STATUS.EXPIRED },
            availability: true
        }).lean();

        if (expiredPlans.length > 0) {
            // Update plans to expired
            await VendorsPlan.updateMany(
                { _id: { $in: expiredPlans.map(p => p._id) } },
                { $set: { status: PLAN_STATUS.EXPIRED } }
            );

            // Step 2: Mark grace-period plans as unavailable after 3 days
            const cutoff = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
            const gracePeriodPlans = expiredPlans.filter(
                p => p.end_date <= cutoff
            );

            if (gracePeriodPlans.length > 0) {
                console.log('IN MONITOR PLAN TO UPDATE PLAN TO UNAVAILABLE')
                await VendorsPlan.updateMany(
                    { _id: { $in: gracePeriodPlans.map(p => p._id) } },
                    { $set: { availability: false } }
                );

                // Step 3: Deactivate products for unavailable plans
                await Products.updateMany(
                    { vendorId: { $in: gracePeriodPlans.map(p => p.vendorId) } },
                    { $set: { isActive: false, isAvailable: false } }
                );
            }
        }

        // Step 4: Reset conversations for active plans (non-AUTO)
        await VendorsPlan.updateMany(
            {
                plan_type: { $ne: 'AUTO' },
                end_date: { $gt: now },
                status: { $ne: PLAN_STATUS.EXPIRED },
                availability: true
            },
            { $set: { conversations: 0 } }
        );
    }

    async checkVendorPlan() {
        const now = new Date();

        // Step 1: Get all plan with status of WARNING and notified is less than 2 
        const warnedPlans = await VendorsPlan.find({
            plan_type: 'AUTO',
            status: PLAN_STATUS.WARNING,
            notified: { $lt: 2 },
            availability: true
        }).lean();

        if (warnedPlans.length > 0) {
            // notify the vendor
            
        }

    }
}