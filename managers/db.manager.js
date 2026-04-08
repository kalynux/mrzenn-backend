import mongoose from "mongoose";
import dbConnection from '../config/dbConfigs/connect.mongo.js';
import DeliveryAgent from "../models/deliveryAgent.model.js";
import PaymentTransactions from "../models/payments.model.js";
import Rating from "../models/rating.model.js";
import Utility from '../utils/util.js';
import errorHandler from './error.manager.js';
import Products from "../models/products.model.js";
import Customers from "../models/customers.model.js";
import Vendors from "../models/vendors.model.js";
import VendorsPlan from "../models/vendors_plan.model.js";
import Plans from "../models/plans.model.js";
import Activity from "../models/activity.model.js";
import DeliveryLogs from "../models/deliveryLogs.model.js";
import Notifications from "../models/notification.model.js";
import Products_v1 from "../models/products_v1.model.js";
import PendingCountries from "../models/pendingCountry.model.js";
import Users from "../models/user.jovi.model.js";

const utils = new Utility();

export default class DBManager {
    constructor() {
        this.Customers = Customers;
        this.Activity = Activity;
        this.DeliveryAgent = DeliveryAgent;
        this.PaymentTransactions = PaymentTransactions;
        this.Plans = Plans;
        this.Products = Products;
        this.Rating = Rating;
        this.VendorsPlan = VendorsPlan;
        this.Vendors = Vendors;
        this.DeliveryLogs = DeliveryLogs;
        this.Notifications = Notifications;
        this.Products_v1 = Products_v1;
        this.PendingCountries = PendingCountries;
        this.Users = Users;

        this.mongoose = mongoose;

        dbConnection.mongoose();
    }

    db(dbName, deps = 'mongoose') {
        dbConnection[deps](dbName);
    }

    getModel(model) {
        return this[model.toLowerCase()];
    }

    // Function to create a record
    async save({ modelName, data }) {
        try {
            const newData = new this[modelName](data);
            const result = await newData.save();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error creating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to create many record
    async saveMany({ modelName, data }) {
        try {
            const result = await this[modelName].insertMany(data);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error creating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read a record
    async getOne({ modelName, filters = {}, restrictions: projection = {} }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        try {
            const result = await this[modelName].findOne(newFilters, projection).lean();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read a record and populate a reference to it
    async getOneWithARef({ modelName, filters = {}, restrictions: projection = {}, referenceField }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;

        if (!referenceField) return this.failed(new Error('No references found'));

        try {
            const result = await this[modelName].findOne(newFilters, projection).populate(referenceField)
                .lean();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getOneWithRefs({ modelName, filters = {}, restrictions: projection = {}, refs }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;

        if (!refs) return this.failed(new Error('No references found'));

        try {
            let query = this[modelName].findOne(newFilters, projection).lean();

            if (Array.isArray(refs)) {
                for (const field of refs) {
                    query = query.populate(field);
                }
            } else {
                query = query.populate(refs);
            }

            const result = await query.exec();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getMany({ modelName, filters = {}, restrictions: projection = {}, sort = null }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        try {
            let query = this[modelName].find(newFilters, projection);
            if (sort) {
                query = query.sort(sort)
            }
            const result = await query
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyAg({ modelName, filters = {}, restrictions: projection = {} }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;
        if (!newFilters?.ag) {
            return this.failed(`Error: Aggregated filters (newFilters.ag) are missing or invalid.`);
        }
        const restrictStage = !utils.isEmpty(projection) ? { $project: projection } : null;

        try {
            const pipeline = [...newFilters.ag];
            if (restrictStage) {
                pipeline.push(restrictStage);
            }
            const result = await this[modelName].aggregate(pipeline).exec();
            return this.succeed(result);
        } catch (error) {
            console.error(`Error reading ${modelName} records:`, error.message);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyWithRefs({ modelName, filters = {}, restrictions: projection = {}, refs }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;

        if (!refs) return this.failed(new Error('No references found'));

        try {
            let query = this[modelName].find(newFilters, projection).lean();

            if (Array.isArray(refs)) {
                for (const field of refs) {
                    // Check if the field has a `select` option
                    if (typeof field === 'object' && field.path && field.select) {
                        query = query.populate(field.path, field.select); // Populate with field selection
                    } else {
                        query = query.populate(field); // Default populate
                    }
                }
            } else if (typeof refs === 'object' && refs.path && refs.select) {
                query = query.populate(refs.path, refs.select); // Populate with field selection
            } else {
                query = query.populate(refs); // Default populate
            }

            const result = await query.exec();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyWithARef({
        modelName,
        filters = {},
        restrictions: projection = {},
        referenceField,
    }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;

        if (!referenceField) return this.failed(new Error('No references found'));

        try {
            const result = await this[modelName]
                .find(newFilters, projection)
                .populate(referenceField)
                .lean();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to read records
    async getManyWith2Ref({
        modelName,
        filters = {},
        restrictions: projection = {},
        referenceField,
        referenceField2,
    }) {
        const newFilters = filters.conditions ? this.preparedFilter(filters) : filters;

        if (!referenceField || !referenceField2) return this.failed(new Error('No references found'));

        try {
            const result = await this[modelName]
                .find(newFilters, projection)
                .populate(referenceField)
                .populate(referenceField2)
                .lean();
            return this.succeed(result);
        } catch (error) {
            console.log(`Error reading ${modelName} records: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to update a record
    async updateOne({
        modelName,
        filters,
        updateData,
        restrictions: projection = {},
        option = {},
    }) {
        const newFilters = this.preparedFilter(filters);
        const newUpdateData = this.preparedFilter(updateData);
        try {
            const updated = await this[modelName].updateOne(newFilters, newUpdateData, option);
            if (!!updated.acknowledged) {
                const result = await this[modelName].findOne(newFilters, projection);
                return this.succeed(result);
            }
            return this.failed(updated);
        } catch (error) {
            console.log(`Error updating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to update records
    async update({ modelName, filters, updateData, restrictions: projection = {}, option = {} }) {
        const newFilters = this.preparedFilter(filters);
        const newUpdateData = this.preparedFilter(updateData);
        try {
            const updated = await this[modelName].updateMany(newFilters, newUpdateData, option);
            if (!!updated.acknowledged) {
                const result = await this[modelName].find(newFilters, projection);
                return this.succeed(result);
            }
            return this.failed(updated);
        } catch (error) {
            console.log(`Error updating ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to delete a record
    async deleteOne({ modelName, filters }) {
        const newFilters = this.preparedFilter(filters);
        try {
            const result = await this[modelName].deleteOne(newFilters);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error deleting ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to delete records
    async delete({ modelName, filters }) {
        const newFilters = this.preparedFilter(filters);
        try {
            const result = await this[modelName].deleteMany(newFilters);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error deleting ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    // Function to delete records
    async count({ modelName, filters }) {
        const newFilters = this.preparedFilter(filters);
        try {
            const result = await this[modelName].countDocuments(newFilters);
            return this.succeed(result);
        } catch (error) {
            console.log(`Error deleting ${modelName} record: ${error.message}`);
            return this.failed(error);
        }
    }

    succeed(data) {
        return {
            status: 'ok',
            data,
        };
    }

    failed(data) {
        errorHandler.logErrorsToFile(data);
        const message = typeof data === 'string' ? data : (data?.message || 'Unknown Error')
        return {
            status: 'error',
            data: message,
        };
    }

    preparedFilter(filters) {
        if (filters.conditions) return utils.formatFilter(filters);
        return filters;
    }
}
