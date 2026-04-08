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
    domain: `.${appInfo.client_domain}`, //the domain of the server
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

export const SERVICED_COUNTRIES_RF = [
    { country: 'Benin', countryCode: 'BJ', phoneCode: '229', currency: 'XOF', languages: ['fr'], locale: 'fr-BJ' },
    { country: 'Burkina Faso', countryCode: 'BF', phoneCode: '226', currency: 'XOF', languages: ['fr'], locale: 'fr-BF' },
    { country: 'Côte d\'Ivoire', countryCode: 'CI', phoneCode: '225', currency: 'XOF', languages: ['fr'], locale: 'fr-CI' },
    { country: 'Guinea-Bissau', countryCode: 'GW', phoneCode: '245', currency: 'XOF', languages: ['pt'], locale: 'pt-GW' },
    { country: 'Mali', countryCode: 'ML', phoneCode: '223', currency: 'XOF', languages: ['fr'], locale: 'fr-ML' },
    { country: 'Niger', countryCode: 'NE', phoneCode: '227', currency: 'XOF', languages: ['fr'], locale: 'fr-NE' },
    { country: 'Senegal', countryCode: 'SN', phoneCode: '221', currency: 'XOF', languages: ['fr'], locale: 'fr-SN' },
    { country: 'Togo', countryCode: 'TG', phoneCode: '228', currency: 'XOF', languages: ['fr'], locale: 'fr-TG' },

    // XAF (Central African CFA franc)
    { country: 'Cameroon', countryCode: 'CM', phoneCode: '237', currency: 'XAF', languages: ['fr', 'en'], locale: 'fr-CM' },
    { country: 'Central African Republic', countryCode: 'CF', phoneCode: '236', currency: 'XAF', languages: ['fr', 'sg'], locale: 'fr-CF' },
    { country: 'Chad', countryCode: 'TD', phoneCode: '235', currency: 'XAF', languages: ['fr', 'ar'], locale: 'fr-TD' },
    { country: 'Republic of the Congo', countryCode: 'CG', phoneCode: '242', currency: 'XAF', languages: ['fr'], locale: 'fr-CG' },
    { country: 'Equatorial Guinea', countryCode: 'GQ', phoneCode: '240', currency: 'XAF', languages: ['es', 'fr', 'pt'], locale: 'es-GQ' },
    { country: 'Gabon', countryCode: 'GA', phoneCode: '241', currency: 'XAF', languages: ['fr'], locale: 'fr-GA' }
];

export const SERVICED_COUNTRIES = [
    {
        country: { en: "Benin", fr: "Bénin" },
        countryCode: "BJ",
        phoneCode: "229",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-BJ",
        regions: {
            alibori: { en: "Alibori", fr: "Alibori" },
            atakora: { en: "Atakora", fr: "Atakora" },
            atlantic: { en: "Atlantic", fr: "Atlantique" },
            borgou: { en: "Borgou", fr: "Borgou" },
            collines: { en: "Collines", fr: "Collines" },
            couffo: { en: "Couffo", fr: "Couffo" },
            donga: { en: "Donga", fr: "Donga" },
            littoral: { en: "Littoral", fr: "Littoral" },
            mono: { en: "Mono", fr: "Mono" },
            oueme: { en: "Ouémé", fr: "Ouémé" },
            plateau: { en: "Plateau", fr: "Plateau" },
            zou: { en: "Zou", fr: "Zou" }
        },
        cities: {
            alibori: ["Kandi", "Malanville", "Banikoara", "Gogounou", "Segbana", "Karimama", "Angaradebou", "Founougo", "Birni-Lafia", "Sonsoro"],
            atakora: ["Natitingou", "Tanguiéta", "Boukoumbé", "Cobly", "Kérou", "Kouandé", "Matéri", "Péhunco", "Toukountouna", "Dassari"],
            atlantic: ["Abomey-Calavi", "Ouidah", "Allada", "Tori-Bossito", "Zè", "Toffo", "Sô-Ava", "Kpomassè", "Bopa", "Godomey"],
            borgou: ["Parakou", "N'Dali", "Bembéréké", "Sinendé", "Kalalé", "Tchaourou", "Nikki", "Pèrèrè", "Sérarou", "Biro"],
            collines: ["Dassa-Zoumè", "Savalou", "Bantè", "Glazoué", "Ouèssè", "Savè", "Logozohè", "Akofodjoulè", "Gbanlin", "Kpakpaza"],
            couffo: ["Aplahoué", "Djakotomey", "Dogbo", "Klouékanmè", "Lalo", "Toviklin", "Azovè", "Bopa", "Adjintimey", "Lokossa"],
            donga: ["Djougou", "Bassila", "Copargo", "Ouaké", "Anandana", "Barei", "Kolokondé", "Patargo", "Pélébina", "Serou"],
            littoral: ["Cotonou"],
            mono: ["Lokossa", "Athiémé", "Bopa", "Houéyogbé", "Grand-Popo", "Comè", "Adjohoun", "Avlo", "Agoué", "Sègbohouè"],
            oueme: ["Porto-Novo", "Adjara", "Avrankou", "Dangbo", "Sèmè-Podji", "Akpro-Missérété", "Bonou", "Adjarra", "Kétou", "Sakété"],
            plateau: ["Sakété", "Kétou", "Ifangni", "Pobè", "Adja-Ouèrè", "Igana", "Issaba", "Oké-Owo", "Tada", "Itadjèbou"],
            zou: ["Abomey", "Bohicon", "Agbangnizoun", "Covè", "Djidja", "Ouinhi", "Zogbodomey", "Za-Kpota", "Kpédékpo", "Sèhoun"]
        }
    },
    {
        country: { en: "Cameroon", fr: "Cameroun" },
        countryCode: "CM",
        phoneCode: "237",
        currency: "XAF",
        languages: ["fr", "en"],
        locale: "fr-CM",
        regions: {
            centre: { en: "Centre", fr: "Centre" },
            littoral: { en: "Littoral", fr: "Littoral" },
            west: { en: "West", fr: "Ouest" },
            north_west: { en: "North-West", fr: "Nord-Ouest" },
            south_west: { en: "South-West", fr: "Sud-Ouest" },
            north: { en: "North", fr: "Nord" },
            far_north: { en: "Far-North", fr: "Extrême-Nord" },
            adamawa: { en: "Adamawa", fr: "Adamaoua" },
            east: { en: "East", fr: "Est" },
            south: { en: "South", fr: "Sud" },
        },
        cities: {
            centre: ["Yaoundé", "Mbalmayo", "Obala", "Bafia", "Akonolinga", "Nkoteng", "Eseka", "Mfou", "Soa", "Monatélé", "Ngoumou", "Okola"],
            littoral: ["Douala", "Edéa", "Nkongsamba", "Loum", "Manjo", "Dibombari", "Yabassi", "Mbanga", "Penja", "Bonabéri", "Bonanjo"],
            west: ["Bafoussam", "Dschang", "Foumban", "Foumbot", "Bafang", "Bangangté", "Mbouda", "Koutaba", "Galim", "Bandjoun", "Kékem"],
            north_west: ["Bamenda", "Kumbo", "Ndop", "Fundong", "Wum", "Njinikom", "Belo", "Batibo", "Mbengwi", "Bafut"],
            south_west: ["Buea", "Limbe", "Kumba", "Tiko", "Mamfe", "Mutengene", "Muyuka", "Idenau", "Ekondo-Titi", "Mbonge"],
            north: ["Garoua", "Guider", "Pitoa", "Figuil", "Lagdo", "Rey Bouba", "Poli", "Tcholliré", "Bibemi", "Touroua"],
            far_north: ["Maroua", "Kousséri", "Mora", "Mokolo", "Kaélé", "Yagoua", "Guere", "Tokombéré", "Mindif", "Waza"],
            adamawa: ["Ngaoundéré", "Meiganga", "Tibati", "Banyo", "Tignère", "Ngaoui", "Dir", "Kontcha", "Galim-Tignère", "Mbakaou"],
            east: ["Bertoua", "Batouri", "Abong-Mbang", "Yokadouma", "Garoua-Boulaï", "Belabo", "Mindourou", "Nguelemendouka", "Messamena", "Dimako"],
            south: ["Ebolowa", "Kribi", "Ambam", "Campo", "Djoum", "Mvangan", "Sangmélima", "Zoétélé", "Meyomessala", "Bipindi"]
        }
    },

    {
        country: { en: "Burkina Faso", fr: "Burkina Faso" },
        regions: {
            boucle_du_mouhoun: { en: "Boucle du Mouhoun", fr: "Boucle du Mouhoun" },
            cascades: { en: "Cascades", fr: "Cascades" },
            centre: { en: "Centre", fr: "Centre" },
            centre_east: { en: "Centre-East", fr: "Centre-Est" },
            centre_north: { en: "Centre-North", fr: "Centre-Nord" },
            centre_west: { en: "Centre-West", fr: "Centre-Ouest" },
            centre_south: { en: "Centre-South", fr: "Centre-Sud" },
            east: { en: "East", fr: "Est" },
            hauts_bassins: { en: "Hauts-Bassins", fr: "Hauts-Bassins" },
            north: { en: "North", fr: "Nord" },
            plateau_central: { en: "Plateau-Central", fr: "Plateau-Central" },
            sahel: { en: "Sahel", fr: "Sahel" },
            south_west: { en: "South-West", fr: "Sud-Ouest" }
        },
        cities: {
            boucle_du_mouhoun: ["Dédougou", "Boromo", "Nouna", "Solenzo", "Tougan", "Toma", "Safané", "Bondokuy", "Korsimoro", "Yé"],
            cascades: ["Banfora", "Sindou", "Mangodara", "Niangoloko", "Sidéradougou", "Bérégadougou", "Ouo", "Dakoro", "Lémouroudougou", "Toussiana"],
            centre: ["Ouagadougou", "Komsilga", "Tanghin-Dassouri", "Saaba", "Pabré", "Ziniaré", "Koubri", "Loumbila", "Bingo", "Baskuy"],
            centre_east: ["Tenkodogo", "Garango", "Pouytenga", "Bittou", "Zabré", "Andemtenga", "Koupéla", "Dialgaye", "Bogandé", "Zoaga"],
            centre_north: ["Kaya", "Kongoussi", "Barsalogho", "Boussouma", "Boulsa", "Mané", "Pissila", "Rouko", "Sabcé", "Tougouri"],
            centre_west: ["Koudougou", "Réo", "Sabou", "Didyr", "Imasgo", "Nanoro", "Po", "Tenado", "Nandiala", "Palogo"],
            centre_south: ["Manga", "Pô", "Dakola", "Kompienga", "Guiaro", "Kayao", "Saponé", "Toécé", "Bindé", "Gogo"],
            east: ["Fada N’Gourma", "Diapaga", "Kantchari", "Bogandé", "Pama", "Gayeri", "Manni", "Tambaga", "Tansarga", "Madjoari"],
            hauts_bassins: ["Bobo-Dioulasso", "Banakeledaga", "Houndé", "Orodara", "Karangasso", "Toussianna", "Satiri", "Fo", "Kourinion", "Léna"],
            north: ["Ouahigouya", "Yako", "Gourcy", "Titao", "Séguénéga", "Thiou", "Barga", "Rollo", "Kalsaka", "Namissiguima"],
            plateau_central: ["Ziniaré", "Zorgho", "Boussé", "Mogtédo", "Absouya", "Andemtenga", "Nagsene", "Tensobtenga", "Imasgo", "Nioniogo"],
            sahel: ["Dori", "Djibo", "Sebba", "Gorom-Gorom", "Aribinda", "Tin-Akoff", "Falangountou", "Deou", "Markoye", "Oursi"],
            south_west: ["Gaoua", "Diébougou", "Batié", "Dano", "Kampti", "Gbomblora", "Legmoin", "Loropéni", "Midebdo", "Nako"]
        },
        countryCode: "BF",
        phoneCode: "226",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-BF"
    },

    {
        country: { en: "Côte d’Ivoire", fr: "Côte d’Ivoire" },
        regions: {
            abidjan: { en: "Abidjan", fr: "Abidjan" },
            bas_sassandra: { en: "Bas-Sassandra", fr: "Bas-Sassandra" },
            comoe: { en: "Comoé", fr: "Comoé" },
            denguele: { en: "Denguélé", fr: "Denguélé" },
            gôh_djiboua: { en: "Gôh-Djiboua", fr: "Gôh-Djiboua" },
            lacs: { en: "Lacs", fr: "Lacs" },
            lagunes: { en: "Lagunes", fr: "Lagunes" },
            montagnes: { en: "Montagnes", fr: "Montagnes" },
            savanes: { en: "Savanes", fr: "Savanes" },
            vallée_du_bandama: { en: "Vallée du Bandama", fr: "Vallée du Bandama" },
            woroba: { en: "Woroba", fr: "Woroba" },
            yamoussoukro: { en: "Yamoussoukro", fr: "Yamoussoukro" },
            zanzan: { en: "Zanzan", fr: "Zanzan" }
        },
        cities: {
            abidjan: ["Abidjan", "Yopougon", "Cocody", "Abobo", "Treichville", "Marcory", "Plateau", "Koumassi", "Port-Bouët", "Attécoubé"],
            bas_sassandra: ["San-Pédro", "Sassandra", "Tabou", "Grand-Béréby", "Soubré", "Meagui", "Fresco", "Dahiri", "Dibri", "Dogbo"],
            comoe: ["Abengourou", "Agnibilékrou", "Tanda", "Bondoukou", "Aboisso", "Ayamé", "Tiassalé", "Adiaké", "Noé", "Assinie"],
            denguele: ["Odienné", "Minignan", "Gbéléban", "Samatiguila", "Kaniasso", "Seydougou", "Bako", "Fengolo", "Madinani", "Tiémé"],
            gôh_djiboua: ["Gagnoa", "Divo", "Oumé", "Lakota", "Guibéroua", "Ouragahio", "Yopohué", "Zégo", "Dignago", "Hiré"],
            lacs: ["Yamoussoukro", "Toumodi", "Dimbokro", "Bocanda", "Tiébissou", "Kokoumbo", "Daoukro", "Abigui", "M’Bahiakro", "N’Zianouan"],
            lagunes: ["Dabou", "Grand-Lahou", "Jacqueville", "Bingerville", "Anyama", "Songon", "Alépé", "Bonoua", "Azaguié", "Grand-Bassam"],
            montagnes: ["Man", "Danané", "Biankouma", "Toulepleu", "Bangolo", "Duekoué", "Facobly", "Logoualé", "Zouan-Hounien", "Sipilou"],
            savanes: ["Korhogo", "Boundiali", "Ferkessédougou", "Tengréla", "Katiola", "M’Bengué", "Sinématiali", "Dikodougou", "Niellé", "Ouangolodougou"],
            vallée_du_bandama: ["Bouaké", "Béoumi", "Sakassou", "Botro", "Katiola", "Dabakala", "Niakaramandougou", "Tortiya", "Brobo", "M’Bahiakro"],
            woroba: ["Séguéla", "Mankono", "Touba", "Kani", "Gboguhé", "Dioulatiédougou", "Massala", "Worofla", "Djibrosso", "Foumbolo"],
            yamoussoukro: ["Yamoussoukro", "Attiégouakro", "Lolobo", "Kossou", "Abokouamékro", "Didievi", "Toumodi", "Tiébissou", "Didiévi", "Broukro"],
            zanzan: ["Bondoukou", "Bouna", "Tanda", "Transua", "Koun-Fao", "Assuéfry", "Sandégué", "Zanzra", "Boahia", "Soko"]
        },
        countryCode: "CI",
        phoneCode: "225",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-CI"
    },

    {
        country: { en: "Senegal", fr: "Sénégal" },
        regions: {
            dakar: { en: "Dakar", fr: "Dakar" },
            diourbel: { en: "Diourbel", fr: "Diourbel" },
            fatick: { en: "Fatick", fr: "Fatick" },
            kaffrine: { en: "Kaffrine", fr: "Kaffrine" },
            kaolack: { en: "Kaolack", fr: "Kaolack" },
            kedougou: { en: "Kédougou", fr: "Kédougou" },
            kolda: { en: "Kolda", fr: "Kolda" },
            louga: { en: "Louga", fr: "Louga" },
            matam: { en: "Matam", fr: "Matam" },
            saint_louis: { en: "Saint-Louis", fr: "Saint-Louis" },
            sedhiou: { en: "Sédhiou", fr: "Sédhiou" },
            tambacounda: { en: "Tambacounda", fr: "Tambacounda" },
            thies: { en: "Thiès", fr: "Thiès" },
            ziguinchor: { en: "Ziguinchor", fr: "Ziguinchor" }
        },
        cities: {
            dakar: ["Dakar", "Pikine", "Guédiawaye", "Rufisque", "Bargny", "Diamniadio", "Sebikotane", "Yoff", "Ouakam", "Ngor"],
            diourbel: ["Diourbel", "Touba", "Mbacké", "Bambey", "Ndindy", "Gawane", "Lambaye", "Ndoulo", "Dangalma", "Touba Toul"],
            fatick: ["Fatick", "Foundiougne", "Gossas", "Sokone", "Passy", "Niakhar", "Tattaguine", "Karang", "Mbirkilane", "Djilor"],
            kaffrine: ["Kaffrine", "Birkilane", "Malem Hodar", "Koungheul", "Nganda", "Diamagadio", "Boulel", "Gniby", "Mabo", "Touba Mbella"],
            kaolack: ["Kaolack", "Nioro du Rip", "Guinguinéo", "Keur Madiabel", "Ndiedieng", "Latmingué", "Sibassor", "Kahone", "Keur Socé", "Wack Ngouna"],
            kedougou: ["Kédougou", "Salemata", "Saraya", "Bandafassi", "Dimboli", "Ibel", "Fongolimbi", "Tomboronkoto", "Ninefecha", "Dindefelo"],
            kolda: ["Kolda", "Vélingara", "Médina Yoro Foulah", "Saré Bidji", "Pata", "Dialambéré", "Coumbacara", "Koulinto", "Sinthiou Bamambé", "Tankanto Escale"],
            louga: ["Louga", "Linguère", "Kébémer", "Dahra", "Nguène Sarr", "Coki", "Sagatta", "Thieppe", "Syer", "Ndande"],
            matam: ["Matam", "Ourossogui", "Thilogne", "Agnam", "Kanel", "Semmé", "Dembancané", "Orkadiéré", "Nabadji Civol", "Bokidiawé"],
            saint_louis: ["Saint-Louis", "Dagana", "Richard-Toll", "Podor", "Rosso", "Gandon", "Fass Ngom", "Ndioum", "Mbane", "Diama"],
            sedhiou: ["Sédhiou", "Bounkiling", "Goudomp", "Marsassoum", "Diannah Malary", "Djibanar", "Samine", "Diattacounda", "Tanaff", "Simbandi Brassou"],
            tambacounda: ["Tambacounda", "Bakel", "Goudiry", "Kidira", "Koumpentoum", "Dialacoto", "Missirah", "Netteboulou", "Boynguel Bamba", "Kothiary"],
            thies: ["Thiès", "Mbour", "Tivaouane", "Pout", "Kayar", "Joal-Fadiouth", "Fandène", "Keur Moussa", "Notto", "Ngaparou"],
            ziguinchor: ["Ziguinchor", "Bignona", "Oussouye", "Diouloulou", "Cap Skirring", "Thionck Essyl", "Sindian", "Niaguis", "Mlomp", "Tendouck"]
        },
        countryCode: "SN",
        phoneCode: "221",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-SN"
    },
    {
        country: { en: "Benin", fr: "Bénin" },
        regions: {
            alibori: { en: "Alibori", fr: "Alibori" },
            atakora: { en: "Atakora", fr: "Atacora" },
            atlantique: { en: "Atlantique", fr: "Atlantique" },
            borgou: { en: "Borgou", fr: "Borgou" },
            colline: { en: "Collines", fr: "Collines" },
            couffo: { en: "Couffo", fr: "Couffo" },
            donga: { en: "Donga", fr: "Donga" },
            littoral: { en: "Littoral", fr: "Littoral" },
            mono: { en: "Mono", fr: "Mono" },
            oueme: { en: "Ouémé", fr: "Ouémé" },
            plateau: { en: "Plateau", fr: "Plateau" },
            zou: { en: "Zou", fr: "Zou" }
        },
        cities: {
            alibori: ["Kandi", "Malanville", "Banikoara", "Gogounou", "Segbana", "Karimama", "Founougo", "Angaradébou", "Bensékou", "Bagou"],
            atakora: ["Natitingou", "Tanguiéta", "Boukoumbé", "Kérou", "Kouandé", "Matéri", "Cobly", "Péhunco", "Toukountouna", "Perma"],
            atlantique: ["Ouidah", "Allada", "Abomey-Calavi", "Tori-Bossito", "Zè", "Kpomassè", "Toffo", "Sô-Ava", "Avakpa", "Godomey"],
            borgou: ["Parakou", "N'Dali", "Tchaourou", "Bembéréké", "Kalalé", "Nikki", "Sinendé", "Pèrèrè", "Gogounou", "Okpara"],
            colline: ["Savalou", "Dassa-Zoumé", "Glazoué", "Savè", "Bantè", "Ouessè", "Logozohè", "Kpakpaza", "Gbanlin", "Thio"],
            couffo: ["Aplahoué", "Djakotomey", "Dogbo", "Klouékanmè", "Lalo", "Toviklin", "Azovè", "Adjintimey", "Bétoumey", "Lokossa"],
            donga: ["Djougou", "Bassila", "Copargo", "Ouaké", "Pabégou", "Manigri", "Onklou", "Anandana", "Kolokondé", "Barei"],
            littoral: ["Cotonou", "Akpakpa", "Fidjrossè", "Gbégamey", "Cadjèhoun", "Agla", "Jéricho", "Vedoko", "Houeyiho", "Midombo"],
            mono: ["Lokossa", "Athiémè", "Bopa", "Comè", "Grand-Popo", "Houéyogbé", "Agoué", "Adjaha", "Possotomè", "Djanglanmey"],
            oueme: ["Porto-Novo", "Adjarra", "Avrankou", "Dangbo", "Sèmè-Podji", "Bonou", "Akpro-Missérété", "Adjohoun", "Kétou", "Sakété"],
            plateau: ["Pobè", "Sakété", "Ifangni", "Kétou", "Adja-Ouèrè", "Ikpinlè", "Banigbé", "Oko-Akarè", "Issaba", "Towé"],
            zou: ["Abomey", "Bohicon", "Covè", "Zagnanado", "Za-Kpota", "Agbangnizoun", "Ouinhi", "Kpédékpo", "Lissazounmè", "Djidja"]
        },
        countryCode: "BJ",
        phoneCode: "229",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-BJ"
    },

    {
        country: { en: "Mali", fr: "Mali" },
        regions: {
            bamako: { en: "Bamako", fr: "Bamako" },
            gao: { en: "Gao", fr: "Gao" },
            kayes: { en: "Kayes", fr: "Kayes" },
            kidal: { en: "Kidal", fr: "Kidal" },
            koulikoro: { en: "Koulikoro", fr: "Koulikoro" },
            mopti: { en: "Mopti", fr: "Mopti" },
            segou: { en: "Ségou", fr: "Ségou" },
            sikasso: { en: "Sikasso", fr: "Sikasso" },
            taoudenit: { en: "Taoudénit", fr: "Taoudénit" },
            tombouctou: { en: "Tombouctou", fr: "Tombouctou" }
        },
        cities: {
            bamako: ["Bamako", "Kalaban-Coro", "Kati", "Dialakorodji", "Sangarébougou", "Moribabougou", "Faladié", "Niamakoro", "Badalabougou", "Lafiabougou"],
            gao: ["Gao", "Bourem", "Ansongo", "Tessit", "Talataye", "Gabero", "Tacharane", "Wabaria", "Bentia", "N'Tillit"],
            kayes: ["Kayes", "Bafoulabé", "Diéma", "Yélimané", "Kéniéba", "Kita", "Nioro", "Aourou", "Ambidédi", "Sadiola"],
            kidal: ["Kidal", "Abeibara", "Tessalit", "Tin-Essako", "Aguelhok", "Essouk", "Bogha", "In-Abelbel", "Tagrabat", "Takriza"],
            koulikoro: ["Koulikoro", "Kati", "Banamba", "Dioïla", "Kolokani", "Kangaba", "Fana", "Nyamina", "Massigui", "Siby"],
            mopti: ["Mopti", "Sévaré", "Bandiagara", "Djenné", "Douentza", "Koro", "Bankass", "Tenenkou", "Youwarou", "Hombori"],
            segou: ["Ségou", "Markala", "Bla", "Macina", "San", "Niono", "Pelengana", "Barouéli", "Konobougou", "Tominian"],
            sikasso: ["Sikasso", "Koutiala", "Bougouni", "Yanfolila", "Kolondiéba", "Kadiolo", "Zégoua", "Niena", "Misséni", "Wassoulou-Ballé"],
            taoudenit: ["Taoudénit", "Araouane", "Boujbeha", "Foum Elba", "Achouratt", "Al Ourche", "Timi", "Tindirma", "Agouni", "Bouzou"],
            tombouctou: ["Tombouctou", "Diré", "Goundam", "Niafunké", "Douékiré", "Ber", "Bambara Maoudé", "Saraféré", "Tonka", "Rharous"]
        },
        countryCode: "ML",
        phoneCode: "223",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-ML"
    },

    {
        country: { en: "Niger", fr: "Niger" },
        regions: {
            agadez: { en: "Agadez", fr: "Agadez" },
            diffa: { en: "Diffa", fr: "Diffa" },
            dosso: { en: "Dosso", fr: "Dosso" },
            maradi: { en: "Maradi", fr: "Maradi" },
            niamey: { en: "Niamey", fr: "Niamey" },
            tahoua: { en: "Tahoua", fr: "Tahoua" },
            tillaberi: { en: "Tillabéri", fr: "Tillabéri" },
            zinder: { en: "Zinder", fr: "Zinder" }
        },
        cities: {
            agadez: ["Agadez", "Arlit", "Tchirozérine", "Ingall", "Iférouane", "Timia", "Dabaga", "Iferouane", "Aouderas", "Assamaka"],
            diffa: ["Diffa", "N'Guigmi", "Bosso", "Maine-Soroa", "Goudoumaria", "Chétimari", "Kablewa", "Toumour", "Foulatari", "Barwa"],
            dosso: ["Dosso", "Gaya", "Birni N'Gaouré", "Loga", "Tibiri", "Falmey", "Dioundiou", "Matankari", "Dogonkiria", "Kiota"],
            maradi: ["Maradi", "Tessaoua", "Guidan Roumdji", "Aguié", "Madarounfa", "Mayahi", "Dakoro", "Dan Issa", "Chadakori", "Saé Saboua"],
            niamey: ["Niamey", "Niamey I", "Niamey II", "Niamey III", "Niamey IV", "Niamey V", "Kirkissoye", "Lazaret", "Yantala", "Goudel"],
            tahoua: ["Tahoua", "Birni N'Konni", "Madaoua", "Bouza", "Illéla", "Keita", "Abalak", "Tchintabaraden", "Tamaske", "Affala"],
            tillaberi: ["Tillabéri", "Say", "Ouallam", "Téra", "Kollo", "Ayorou", "Banibangou", "Gothèye", "Torodi", "Filingué"],
            zinder: ["Zinder", "Mirriah", "Magaria", "Matamèye", "Dungass", "Takeita", "Kantché", "Tanout", "Gouré", "Belbédji"]
        },
        countryCode: "NE",
        phoneCode: "227",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-NE"
    },

    {
        country: { en: "Togo", fr: "Togo" },
        regions: {
            centrale: { en: "Central", fr: "Centrale" },
            kara: { en: "Kara", fr: "Kara" },
            maritime: { en: "Maritime", fr: "Maritime" },
            plateaux: { en: "Plateaux", fr: "Plateaux" },
            savanes: { en: "Savanes", fr: "Savanes" }
        },
        cities: {
            centrale: ["Sokodé", "Tchamba", "Sotouboua", "Blitta", "Kparatao", "Aléhéridé", "Bassar", "Kéméni", "Koumondé", "Niamtougou"],
            kara: ["Kara", "Bassar", "Bafilo", "Niamtougou", "Kandé", "Pagouda", "Guérin-Kouka", "Kétao", "Lama-Kara", "Pya"],
            maritime: ["Lomé", "Aného", "Tsévié", "Vogan", "Tabligbo", "Afagnan", "Kpémé", "Baguida", "Kévé", "Noépé"],
            plateaux: ["Atakpamé", "Kpalimé", "Badou", "Notsé", "Amlamé", "Kpélé", "Agnou", "Elavagnon", "Kouma-Konda", "Yikpa"],
            savanes: ["Dapaong", "Mango", "Tandjouaré", "Gando", "Mandouri", "Barkoissi", "Kpendjal", "Naki-Est", "Tône", "Galangachi"]
        },
        countryCode: "TG",
        phoneCode: "228",
        currency: "XOF",
        languages: ["fr"],
        locale: "fr-TG"
    },

    {
        country: { en: "Guinea-Bissau", fr: "Guinée-Bissau" },
        regions: {
            bafata: { en: "Bafatá", fr: "Bafatá" },
            biombo: { en: "Biombo", fr: "Biombo" },
            bolama: { en: "Bolama", fr: "Bolama" },
            cacheu: { en: "Cacheu", fr: "Cacheu" },
            gabu: { en: "Gabú", fr: "Gabú" },
            oio: { en: "Oio", fr: "Oio" },
            quinara: { en: "Quinara", fr: "Quinara" },
            tombali: { en: "Tombali", fr: "Tombali" }
        },
        cities: {
            bafata: ["Bafatá", "Contuboel", "Bambadinca", "Xitole", "Cosse", "Sare Bacar", "Béli", "Sonaco", "Boe", "Forombal"],
            biombo: ["Quinhamel", "Safim", "Prábis", "Biombo", "Ilonde", "Enxude", "Bijimita", "Mansôa", "Bandim", "Calequisse"],
            bolama: ["Bolama", "Bubaque", "Caravela", "Uno", "Empada", "Soga", "Formosa", "Arvoredo", "Bubaque Velho", "Ancelmo"],
            cacheu: ["Cacheu", "São Domingos", "Farim", "Bigene", "Bula", "Caió", "Canchungo", "Bacine", "Jobel", "Ilhéu"],
            gabu: ["Gabú", "Pitche", "Sonaco", "Beli", "Boé", "Contuboel", "Sare Cubé", "Beli", "N’Fanda", "Pirada"],
            oio: ["Farim", "Mansôa", "Nhacra", "Bissorã", "Ilonde", "Bigene", "Mansaba", "Jumbembem", "Tite", "Bolama"],
            quinara: ["Buba", "Empada", "Fulacunda", "Tite", "Bissora", "Iemberém", "Bissassuma", "Mampata", "Cacine", "Catio"],
            tombali: ["Catió", "Cacine", "Bedanda", "Komo", "Quebo", "Canchungo", "Iemberém", "Bissauzinho", "Ilhéu", "Gabu"]
        },
        countryCode: "GW",
        phoneCode: "245",
        currency: "XOF",
        languages: ["pt"],
        locale: "pt-GW"
    }
]

export const LANG_LABEL = {
    fr: 'Français',
    en: 'English',
    pt: 'Português',
    es: 'Español',
    ar: 'العربية',
    sg: 'Sängö' // sango label (approx)
};