import { COLLECTION, ROLE } from "../constants/db.constant.js";
import successCode from '../constants/success.constant.js';

export class Common {
    constructor() { }


    get getCollectionForRole() {
        return {
            [ROLE.SUPER_ADMIN]: COLLECTION.ADMINS,
            [ROLE.SUPER_ASSISTANT]: COLLECTION.ADMINS,
            [ROLE.ADMIN]: COLLECTION.AGENCE_ADMIN,
            [ROLE.ASSISTANT]: COLLECTION.AGENCE_ADMIN,
            [ROLE.DELIVERY_AGENT]: COLLECTION.DELIVERY_AGENT,
            [ROLE.USER]: COLLECTION.USERS,
            [false || undefined]: COLLECTION.USERS,
        };
    }

    removeEmptyInput(data) {
        Object.keys(data).forEach((key) => {
            if (!data[key]) return delete data[key];
        });
        return data;
    }

    // all the functions below are not working as expected

    async urlToFile(url) {
        if (typeof url !== 'string' || !url) return null;
        return fetch(url)
            .then((response) => {
                if (!response.ok) {
                    console.log(response);
                    throw new Error('Network response had an error');
                }
                return response.arrayBuffer();
            })
            .catch((error) => {
                console.error('Error:', error);
                throw new Error(error);
            });
    }

    async fileToBase64(url) {
        const blob = await this.urlToFile(url);
        return this.blobToBase64(blob);
    }

    blobToBase64(blob) {
        const base64String = Buffer.from(blob).toString('base64');
        return base64String;
    }

}
