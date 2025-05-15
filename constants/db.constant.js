import dotenv from 'dotenv';
dotenv.config();

export const COLLECTION = {
    USERS: 'Users', // done
    DELIVERY_AGENT: 'DeliveryAgent', // done
    AGENCE_ADMIN: 'AgenceAdmin', // done
    AGENCE_STORES: 'AgenceStore', // done
    AGENCE_STORE_BOTTLES: 'AgenceStoreBottles', // done
    AGENCE_STORE_DELIVERY_AGENT: 'AgenceStoreDeliveryAgent', // done
    ADMINS: 'Admins', // done
    ORDERS: 'Orders', // done
    TICKETS: 'Tickets', // done
    REQUEST_PAYMENTS: 'RequestPayments', // done
    PAYMENT_TRANSACTIONS: 'PaymentTransactions', // done
    BOTTLES: 'Bottles', // done
    RATING: 'Rating', // done
    ANALYSIS: 'Analysis', // done
    ORDER_LOGS: 'OrderLogs', // done
    LOGS: 'Logs', // done
    PRODUCTS: 'Products', // done
    CUSTOMERS: 'Customers', // done
    VENDORS: 'Vendors', // done
    VENDORS_PLAN: 'VendorsPlan', // done
    PLANS: 'Plans', // done
    // ARCHIVE_ORDERS: 'ArchiveOrders',
};

export const isProd = process.env.NODE_ENV === 'production'

export const DBINFO = {
    URI: process.env[isProd ? 'DB_URL_PROD' : 'DB_URL'],
    DBNAME: process.env[isProd ? 'DB_NAME_PROD' : 'DB_NAME'],
    REDIS_URI: process.env[isProd ? 'REDIS_URL_PROD' : 'REDIS_URL'],
};


export const ROLE = {
    USER: 'USER',
    VENDOR: 'VENDOR',
    DELIVERY_AGENT: "DELIVERY_AGENT",
    ASSISTANT: 'ASSISTANT',
    ADMIN: 'ADMIN',
    SUPER_ADMIN: 'SUPER_ADMIN',
    SUPER_ASSISTANT: 'SUPER_ASSISTANT',
};

// ORDER CONSTANTS
// ORDER CONSTANTS

export const ORDER_FEES = {
    EXPRESS: 1500, // deliveryis almost instant
    SAME_DAY: 1000, // most be dilivered the same day
    STANDARD: 700, // ust beeing delivered
};

export const BASE_BOTTLE_PRICE = {
    NORMAL_SIZE: 6500
};

export const SHIPPING_METHOD = {
    EXPRESS: "EXPRESS",
    SAME_DAY: "SAME_DAY",
    STANDARD: "STANDARD",
}

export const ORDER_STATUS = {
    PENDING: "PENDING",
    PROCESSING: "PROCESSING",
    AWAITING: "AWAITING",
    IN_TRANSIT: "IN_TRANSIT",
    ON_RETURN: "ON_RETURN",
    DELIVERED: "DELIVERED",
    COMPLETED: "COMPLETED",
    CANCELLED: "CANCELLED",
}

// TICKETS CONSTANTS
// TICKETS CONSTANTS

export const TICKET_SUBJECTS = {
    payment: 'Payment Issue',
    agentIssue: 'Delivery Agent Issue',
    deliveryRrequirements: 'Delivery Requirements Issue',
    information: 'Information Request',
    other: 'Other'
}

export const TICKET_STATUS = {
    OPEN: "OPEN",
    IN_PROGRESS: "IN_PROGRESS",
    RESOLVED: "RESOLVED",
    CLOSED: "CLOSED",
    ON_HOLD: "ON_HOLD",
}

export const TICKET_PRIORITY = {
    LOW: "LOW",
    MEDIUM: "MEDIUM",
    HIGH: "HIGH",
    URGENT: "URGENT",
}

// PAYMENT CONSTANTS
// PAYMENT CONSTANTS

export const PAYMENT_TYPE = {
    ORDER: "ORDER",
    CASHOUT: "CASHOUT",
    REFUND: "REFUND",
}

export const MIN_PAYABLE_AMOUNT = 3000

export const PAYMENT_METHODS = {
    MOMO: "MOMO",
    OM: "OM",
    CASH: "CASH",
    MOBILE: "MOBILE",
}

// export const PAYMENT_METHODS = {
//     MOMO: "MTN Mobile Money",
//     OM: "Orange Money",
//     CASH: "Cash In Hand",
//     MOBILE: "Mobile Money",
// }

export const PAYMENT_STATUS = {
    PENDING: "PENDING",
    COMPLETED: "COMPLETED",
    FAILED: "FAILED",
    REFUNDED: "REFUNDED",
}

export const PAYMENT_REQUEST_STATUS = {
    PENDING: "PENDING",
    APPROVED: "APPROVED",
    REJECTED: "REJECTED",
    PROCESSING: "PROCESSING",
    FAILED: "FAILED",
}


export const PAYMENT_GATEWAY = {
    NOTCHPAY: "NOTCHPAY",
    MYCOOLPAY: "MYCOOLPAY",
    CASH_IN_HAND: "CASH_IN_HAND",
}

export const PAYMENT_CONFIG = {
    NOTCHPAY: {
        GATEWAY: "NOTCHPAY",
        PAYMENT_STATUS: {
            PENDING: "pending",
            PROCESSING: "processing",
            COMPLETED: "complete",
            FAILED: "failed",
        },
        COMPLETED_STATUS: "complete",
        DEFAULT_STATUS: "pending",
        MAX_RETRY: 5,
        RETRY_DELAY: 1000 * 10, // 10 sec
        MAX_TIMEOUT: 1000 * 60 * 2, // 120 sec (2 min)
        PUBLIC_KEY: process.env.NPAY_PUBLIC_KEY,
        PRIVATE_KEY: process.env.NPAY_PRIVATE_KEY,
        HASH_KEY: process.env.NPAY_HASH_KEY,
        BASE_URL: process.env.NPAY_BASE_URL,
        PAYOUT_FEE: process.env.NPAYOUT_FEE,
        SYSTEM_PAYOUT_FEE: process.env.NSYSTEM_PAYOUT_FEE,
    },
    MYCOOLPAY: {
        GATEWAY: "MYCOOLPAY",
        PAYMENT_STATUS: {
            PENDING: "PENDING",
            SUCCESS: "SUCCESS",
            FAILED: "FAILED",
        },
        COMPLETED_STATUS: "SUCCESS",
        DEFAULT_STATUS: "PENDING",
        MAX_RETRY: 5,
        RETRY_DELAY: 1000 * 10, // 10 sec
        MAX_TIMEOUT: 1000 * 60 * 2, // 120 sec (2 min)
        PUBLIC_KEY: process.env.COOLPAY_PUBLIC_KEY,
        PRIVATE_KEY: process.env.COOLPAY_PRIVATE_KEY,
        BASE_URL: process.env.COOLPAY_BASE_URL,
        PAYOUT_FEE: process.env.COOLPAY_PAYOUT_FEE,
        SYSTEM_PAYOUT_FEE: process.env.COOLPAY_SYSTEM_PAYOUT_FEE,
    },
}



// AGENT REQUEST CONSTANTS
// AGENT REQUEST CONSTANTS

export const AGENT_STATUS_IN_STORE = {
    PENDING: "PENDING",
    ACCEPTED: "ACCEPTED",
    REJECTED: "REJECTED",
    BLOCKED: "BLOCKED",
}

// REDIS DB CONSTANTS
// REDIS DB CONSTANTS

export const REDIS_DB = {
    loggingAttempts: 2,
    textMessages: 3
};

// const maxWrongAttemptsByIPperDay = 100;
// const maxConsecutiveFailsByUsernameAndIP = 5;
export const loginAttemptCount = {
    login_fail_ip_per_day: {
        points: 100,
        prefix: 'login_fail_ip_per_day',
        duration: 60 * 60 * 24, // it stays in the redis db for 1 day
        blockFor: 60 * 60 * 24, // 1 day
    },
    login_fail_consecutive_username_and_ip: {
        points: 5,
        prefix: 'login_fail_consecutive_username_and_ip',
        duration: 60 * 60 * 24 * 90, // it stays in the redis db for 90 days
        blockFor: 60 * 60, // 1 hour
    },
};

export const displayPriority = {
    normal: 0, // everyone get this by default
    high: 1, // to get this you pay, then your property is display at the top
    facebook: 2, // to get this you pay, then your property is get among the links set on facebook ads
    featured: 3, // to get this you pay, then your property is get among the links set on facebook ads at the top
};
