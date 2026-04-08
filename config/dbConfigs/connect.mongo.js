import { MongoClient, ServerApiVersion } from 'mongodb';
import { connect } from 'mongoose';
import { DBINFO } from '../../constants/db.constant.js';

class MongoConnect {
    constructor() {
        this.dbURI = DBINFO.URI;
        this.dbName = DBINFO.DBNAME;
    }

    async mongoose(db_name, db_uri) {
        const dbname = db_name || this.dbName;
        const uri = db_uri || this.dbURI;
        const fullUri = uri.includes('mongodb.net/')
            ? `${uri.replace('mongodb.net/', 'mongodb.net/' + dbname)}`
            : `${uri}${dbname}?authSource=admin`;
        try {
            await connect(fullUri, {
                serverApi: {
                    version: ServerApiVersion.v1,
                    // strict: true, // activating this prevents search function to work (text indexing)
                    deprecationErrors: true,
                },
                retryWrites: true,
                w: 'majority',
            });

        } catch (error) {
            console.error('DB_URL:', DBINFO.URI, 'DB_NAME:', DBINFO.DBNAME);
            console.error('FULL URI:', fullUri);
            console.error('Error By ULRUCH connecting to MongoDB:', error.message);
            throw error
        }
    }

    async mongo(db_name, db_uri) {
        const dbname = db_name || this.dbName;
        const uri = db_uri || this.dbURI;
        try {
            const client = new MongoClient(uri, {
                serverApi: {
                    version: ServerApiVersion.v1,
                    strict: true,
                    deprecationErrors: true,
                }
            });
            await client.connect();
            return client.db(dbname);
        } catch (error) {
            throw new Error(error)
        }
    }

}

const dbConnection = new MongoConnect()

export default dbConnection


/**
 * To start the mongo db service,
 * Press "Win" + "R", type "services.msc", and press "Enter".
 * In the Services window, locate the "MongoDB service" (it might be named something like "MongoDB Server" or similar).
 * Right-click on it and select Start.
 */
