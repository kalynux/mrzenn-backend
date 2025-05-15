
import errorHandler from '../../error/error.manager.js';
import dbConnection from './connect.mongo.js';
import dotenv from 'dotenv'
dotenv.config()

dbConnection

class OldDBManager {
    constructor(prop1, prop2) {
        this.prop1 = prop1;
        this.prop2 = prop2;
    }

    errRef(from, ref ) {
        return errorHandler.getErrorByRef(from, ref);
    }

    async saveOne(params) {
        const hasError = this.checkCollectionAndData(params)
        hasError && console.log(hasError.message)

        const { dbName, collection, data } = params
        try {
            const db = await dbConnection.mongo()
            const result = await db.collection(collection).insertOne(data)
            return { results: result, provided: data }
        } catch (error) {
            console.log("In SaveOne: " + error)
        }
    }

    async findOne(params) {
        const hasError = this.checkCollectionAndData(params)
        hasError && console.log(hasError.message)

        const { dbName, collection, data } = params
        try {
            const db = await dbConnection.mongo()
            const result = await db.collection(collection).findOne(data)
            return { results: result, provided: data }
        } catch (error) {
            console.log("In FindOne: " + error)
        }
    }

    async findMany(params) {
        const { dbName, collection, data, show, hide, hideID = false } = params;
        !!!collection && console.log(this.errRef('db', 'noCollection').message)

        // make restriction objects
        let restrict = {};
        if (hideID) restrict = { ...restrict, _id: 0 }
        if (!!show && show.length > 0) {
            show.forEach(elt => {
                restrict = { ...restrict, [elt]: 1 }
            });
        } else if (!!hide && hide.length > 0) {
            hide.forEach(elt => {
                restrict = { ...restrict, [elt]: 0 }
            });
        }


        try {
            const db = await dbConnection.mongo();
            const result = await db.collection(collection).find(data).project(restrict).toArray();
            return { results: result, provided: data };
        } catch (error) {
            console.log('In FindMany: ' + error)
        }
    }

    checkCollectionAndData(params) {
        const { dbName, collection, data } = params
        if (!collection) return errRef("db", "noCollection");
        if (!data) return errRef("request", "noData")
        return null
    }

}


export default OldDBManager;
