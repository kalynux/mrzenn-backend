import dotenv from 'dotenv';
dotenv.config();

export const isProd = process.env.NODE_ENV === 'production'

export const appInfo = {
    name: process.env.APP_NAME,
    version: process.env.APP_VERSION,
    port: process.env[isProd ? 'PORT' : 'PORT_DEV'],
    env: process.env.NODE_ENV,
    client_url: process.env[isProd ? 'CLIENT_URL_PROD' : 'CLIENT_URL'],
    client_ip: process.env[isProd ? 'CLIENT_IP_PROD' : 'CLIENT_IP'],
    client_domain: process.env[isProd ? 'CLIENT_DOMAIN_PROD' : 'CLIENT_DOMAIN'],
}

export const tokenExpireIn = '10m';
export const agentRefreshTokenExpireIn = '2h';
export const refreshTokenExpireIn = '32d';
export const tokenCookieProps = {
    httpOnly: true,
    ...(appInfo.client_domain ? { domain: `.${appInfo.client_domain}` } : {}),
    path: '/',
    sameSite: 'strict',
    secure: true,
    maxAge: 30 * 24 * 60 * 60 * 1000
};

export const carriers = {
    '+237': {
        orange: ['69', '640', '655', '656', '657', '658', '659', '686', '687', '688'],
        mtn: ['67', '68', '650', '651', '652', '653', '654']
    }
};

export const notiConst = {
    insuficientCredits:
        'You do not have enough credits. \nYour residences will be unpublished. Please recharge your account ',
    lowCredits: 'You balance is lower than normal. \nPlease recharge your account.',
};

export const smsGateway = {
    httmSms: {
        sender: {
            mtn: '+237652705926' || '+237672745831',
            orange: '+237691550800',
            camtel: '+237621236023',
        },
        apiKey: process.env.HTTP_SMS_API_KEY,
        storeHeader: (storeName) => `⟫ ${appInfo.name} » ${storeName} \n──────────────────── \n`,
        header: `⟫⟫ ${appInfo.name} \n──────────────────── \n`,
        footer: `\n──────────────────── \nBy A.Z.I-D.E.V - Team. Thank you`,
        storeFooter: ({ storePhone, storeName }) => `\n──────────────────── \nThank you for choosing ${storeName}! ${storePhone && storePhone.length ? `\nFor assistance, contact us at: ${storePhone.slice(0, 2).join(" / ")}` : ''} \nBy A.Z.I-D.E.V - Team.`,
        // storeHeader: (storeName) => `${appInfo.name} -> ${storeName} \n${('-').repeat(30)} \n`,
        // header: `${appInfo.name} \n${('-').repeat(30)} \n`,
        // footer: `\n${('-').repeat(30)} \nBy A.Z.I-D.E.V - Team. Thank you`,
        // storeFooter: ({ storePhone, storeName }) => `\n${('-').repeat(30)} \nThank you for choosing ${storeName}! ${storePhone && storePhone.length ? `\nFor assistance, contact us at: ${storePhone.slice(0, 2).join(" / ")}` : ''} \nBy A.Z.I-D.E.V - Team.`,
        from: {
            SYSTEM: 'SYSTEM',
            STORE: 'STORE'
        }
    }
}
