import dotenv from 'dotenv';
dotenv.config();
import { readFileSync } from 'fs';
const roleBaseFile = JSON.parse(readFileSync(new URL('../role-setup.json', import.meta.url)));
import errorHandler from "./error.manager.js";

class PermisionManager {
    constructor() { }

    hasPermission(userRole, theAction) {
        try {
            const role = userRole.toUpperCase()
            const rolePermissions = roleBaseFile[role].actions;
            const hasPermission = rolePermissions.includes(theAction);
            return hasPermission;
        } catch (error) {
            errorHandler.logErrorsToFile(error);
            console.error(`Error while checking permission: ${error}`);
            return false;
        }
    }

    canChangeOrderStatus(userRole, theStatus) {
        try {
            const role = userRole.toUpperCase()
            const rolePermissions = roleBaseFile[role].order_status;
            const hasPermission = rolePermissions.includes(theStatus);
            return hasPermission;
        } catch (error) {
            errorHandler.logErrorsToFile(error);
            console.error(`Error while checking permission: ${error}`);
            return false;
        }
    }
}

export default PermisionManager;
