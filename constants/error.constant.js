export const frontEndErrors = {
    auth: {
        emptyData: {
            status: 400,
            message: 'Please provide your credentials to proceed.',
            code: 'AU400',
        },
        invalidData: {
            status: 400,
            message: 'The provided credentials are invalid. Please double-check and try again.',
            code: 'AU401',
        },
        notFound: {
            status: 404,
            message: 'NO_ACCOUNT_FOUND',
            text:
                'Sorry, we couldn\'t find your account. Please make sure you\'ve entered the correct information',
            code: 'AU404',
        },
        wrongPassword: {
            status: 401,
            message: 'INVALID_PASSWORD',
            text: 'The password you have entered is incorrect.',
            code: 'AU405',
        },
        password: {
            status: 401,
            message: 'Please provide your password to proceed.',
            code: 'AU411',
        },
        alreadyExist: {
            status: 401,
            message: 'This account already exists',
            code: 'AU413',
        },
        expiredToken: {
            status: 401,
            message: 'Your session has expired. Please log in again to continue.',
            code: 'AU406',
        },
        expiredAgentToken: {
            status: 401,
            message: 'Your session has expired. Please request a new link in whatsapp.',
            code: 'AU4066',
        },
        invalidToken: {
            status: 402,
            message: 'You have an invalid access token.',
            code: 'AU403',
        },
        accessRefuse: {
            status: 403,
            message: "Oops! It seems you don't have permission to access this resource.",
            code: 'AU407',
        },
        accountLocked: {
            status: 403,
            message:
                'Your account has been temporarily locked. Please contact support for assistance.',
            code: 'AU408',
        },
        accountInactive: {
            status: 403,
            message:
                'Your account is currently inactive. Please contact support to reactivate your account.',
            code: 'AU409',
        },
        permissionLevel: {
            status: 403,
            message:
                "You don't have sufficient permissions to perform this action. Please contact your administrator for assistance.",
            code: 'AU410',
        },
        system: {
            status: 500,
            message:
                'Oops! Something went wrong on our end. Please try again later or contact support for assistance.',
            code: 'AU500',
        },
        terms: {
            status: 403,
            message: ' Please accept the terms and conditions in order to proceed.',
            code: 'AU412',
        },
    },
    common: {
        validation: {
            status: 400,
            message: 'Validation failed. Please check your input and try again.',
            code: 'VAL400',
        },
        fileUpload: {
            status: 400,
            message:
                'File upload failed. Please ensure your file meets the requirements and try again.',
            code: 'FILE400',
        },
        session: {
            status: 401,
            message: 'Session expired. Please log in again to continue.',
            code: 'SES401',
        },
        rateLimiting: {
            status: 429,
            message:
                'You have exceeded the rate limit for accessing this resource. Please try again later.',
            code: 'RATE429',
        },
        thirdPartyIntegration: {
            status: 503,
            message: 'Unable to connect to the external service. Please try again later.',
            code: 'INT503',
        },
        concurrency: {
            status: 409,
            message: 'Concurrency conflict. Please refresh the page and try again.',
            code: 'CONFLICT409',
        },
        inputParsing: {
            status: 400,
            message: 'Error parsing input data. Please check your input format and try again.',
            code: 'PARSE400',
        },
        permission: {
            status: 403,
            message:
                'Permission denied. You do not have sufficient privileges to perform this action.',
            code: 'PERM403',
        },
    },
    request: {
        badRequest: {
            status: 400,
            message:
                'The request could not be understood by the server due to malformed parameter. Please check your request and try again.',
            code: 'REQ400',
        },
        unauthorized: {
            status: 401,
            message:
                'Authentication is required and has failed or has not yet been provided. Please log in to access this resource.',
            code: 'REQ401',
        },
        forbidden: {
            status: 403,
            message:
                'You do not have permission to access this resource. Please contact your administrator for assistance.',
            code: 'REQ403',
        },
        notFound: {
            status: 404,
            message:
                'The requested resource could not be found on the server. Please verify the URL and try again.',
            code: 'REQ404',
        },
        noDataFound: {
            status: 404,
            message: 'The requested resource could not be found on the server.',
            code: 'REQ404',
        },
        methodNotAllowed: {
            status: 405,
            message:
                'The method specified in the request is not allowed for the resource identified by the request URI.',
            code: 'REQ405',
        },
        conflict: {
            status: 409,
            message:
                'The request could not be completed due to a conflict with the current state of the resource. Please resolve the conflict and try again.',
            code: 'REQ409',
        },
        tooManyRequests: {
            status: 429,
            message:
                'You have exceeded the rate limit for accessing this resource. Please try again later.',
            code: 'REQ429',
        },
        internalServerError: {
            status: 500,
            message:
                'An unexpected error occurred on the server. Please try again later, if it persist, contact support for assistance.',
            code: 'REQ500',
        },
        noData: {
            status: 400,
            message: 'Data to insert was not provided.',
            code: 'REQ410',
        },
        noProvider: {
            status: 400,
            message: 'No social provider was provided',
            code: 'REQ411',
        },
    },
    db: {
        connection: {
            status: 500,
            message: 'Failed to establish a connection to the database. Please try again later.',
            code: 'DB500',
        },
        queryExecution: {
            status: 500,
            message:
                'An error occurred while executing the database query. Please try again later.',
            code: 'DB501',
        },
        databaseTimeout: {
            status: 500,
            message: 'The database operation timed out. Please try again later.',
            code: 'DB502',
        },
        constraintViolation: {
            status: 400,
            message:
                'Database constraint violation. Please ensure your input adheres to the specified constraints.',
            code: 'DB503',
        },
        dataIntegrityViolation: {
            status: 400,
            message:
                'Data integrity violation. The requested operation conflicts with existing data in the database.',
            code: 'DB504',
        },
        duplicateEntry: {
            status: 400,
            message: 'Duplicate entry found. The provided data already exists in the database.',
            code: 'DB505',
        },
        databaseUnavailable: {
            status: 503,
            message: 'The database is currently unavailable. Please try again later.',
            code: 'DB506',
        },
        databaseConfiguration: {
            status: 500,
            message:
                'Database configuration error. Please check the database configuration settings.',
            code: 'DB507',
        },
        databaseMigration: {
            status: 500,
            message:
                'An error occurred during database migration. Please contact support for assistance.',
            code: 'DB508',
        },
        databaseLockTimeout: {
            status: 500,
            message: 'The database lock operation timed out. Please try again later.',
            code: 'DB509',
        },
        noCollection: {
            status: 500,
            message: 'Collection not provided.',
            code: 'DB510',
        },
    },
    file: {
        fileNotFound: {
            status: 404,
            message: 'The requested file was not found.',
            code: 'FNF404',
        },
        fileAccessDenied: {
            status: 403,
            message: 'Access to the file is denied.',
            code: 'FAD403',
        },
        fileTooLarge: {
            status: 413,
            message: 'The file size exceeds the maximum allowed limit.',
            code: 'FTL413',
        },
        FileTypeNotSupported: {
            status: 415,
            message: 'The file type is not supported.',
            code: 'FTNS415',
        },
        fileUploadFailed: {
            status: 500,
            message:
                'Failed to upload the file. Please try again later, if it persist contact our support team',
            code: 'FUF500',
        },
        FileTypeUnknown: {
            status: 400,
            message: 'We cannot process a file of unknown type',
            code: 'FTU400',
        },
        FileInvalid: {
            status: 400,
            message: 'The uploaded file is not valid.',
            code: 'FI400',
        },
        FileTooMany: {
            status: 400,
            message: 'Too many files uploaded',
            code: 'FTM400',
        },
    },
    unknown: {
        unknown: {
            status: 500,
            message:
                'An unknown error occurred. Please try again later, if it persist contact our support team',
            code: 'UNKNOWN500',
        },
    },
    others: {
        canSendYouMessage: {
            status: 500,
            message: 'CAN_NOT_SEND_YOU_MESSAGE',
            text:
                'unable to send customer a message',
            code: 'UNKNOWN500',
        },
    },
    userDetails: {
        agentInfo: {
            status: 400,
            message: "Please provide the agent's information",
            code: 'UD409',
        },
        hotelInfo: {
            status: 400,
            message: "Please provide the hotel's information",
            code: 'UD410',
        },
        email: {
            status: 400,
            message: 'Please provide your email address to proceed.',
            code: 'UD400',
        },
        invalidEmail: {
            status: 400,
            message:
                'The email address you provided is invalid. Please enter a valid email address.',
            code: 'UD401',
        },
        phone: {
            status: 400,
            message: 'Please provide your phone number to proceed.',
            code: 'UD402',
        },
        invalidPhone: {
            status: 400,
            message: 'The phone number you provided is invalid. Please enter a valid phone number.',
            code: 'UD403',
        },
        nickName: {
            status: 400,
            message: 'Please provide a nickName to proceed.',
            code: 'UD404',
        },
        whatsapp: {
            status: 400,
            message: 'Please provide your WhatsApp number to proceed.',
            code: 'UD405',
        },
        invalidWhatsapp: {
            status: 400,
            message:
                'The WhatsApp number you provided is invalid. Please enter a valid WhatsApp number.',
            code: 'UD406',
        },
        facebook: {
            status: 400,
            message: 'Please provide your Facebook account information to proceed.',
            code: 'UD407',
        },
        invalidFacebook: {
            status: 400,
            message:
                'The Facebook account information you provided is invalid. Please enter a valid Facebook account.',
            code: 'UD408',
        },
        register: {
            status: 400,
            message: 'There was an error registering your account',
            code: 'UD412',
        },
        invalidAddress: {
            status: 400,
            message:
                'The Address information you provided is invalid. Please enter a valid address.',
            code: 'UD413',
        },
        invalidLink: {
            status: 400,
            message: 'The Link you provided is invalid. Please enter a valid link.',
            code: 'UD414',
        },
        invalidUsername: {
            status: 400,
            message: 'The username you provided is invalid. Please enter a valid username.',
            code: 'UD415',
        },
        agentName: {
            status: 400,
            message: 'You have to provide a username and/or an agent name to proceed',
            code: 'UD416',
        },
        hotelName: {
            status: 400,
            message: 'You have to provide a username and/or a hotel name to proceed',
            code: 'UD417',
        },
    },
    permission: {
        unknownUser: {
            status: 403,
            message: 'You have not login, Please log in an try again',
            code: 'PERM100',
        },
        unknownAction: {
            status: 403,
            message: 'The server does not support the resource requested. Please try again or contact our support team.',
            code: 'PERM101',
        },
        badAction: {
            status: 403,
            message: 'This resource is not available or you don\'t have access to it. Please try again or contact our support team.',
            code: 'PERM102',
        },
        viewMyProfile: {
            status: 403,
            message: 'You are not allowed to view your profile. Please contact our support team.',
            code: 'PERM103',
        },
        editMyProfile: {
            status: 403,
            message: 'You are not allowed to edit your profile. Please contact our support team.',
            code: 'PERM104',
        },
        createMyProfile: {
            status: 403,
            message: 'You are not allowed to create your profile. Please contact our support team.',
            code: 'PERM105',
        },
        processPayment: {
            status: 403,
            message: 'You are not allowed to process payments. Please contact our support team.',
            code: 'PERM106',
        },
        requestPayment: {
            status: 403,
            message: 'You are not allowed to request payments. Please contact our support team.',
            code: 'PERM107',
        },
        viewAgentProfile: {
            status: 403,
            message: 'You are not allowed to view agent profiles. Please contact our support team.',
            code: 'PERM108',
        },
        editAgentProfile: {
            status: 403,
            message: 'You are not allowed to edit agent profiles. Please contact our support team.',
            code: 'PERM109',
        },
        createAgentProfile: {
            status: 403,
            message: 'You are not allowed to create agent profiles. Please contact our support team.',
            code: 'PERM110',
        },
        addProduct: {
            status: 403,
            message: 'You are not allowed to add a product. Please contact our support team.',
            code: 'PERM111',
        },
        noPlanAvailable: {
            status: 403,
            message: 'NO_PLAN_AVAILABLE',
            text: 'You do not have a plan. Please subscribe to a plan to proceed',
            code: 'PERM1122',
        }
    },
    orderStatus: {
        pending: {
            status: 400,
            message: 'The order is still pending. Please wait for the order to be processed.',
            code: 'OS400',
        },
        processing: {
            status: 400,
            message: 'You do not have the permission to change the status of this order to the processing state.',
            code: 'OS401',
        },
        awaiting: {
            status: 400,
            message: 'You do not have the permission to change the status of this order to the awaiting state.',
            code: 'OS402',
        },
        in_transit: {
            status: 400,
            message: 'You do not have the permission to change the status of this order to the transit state.',
            code: 'OS403',
        },
        on_return: {
            status: 400,
            message: 'You do not have the permission to change the status of this order to the return state.',
            code: 'OS404',
        },
        delivered: {
            status: 400,
            message: 'You do not have the permission to change the status of this order to the delivered state.',
            code: 'OS405',
        },
        cancelled: {
            status: 400,
            message: 'You do not have the permission to change the status of this order to the cancelled state.',
            code: 'OS406',
        },
        completed: {
            status: 400,
            message: 'You do not have the permission to change the status of this order to the completed state.',
            code: 'OS407',
        },
        unknownAction: {
            status: 400,
            message: 'The server does not support the requested status change. Please try again or contact our support team.',
            code: 'OS408',
        },
        badAction: {
            status: 403,
            message: 'This status is not supported or you don\'t have access to it. Please try again or contact our support team.',
            code: 'OS409',
        },
    },
    paymentStatus: {
        sameStatus: {
            status: 400,
            message: 'Your payment status has not changed yet. Please check back again later.',
            code: 'PYS200',
        },
    }
};

export const botEndErrors = {
    INVALID_CONTENT: {
        en: 'Incorrect value/message format for this command. \n_Send *@help* for more information._',
        fr: 'La valeur/message de cette commande est invalide. \n_Envoyez *@help* pour plus d\'informations._',
    },
    MISSING_CONTENT: {
        en: 'This command is missing the value/message. \n_Send *@help* for more information._',
        fr: 'Cette command manque la valeur/message. \n_Envoyez *@help* pour plus d\'informations._',
    },
    UNEXPECTED_CONTENT: {
        en: 'This command should not have any value (Just the command). \n_Send *@help* for more information._',
        fr: 'Cette command ne devrais pas avoir de message  (Juste la commande). \n_Envoyez *@help* pour plus d\'informations._',
    },
    INVALID_COMMAND: {
        en: 'This command does not exist. \n_Send *@help* for more information._',
        fr: 'Cette command n\'existe passport. \n_Envoyez *@help* pour plus d\'informations._',
    },
    INVALID_COMMAND_FORMAT: {
        en: 'Invalid command format. Please try again. \n_Send *@help* for more information._',
        fr: 'Format de commande invalide. Veuillez réessayer. \n_Envoyez *@help* pour plus d\'informations._',
    },
    INVALID_FORMAT: {
        en: 'Invalid message format. \n_Send *@help* for more information._',
        fr: 'Format de message invalide. \n_Envoyez *@help* pour plus d\'informations._',
    },
    ERROR_FETCHING_PRODUCT: {
        en: 'An error occurred while fetching the product. \n_Send *@help* for more information._',
        fr: 'Une erreur est survenue lors de la récupération du produit. \n_Envoyez *@help* pour plus d\'informations._',
    },
    PRODUCT_NOT_FOUND: {
        en: 'Product not found. Please check the product code and try again.',
        fr: 'Produit non trouvé. Veuillez vérifier le code du produit et réessayer.',
    },
    VENDOR_FETCHING: {
        en: 'An error occurred while fetching the supplier. \n_Send *@help* for more information._',
        fr: 'Une erreur est survenue lors de la récupération du fournisseur. \n_Envoyez *@help* pour plus d\'informations._',
    },
    VENDOR_NOT_FOUND: {
        en: 'Supplier not found.',
        fr: 'Fournisseur non trouvé.',
    },
    MORE_PRODUCTS_FETCHING: {
        en: 'An error occurred while fetching the supplier. \n_Send *@help* for more information._',
        fr: 'Une erreur est survenue lors de la récupération du fournisseur. \n_Envoyez *@help* pour plus d\'informations._',
    },
    MORE_PRODUCTS_NOT_FOUND: {
        en: 'Supplier not found.',
        fr: 'Fournisseur non trouvé.',
    },
    UNEXPECTED_ERROR: {
        en: 'An unexpected error occurred. \n_Send *@help* for more information._',
        fr: 'Une erreur inattendue est survenue. \n_Envoyez *@help* pour plus d\'informations._',
    },
    INVALID_CONTENT: {
        en: 'Invalid value for the command. Please check the format and try again. \n_Send *@help* for more information._',
        fr: 'Valeur de commande invalide. Veuillez vérifier le format et réessayer.  \n_Envoyez *@help* pour plus d\'informations._',
    },
    UNAUTHORIZED_SENDER: {
        en: 'This action is not expected from from this chat.',
        fr: 'Cette action n\'est pas attendue de ce chat.',
    },
    RESET_TOKEN_EXPIRED: {
        en: 'The reset token has expired.',
        fr: 'Le jeton de réinitialisation a expiré.',
    },
    ERROR_UPDATING_PASSWORD: {
        en: 'An unexpected error occured, while updating the password, please try again later',
        fr: 'Une erreur inattendue s\'est produite lors de la mise à jour du mot de passe, veuillez réessayer plus tard',
    },
    ERROR_INACTIVE_PRODUCT: {
        en: '🚫 *Product Temporarily Unavailable* 🚫\n' +
            'This product is inactive because the vendor\'s subscription has expired or deactivated. They need to renew their plan to reactivate it.\n\n' +
            '🔹 *What you can do:*\n' +
            '- Try again later or check back in 24-48 hours.\n' +
            '- Contact the vendor directly : *@vendor_contact*.\n' +
            '_We apologize for the inconvenience and appreciate your patience!_',
        fr: '🚫 *Produit Temporairement Indisponible* 🚫\n' +
            'Ce produit est inactif car l\'abonnement du vendeur a expiré ou deactivé. Il doit renouveler son abonnement pour le réactiver.\n\n' +
            '🔹 *Que faire ?*\n' +
            '- Réessayez plus tard ou revenez dans 24-48h.\n' +
            '- Contactez directement le vendeur : *@vendor_contact*.\n' +
            '_Nous nous excusons pour la gêne occasionnée et vous remercions de votre patience !_',
    },
    ERROR_UNAVAILABLE_PRODUCT: {
        en: '📛 *Product Unavailable* 📛\n' +
            'This product has been *removed by the vendor* and is currently not offered.\n\n' +
            '🔹 *What you can do:*\n' +
            '- Browse similar products: *@more_from_vendor*\n' +
            '- Contact the vendor directly : *@vendor_contact*.\n' +
            '_We appreciate your understanding!_',
        fr: '📛 *Produit Indisponible* 📛\n' +
            'Ce produit a été *retiré par le vendeur* et n\'est plus disponible pour le moment.\n\n' +
            '🔹 *Que faire ?*\n' +
            '- Découvrez d\'autres produits : *@more_from_vendor* \n' +
            '- Contactez directement le vendeur : *@vendor_contact*.\n' +
            '_Merci de votre compréhension !_',
    },
    NO_PICKUP_ADDRESS: {
        en: 'A pickup address has not been set for the current product.',
        fr: 'Aucune adresse de retrait n\'a été définie pour le produit en question.',
    },
    NO_DELIVERY_OPTION: {
        en: 'The current product is not available for home delivery.',
        fr: 'Le produit en question n\'est pas disponible en livraison à domicile.',
    },
    UNKNOWN_LANGUAGE: {
        en: 'Unknown language selection. Please choose a valid language option.',
        fr: 'Sélection de langue inconnue. Veuillez choisir une option de langue valide.',
    },
    ERROR_HANDLING_MESSAGE: {
        en: 'An error occurred while processing your message. Please try again later.',
        fr: 'Une erreur s\'est produite lors du traitement de votre message. Veuillez réessayer plus tard.',
    },
    ERROR_FETCHING_PLAN: {
        en: 'An error occurred while fetching the plan details. Please try again later.',
        fr: 'Une erreur est survenue lors de la récupération des détails du plan. Veuillez réessayer plus tard.',
    },
    ERROR_GETTING_PRODUCT_PLAN: {
        en: 'An error occurred while retrieving the product plan. Please try again later.',
        fr: 'Une erreur est survenue lors de la récupération du plan du produit. Veuillez réessayer plus tard.',
    },
    INVALID_PHONE_NUMBER: {
        en: 'The phone number provided is invalid. Please enter a valid phone number including the country code.',
        fr: 'Le numéro de téléphone fourni est invalide. Veuillez entrer un numéro de téléphone valide incluant l\'indicatif du pays.',
    },
    UNKNOWN_REGION: {
        en: 'The region could not be determined from the provided phone number. Please ensure the number is correct and includes the country code.',
        fr: 'La région n\'a pas pu être déterminée à partir du numéro de téléphone fourni. Veuillez vous assurer que le numéro est correct et inclut l\'indicatif du pays.',
    },
    PRODUCT_CODE_REQUIRED: {
        en: 'Product code is required to fetch the product details. Please provide a valid product code.',
        fr: 'Le code produit est requis pour récupérer les détails du produit. Veuillez fournir un code produit valide.',
    },

    // ERROR_FETCHING_PRODUCT: {}
}
