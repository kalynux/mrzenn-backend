import { COLLECTION, NOTIFICATION_TYPE, ORDER_STATUS, PLAN_STATUS, PLAN_TYPE, ROLE } from "../constants/db.constant.js";
import { appInfo, LANG_LABEL, SERVICED_COUNTRIES, } from "../constants/utils.constant.js";
import DBManager from "../managers/db.manager.js";
import enc from "../managers/enc.manager.js";
import Utility from "../utils/util.js";
import { Common } from "./common.service.js";
import { cameroonRegions, formatMessage, helpCommandMessage, notificationMessage, textMessage } from "./message.service.js";
import bcrypt from 'bcrypt';
import { UserService } from "./user.service.js";
import { CartService } from "./cart.service.js";
import { OrderService } from "./order.service.js";
import { createToken } from "./token.service.js";
import User from "../models/user.jovi.model.js";
// import aiModelsData from "../data/ai_models.json" assert { type: "json" };
import { readFileSync } from 'fs';
import { AdsService } from "./ads.service.js";
import Users from "../models/user.jovi.model.js";
import redisClient from "../managers/redis.manager.js";
import got from "got";
import { ProductService } from "./product.service.js";
const aiModelsData = JSON.parse(readFileSync(new URL('../data/ai_models.json', import.meta.url)));

export class WhatsappService {
    static #messageId = null;
    constructor(req, res, next) {
        this.db = new DBManager();
        this.utils = new Utility();
        this.userService = new UserService();
        this.restrictions = { __v: 0, createdAt: 0, updatedAt: 0 };
        this.redis = redisClient;
        this.openConvoTime = 23 * 60 * 60;
        this.user = {};
    }

    static set messageId(id) {
        this.#messageId = id;
    }

    // Static getter
    static get messageId() {
        return this.#messageId;
    }

    // FUNCTIONS
    // FUNCTIONS
    // FUNCTIONS

    async isNewMessage(messagesId) {
        const key = `whatsapp_message_id:${messagesId}`
        const exists = await this.redis.exists(key);
        if (exists === 1) {
            return false;
        } else {
            await this.redis.set(key, 'processed');
            await this.redis.expire(key, 2 * 60 * 60); // Set 2h TTL
            return true;
        }
    }

    async isWithin24hrWindow(customerNumber) {
        const key = `whatsapp:${customerNumber}`;
        const exists = await this.redis.exists(key);
        return exists === 1;
    }

    async hasSendTemplate(customerNumber, template) {
        const key = `whatsapp:${template}:${customerNumber}`;
        const exists = await this.redis.get(key);
        if (exists) {
            return true
        } else {
            await this.redis.set(key, 1);
            await this.redis.expire(key, this.openConvoTime);
            return false
        }
    }

    // async savedUserConversation({ message, response, type }) {
    //     const product = await this.getProductFromStorage()

    //     const savedTypes = ['error', 'ai']

    //     return await this.db.updateOne({
    //         modelName: COLLECTION.ACTIVITY,
    //         filters: { "user.whatsapp": this.user.phone, ...(product && !product.error ? { productId: product._id, vendorId: product.vendor_id._id } : {}) },
    //         updateData: {
    //             "user.name": this.user.name,
    //             '$push': {
    //                 messages: {
    //                     user: message,
    //                     bot: response,
    //                     type,
    //                     createdAt: new Date()
    //                 }
    //             }
    //         },
    //         restrictions: this.restrictions,
    //         option: { upsert: true }
    //     })
    // }

    async getProductByCode(product_code) {
        if (!product_code) throw new Error('PRODUCT_CODE_REQUIRED');

        // **** should get product from redis cache first before querying the db then store in redis if it is used frequently
        const { data: product, status } = await this.db.getOneWithRefs({
            modelName: COLLECTION.PRODUCTS_V1,
            filters: { product_code },
            restrictions: this.restrictions,
            refs: [
                { path: 'vendor_id', select: 'name logo language whatsapp shopName' },
                { path: 'delivery_agents.agents', select: 'name region logo whatsapp isVerify delivery_fee shopName' }
            ]
        })

        if (status === 'error') throw new Error('ERROR_FETCHING_PRODUCT');
        if (!product) throw new Error('PRODUCT_NOT_FOUND');

        // save the user's most recent product called in redis and the db even if it is not active as to recall in case it change to active afterward (set by vendor)
        await this.upsertUserConvoInfo({
            cxPhone: this.user.phone,
            info: { recent_product_code: product.product_code }
        });
        await Users.findOneAndUpdate(
            { "wa_binding.wa_phone_id": this.user.phone },
            {
                $set: {
                    "recent_product_code": product.product_code,
                }
            }
        );

        // only active and available products are returned:**** should be use only in some commands that need to show active/available products eg; product, faq, gallery, etc
        // if (!product.is_active) throw new Error('ERROR_INACTIVE_PRODUCT');
        // if (this.user.region && !product.is_available[this.user.region]) throw new Error('ERROR_UNAVAILABLE_PRODUCT');

        return product
    }

    async getVendorById(vendorId) {
        const { data: vendor, status } = await this.db.getOne({
            modelName: COLLECTION.VENDORS,
            filters: { _id: vendorId },
            restrictions: this.restrictions,
        })

        if (status === 'error') throw new Error('VENDOR_FETCHING');
        if (!vendor) throw new Error('VENDOR_NOT_FOUND');

        return vendor
    }

    async getMoreVendorProduct(vendorId) {
        const { data: products, status } = await this.db.getManyWithRefs({
            modelName: COLLECTION.PRODUCTS,
            filters: { vendorId },
            restrictions: this.restrictions,
            refs: [
                { path: 'vendorId', select: 'name' },
                { path: 'deliveryAgentId', select: 'name delivery_fee' }
            ]
        })

        if (status === 'error') throw new Error('MORE_PRODUCTS_FETCHING');
        if (!products) throw new Error('MORE_PRODUCTS_NOT_FOUND');

        return products
    }

    async cmd_product(code, content) {

        const product = await this.getProductByCode(content)

        // only active and available products are returned
        if (!product.is_active) throw new Error('ERROR_INACTIVE_PRODUCT');
        // if (this.user.region && !product.is_available[this.user.region]) throw new Error('ERROR_UNAVAILABLE_PRODUCT');

        console.log("vendor info", JSON.stringify(product, null, 2))
        // const footer = textMessage.footer_vendor[this.user.lang].replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id.name)


        // const message = {
        //     message: (textMessage.productBodyMessage[this.user.lang])
        //         .replace('{{product.name}}', `*${product.name}*\n\n`)
        //         .replace('{{product.price}}', '💰 _' + textMessage.price[this.user.lang] + '_: `' + product.price + ' FCFA`\n')
        //         .replace('{{product.product_code}}', product.product_code)
        //         .replace('{{product.delivery_fee}}', product.hasDeliveryFee ? textMessage.free[this.user.lang] : `${product.deliveryAgentId._id ? `${product.deliveryAgentId.delivery_fee.standard} FCFA` : ''}`)
        //         .replace('{{product.region}}', product.region.map(reg => cameroonRegions[reg] ? cameroonRegions[reg][this.user.lang] : reg).join(', '))
        //         .replace('{{product.description}}', this.utils.getShortText(product.description, 710))
        //         .replace('{{product.delivery_methods}}', `\n${product.deliveryMethods.map(text => `•    ${textMessage[text][this.user.lang]}`).join('\n')} \n`)
        //         .replace('{{product.payment_methods}}', `\n${product.paymentOptions.map(text => `•    ${textMessage[text][this.user.lang]}`).join('\n')} \n`),
        //     type: 'button',
        //     header: {
        //         type: "image",
        //         image: {
        //             link: product.image[0]
        //         }
        //     },
        //     footer: {
        //         text: this.utils.getShortText(footer, 60)
        //     },
        //     buttons: [
        //         {
        //             type: "reply",
        //             reply: {
        //                 id: `@interested:${product.product_code}`,
        //                 title: textMessage.interestedBtn[this.user.lang]
        //             }
        //         },
        //         {
        //             type: "reply",
        //             reply: {
        //                 id: `@more_options:${product.product_code}`,
        //                 title: textMessage.moreOptionBtn[this.user.lang]
        //             }
        //         }
        //     ]
        // }
        const pdtService = new ProductService();

        const message = pdtService._createSingleProductTemplate({ product, lang: this.user.lang, compactMode: false, region: this.user.region })

        return message
    }

    // **** implement the update region command just like lang update command. We must call it from the userService as it can also be updated from the frontend
    async cmd_lang(code, content) {
        if (!content) {
            const normalized = this.userService.normalizePhone(this.user.phone);

            if (!normalized) throw new Error('INVALID_PHONE_NUMBER');

            const detectedCountry = this.userService.detectCountryFromPhone(normalized);
            const options = detectedCountry.languages.map(code => ({ code, label: LANG_LABEL[code] || code }));
            const template = this.userService.buildLanguageListTemplate(options, this.user.lang, this.user.name);
            return formatMessage(template, 'interactive');
        };

        this.user = {
            ...this.user,
            lang: typeof content === 'string' ? content : JSON.stringify(content)
        }

        console.log('continuing')

        await this.upsertUserConvoInfo({ cxPhone: this.user.phone, info: { lang: content } });

        await this.userService.updateUserLanguage(this.user.phone, content);

        // no need to reponse on No product in context as we are dealing with language update only
        // *** if we have a product in context but it is not active. will it still display after language update?
        // const product = await this.getProductFromStorage()

        // const productText = `\n\n${textMessage.clickTheProductBtn[this.user.lang].replace('{{product}}', `*${product?.name}*`)}`

        const region = SERVICED_COUNTRIES.filter(country => country.countryCode.toUpperCase() === this.user.country_code.toUpperCase())[0]?.regions[this.user.region][this.user.lang]
        // console.log({ region, filtered_result: SERVICED_COUNTRIES.filter(country => country.countryCode.toUpperCase() === this.user.country_code.toUpperCase()), user_country_code: this.user.country_code, lang: this.user.lang, region: this.user.region })
        const message = textMessage.languageUpdatedMessage[this.user.lang].replace('{{region}}', region);
        return formatMessage(message, 'text')
    }

    async cmd_region(code, content) {
        if (!content) {
            const normalized = this.userService.normalizePhone(this.user.phone);

            if (!normalized) throw new Error('INVALID_PHONE_NUMBER');

            const detectedCountry = this.userService.detectCountryFromPhone(normalized);
            const options = Object.keys(detectedCountry.regions).map(key => ({ code: key, label: detectedCountry.regions[key][this.user.lang] || key }));
            const template = this.userService.buildRegionListTemplate(options, this.user.lang);
            return formatMessage(template, 'interactive');
        };


        this.user = {
            ...this.user,
            region: typeof content === 'string' ? content : JSON.stringify(content)
        }

        await this.upsertUserConvoInfo({ cxPhone: this.user.phone, info: { region: content } });

        await this.userService.updateUserRegion(this.user.phone, content);


        const message = textMessage.regionUpdatedMessage[this.user.lang];
        return formatMessage(message, 'text')
    }

    async cmd_interested(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        // Prepare delivery options based on product availability
        if (product.deliveryMethods.length === 1) {
            return await this[product.deliveryMethods[0]](product.deliveryMethods[0], content)
        } else {
            const message = {
                type: 'button',
                message: textMessage.chooseHowToGet[this.user.lang].replace('{{product.name}}', product.name),
                buttons: product.deliveryMethods.map(method => ({
                    type: 'reply',
                    reply: {
                        id: `@${method}:${product.product_code}`,
                        title: textMessage[method][this.user.lang]
                    }
                }))
            }
            return this.succeed(formatMessage(message, 'interactive'));
        }
    }

    async cmd_home_delivery(code, content, pdt) {
        const product = pdt || await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        if (!product.deliveryAgentId) return this.failed('NO_DELIVERY_OPTION')

        const url = new URL(`${appInfo.client_url}/user/delivery/${product._id}`);
        url.searchParams.set('code', product.product_code);
        url.searchParams.set('tel', this.user.phone);
        url.searchParams.set('name', this.user.name || '')
        url.searchParams.set('lang', this.user.lang || '')

        const message = {
            type: 'cta_url',
            header: { type: 'text', text: textMessage.home_delivery[this.user.lang] },
            message: textMessage.deliveryFormMessage[this.user.lang].replace('{{product.name}}', product.name),
            cta_url: {
                name: 'cta_url',
                parameters: {
                    display_text: textMessage.deliveryFormButton[this.user.lang],
                    url: url.toString()
                }
            }
        }
        return this.succeed(formatMessage(message, 'interactive'));
    }

    async handleDeliveryConfirmation(userPhone, productCode, token) {
        // Verify the token
        if (!this.validateDeliveryToken(token)) {
            return this.failed('Invalid delivery token');
        }

        const product = this.getProductFromStorage(productCode);
        if (!product) {
            return this.failed('Product not found');
        }

        // Send confirmation message
        await this.sendMessage(userPhone, formatMessage({
            text: this.user.lang === 'fr'
                ? `✅ Merci! Votre demande de livraison pour ${product.name} a été reçue. Notre agent vous contactera sous 24h.`
                : `✅ Thank you! Your delivery request for ${product.name} has been received. Our agent will contact you within 24h.`
        }, 'text'));

        // Notify vendor (optional)
        // await this.notifyVendor(product.vendor_id, {
        //     product: productCode,
        //     customer: userPhone,
        //     token: token
        // });

        return { success: true };
    }

    async cmd_pickup(code, content, pdt) {
        const product = pdt || await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        if (!product.pickupAddress) return this.failed('NO_PICKUP_ADDRESS')

        const message = {
            type: 'button',
            header: { type: 'text', text: textMessage.pickup[this.user.lang] },
            message: textMessage.pickupProductAtAddress[this.user.lang].replace('{{product.name}}', product.name).replace('{{product.pickupAddress}}', product.pickupAddress),
            footer: { text: this.utils.getShortText(textMessage.contactInfoForPickup[this.user.lang].replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id.name), 60) },
            buttons: [{
                type: 'reply',
                reply: {
                    id: `@vendor_contact:${product.product_code}`,
                    title: textMessage.supplierContact[this.user.lang]
                }
            }]
        }
        return this.succeed(formatMessage(message, 'interactive'));
    }

    async cmd_more_options(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        const message = product
            ?
            {
                message: textMessage.moreOptionDescription[this.user.lang]
                    .replace('{{product}}', product.name),
                type: 'list',
                button: textMessage.optionsList[this.user.lang],
                sections: [
                    {
                        title: textMessage.productOptions[this.user.lang],
                        rows: [
                            {
                                id: `/view_gallery:${product.product_code}`,
                                title: `🖼️ ${textMessage.viewGallery[this.user.lang]}`,
                                description: textMessage.viewGalleryDescription[this.user.lang]
                                    .replace('{{product.name}}', productName),
                            },
                            {
                                id: `/view_faqs:${product.product_code}`,
                                title: `❓ ${textMessage.viewFaq[this.user.lang]}`,
                                description: textMessage.viewFaqDescription[this.user.lang]
                                    .replace('{{product.name}}', productName),
                            },
                        ]
                    },
                    {
                        title: textMessage.contacts[this.user.lang],
                        rows: [
                            {
                                id: `/vendor_contact:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.supplierContact[this.user.lang], 24),
                                description: textMessage.supplierContactDesc[this.user.lang].replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id.name),
                            },
                            {
                                id: `/more_from_vendor:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.moreFromSupplier[this.user.lang], 24),
                                description: textMessage.moreFromSupplierDesc[this.user.lang].replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id.name),
                            }
                        ]
                    }
                ]
            }
            :
            textMessage.noProductInContext[this.user.lang]

        return this.succeed(formatMessage(message, product ? 'interactive' : 'text'));
    }

    async cmd_view_gallery(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        if (!product.gallery || product.gallery.length === 0) {
            const message = {
                type: 'button',
                message: textMessage.noGalleryFound[this.user.lang].replace('{{product.name}}', product.name),
                buttons: [
                    {
                        type: "reply",
                        reply: {
                            id: `/more_options:${product.product_code}`,
                            title: textMessage.moreOptionBtn[this.user.lang]
                        }
                    },
                    {
                        type: "reply",
                        reply: {
                            id: `/interested:${product.product_code}`,
                            title: textMessage.interestedBtn[this.user.lang]
                        }
                    },
                ]
            };
            return this.succeed(formatMessage(message, 'interactive'));
        }

        // Prepare all gallery images first
        const imageMessages = product.gallery.map(imageUrl => ({
            link: imageUrl
        }));

        const buttonMessage = {
            type: 'button',
            message: textMessage.galleryMessage[this.user.lang].replace('{{product.name}}', product.name),
            buttons: [
                {
                    type: "reply",
                    reply: {
                        id: `/more_options:${product.product_code}`,
                        title: textMessage.moreOptionBtn[this.user.lang]
                    }
                },
                {
                    type: "reply",
                    reply: {
                        id: `/interested:${product.product_code}`,
                        title: textMessage.interestedBtn[this.user.lang]
                    }
                },
            ]
        }

        // Combine all messages (images + buttons)
        const allMessages = [
            ...imageMessages.map(msg => formatMessage(msg, 'image')),
            formatMessage(buttonMessage, 'interactive')
        ];
        return this.succeed(allMessages)
    }

    async cmd_approved_ads(code, content) {
        const ads = new AdsService();
        return this.succeed(await ads.approveAd({ phone: this.user.phone, lang: this.user.lang, region: this.user.region }))
    }

    async cmd_view_faqs(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        if (!product.faqs || product.faqs.length === 0) {
            const message = {
                type: 'button',
                message: textMessage.noFaqFound[this.user.lang].replace('{{product.name}}', product.name),
                buttons: [
                    {
                        type: "reply",
                        reply: {
                            id: `@more_options:${product.product_code}`,
                            title: textMessage.moreOptionBtn[this.user.lang]
                        }
                    },
                    {
                        type: "reply",
                        reply: {
                            id: `@interested:${product.product_code}`,
                            title: textMessage.interestedBtn[this.user.lang]
                        }
                    },
                ]
            };
            return this.succeed(formatMessage(message, 'interactive'));
        }

        // Build the FAQ text with proper formatting
        const faqText = product.faqs.map((faq, index) =>
            `*${index + 1}. ${faq.question}*\n> ${faq.answer}\n`
        ).join('\n');

        const fullMessage = {
            type: 'button',
            message: `*${product.name} - FAQs*\n\n${faqText}\n`,
            buttons: [
                {
                    type: "reply",
                    reply: {
                        id: `@more_options:${product.product_code}`,
                        title: textMessage.moreOptionBtn[this.user.lang]
                    }
                },
                {
                    type: "reply",
                    reply: {
                        id: `@interested:${product.product_code}`,
                        title: textMessage.interestedBtn[this.user.lang]
                    }
                },
            ]
        }

        return this.succeed(formatMessage(fullMessage, 'interactive'));
    }

    async cmd_vendor_contact(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return formatMessage(message, 'text');
        } else if (product && product?.error) {
            return product
        }

        const vendor = await this.getVendorById(product.vendor_id._id);
        if (typeof vendor === 'string') return this.failed(vendor)


        const contact = [
            {
                addresses: vendor.address ? [{
                    street: vendor.address,
                }] : [],
                emails: vendor.email ? [{
                    email: vendor.email,
                }] : [],
                name: {
                    formatted_name: vendor.name,
                    first_name: vendor.name,
                    last_name: vendor.name
                },
                phones: [{
                    phone: vendor.whatsapp,
                    wa_id: vendor.whatsapp.replace('+', '')
                }],
            }
        ]

        // redisplay the informations with buttons
        const contactInfo = [
            `*${vendor.name}*`,
            vendor.phone ? `📞 ${textMessage.phone[this.user.lang]}: ${vendor.phone}` : null,
            vendor.whatsapp ? `💬 ${textMessage.whatsapp[this.user.lang]}: ${vendor.whatsapp}` : null,
            vendor.email ? `✉️ ${textMessage.email[this.user.lang]}: ${vendor.email}` : null,
            vendor.address ? `📍 ${textMessage.address[this.user.lang]}: ${vendor.address}` : null
        ].filter(Boolean).join('\n');

        // const messageText = this.user.lang === 'fr'
        //     ? `*Coordonnées du vendeur:*\n\n${contactInfo}\n\nContactez-les directement pour toute question.`
        //     : `*Vendor Contact:*\n\n${contactInfo}\n\nContact them directly for inquiries.`;

        const msgText = textMessage.vendorContactInfo[this.user.lang].replace('{{contact_info}}', contactInfo)

        // const buttonMessage = {
        //     type: 'button',
        //     message: messageText,
        //     // update the buttons to show "vendor shop" link
        //     buttons: [
        //         {
        //             type: "reply",
        //             reply: {
        //                 id: `@more_options:${product.product_code}`,
        //                 title: textMessage.moreOptionBtn[this.user.lang]
        //             }
        //         },
        //         {
        //             type: "reply",
        //             reply: {
        //                 id: `@interested:${product.product_code}`,
        //                 title: textMessage.interestedBtn[this.user.lang]
        //             }
        //         }, 
        //     ]
        // }

        const url = new URL(`${appInfo.client_url}/shop/${"vendor_shop_code"}`);
        const buttonMessage2 = {
            type: 'cta_url',
            message: msgText,
            cta_url: {
                name: 'cta_url',
                parameters: {
                    display_text: textMessage.vendorShopBtn[this.user.lang],
                    url: url.toString()
                }
            }
        };

        const message = [formatMessage(contact, 'contacts'), formatMessage(buttonMessage2, 'interactive')]

        return message;

    }

    async cmd_more_from_vendor(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        const products = await this.getMoreVendorProduct(product.vendor_id._id)
        if (typeof products === 'string') return this.failed(products)

        const message = product
            ?
            {
                type: 'list',
                header: {
                    type: 'text',
                    text: this.user.lang === 'fr'
                        ? `Plus de ${product.vendor_id?.shopName || product.vendor_id.name}`
                        : `More from ${product.vendor_id?.shopName || product.vendor_id.name}`
                },
                message: this.user.lang === 'fr'
                    ? "Choisissez un produit:"
                    : "Choose a product:",
                // action: {
                button: this.user.lang === 'fr' ? "Voir Produits" : "View Products",
                sections: [{
                    title: this.user.lang === 'fr' ? "Produits" : "Products",
                    rows: products.map(product => ({
                        id: `@product:${product.product_code}`,
                        title: this.utils.getShortText(product.name, 24),
                        description: this.utils.getShortText(product.description, 24),
                    }))
                }]
                // }
            }
            :
            textMessage.noProductInContext[this.user.lang]

        return this.succeed(formatMessage(message, product ? 'interactive' : 'text'));
    }

    // E-COMMERCE COMMANDS // E-COMMERCE COMMANDS // E-COMMERCE COMMANDS
    async cmd_cart(code, content) {
        try {
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            const cartService = new CartService();
            const summary = await cartService.getCartSummary({ userId: user._id });

            const tokenDoc = await createToken({ userId: user._id, phone: this.user.phone, purpose: 'cart_link', payload: { user_id: String(user._id), phone: this.user.phone }, ttlSeconds: 600 });
            const url = new URL(`${appInfo.client_url}/cart`);
            url.searchParams.set('token', tokenDoc.token);

            const itemsText = summary.items.map((it, i) => `${i + 1}. ${it.name} x${it.qty}`).join('\n');
            const body = this.user.lang === 'fr'
                ? (itemsText ? `Votre panier (Top 3):\n${itemsText}` : `Votre panier est vide.`)
                : (itemsText ? `Your cart (Top 3):\n${itemsText}` : `Your cart is empty.`);

            const message = {
                type: 'cta_url',
                header: { type: 'text', text: this.user.lang === 'fr' ? 'Panier' : 'Cart' },
                message: body,
                cta_url: {
                    name: 'cta_url',
                    parameters: {
                        display_text: this.user.lang === 'fr' ? 'Ouvrir le panier' : 'Open cart',
                        url: url.toString()
                    }
                }
            };
            return this.succeed(formatMessage(message, 'interactive'));
        } catch (e) {
            return this.failed('ERROR_CART');
        }
    }


    async cmd_buy_now(code, content) {
        try {
            const product_code = (content || '').trim();
            if (!product_code) return this.failed('PRODUCT_CODE_REQUIRED');
            const product = await this.getProductByCode(product_code);
            if (!product.is_active) throw new Error('ERROR_INACTIVE_PRODUCT');
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            const tokenDoc = await createToken({ userId: user._id, phone: this.user.phone, purpose: 'buy_now', payload: { product_id: String(product._id), phone: this.user.phone }, ttlSeconds: 22 * 60 * 60 });
            const url = new URL(`${appInfo.client_url}/buy-now`);
            url.searchParams.set('token', tokenDoc.token);
            const message = {
                type: 'cta_url',
                header: { type: 'text', text: this.user.lang === 'fr' ? 'Acheter maintenant' : 'Buy Now' },
                message: this.user.lang === 'fr' ? 'Cliquez sur le lien ci-dessous pour passer commande et effectuer le paiement.' : 'Click the link below to place your order and make payment.',
                cta_url: {
                    name: 'cta_url',
                    parameters: {
                        display_text: this.user.lang === 'fr' ? 'Acheter maintenant' : 'Buy Now',
                        url: url.toString()
                    }
                }
            };
            return this.succeed(formatMessage(message, 'interactive'));
        } catch (e) {
            return this.failed('ERROR_BUY_NOW');
        }
    }

    async cmd_add_to_cart(code, content) {
        try {
            const product_code = (content || '').trim();
            if (!product_code) return this.failed('PRODUCT_CODE_REQUIRED');
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            const cartService = new CartService();
            await cartService.addItem({ userId: user._id, phone: this.user.phone, product_code, qty: 1 });

            const tokenDoc = await createToken({ userId: user._id, phone: this.user.phone, purpose: 'cart_link', payload: { user_id: String(user._id), phone: this.user.phone }, ttlSeconds: 600 });
            const url = new URL(`${appInfo.client_url}/cart`);
            url.searchParams.set('token', tokenDoc.token);

            const message = {
                type: 'cta_url',
                header: { type: 'text', text: this.user.lang === 'fr' ? 'Ajouté au panier' : 'Added to cart' },
                message: this.user.lang === 'fr' ? 'Révisez et validez votre panier.' : 'Review and confirm your cart.',
                cta_url: {
                    name: 'cta_url',
                    parameters: { display_text: this.user.lang === 'fr' ? 'Ouvrir le panier' : 'Open cart', url: url.toString() }
                }
            };
            return this.succeed(formatMessage(message, 'interactive'));
        } catch (e) {
            return this.failed('ERROR_ADD_TO_CART');
        }
    }

    async cmd_my_orders(code, content) {
        try {
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            const orderService = new OrderService();
            const orders = await orderService.getRecentOrders({ userId: user._id, limit: 3 });

            const tokenDoc = await createToken({ userId: user._id, phone: this.user.phone, purpose: 'orders_view', payload: { user_id: String(user._id), phone: this.user.phone }, ttlSeconds: 600 });
            const url = new URL(`${appInfo.client_url}/orders`);
            url.searchParams.set('token', tokenDoc.token);

            if (!orders.length) {
                const msg = this.user.lang === 'fr' ? "Vous n'avez aucune commande." : 'You have no orders.';
                const message = {
                    type: 'cta_url',
                    header: { type: 'text', text: this.user.lang === 'fr' ? 'Commandes' : 'Orders' },
                    message: msg,
                    cta_url: {
                        name: 'cta_url',
                        parameters: {
                            display_text: this.user.lang === 'fr' ? 'Voir commandes' : 'View orders',
                            url: url.toString()
                        }
                    }
                };
                return this.succeed(formatMessage(message, 'interactive'));
            }

            const lines = orders.map((o) => `• ${o.order_code} - ${o.status} - ${new Date(o.createdAt).toLocaleDateString()}`).join('\n');
            const body = this.user.lang === 'fr' ? `Vos 3 dernières commandes:\n${lines}` : `Your 3 recent orders:\n${lines}`;
            const message = {
                type: 'cta_url',
                header: { type: 'text', text: this.user.lang === 'fr' ? 'Commandes' : 'Orders' },
                message: body,
                cta_url: {
                    name: 'cta_url',
                    parameters: {
                        display_text: this.user.lang === 'fr' ? 'Voir tout' : 'View all',
                        url: url.toString()
                    }
                }
            };
            return this.succeed(formatMessage(message, 'interactive'));
        } catch (e) {
            return this.failed('ERROR_MYORDERS');
        }
    }

    async cmd_order(code, content) {
        try {
            const order_code = (content || '').trim();
            if (!order_code) return this.failed('ORDER_CODE_REQUIRED');
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            const orderService = new OrderService();
            const order = await orderService.getOrderByCode({ userId: user._id, order_code });
            if (!order) return this.failed('ORDER_NOT_FOUND');

            const tokenDoc = await createToken({ userId: user._id, phone: this.user.phone, purpose: 'orders_view', payload: { user_id: String(user._id), phone: this.user.phone }, ttlSeconds: 600 });
            const url = new URL(`${appInfo.client_url}/orders/${order._id}`);
            url.searchParams.set('token', tokenDoc.token);

            const text = this.user.lang === 'fr'
                ? `Commande ${order.order_code}\nStatut: ${order.status}\nTotal: ${order.total_minor} XAF`
                : `Order ${order.order_code}\nStatus: ${order.status}\nTotal: ${order.total_minor} XAF`;
            const message = { type: 'cta_url', header: { type: 'text', text: 'Order' }, message: text, cta_url: { name: 'cta_url', parameters: { display_text: this.user.lang === 'fr' ? 'Voir facture' : 'View invoice', url: url.toString() } } };
            return this.succeed(formatMessage(message, 'interactive'));
        } catch (e) {
            return this.failed('ERROR_ORDER');
        }
    }

    // PERSONA / PROFILE COMMANDS
    async cmd_set_persona(code, content) {
        try {
            const json = typeof content === 'string' ? content : '';
            const updates = JSON.parse(json);
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            user.persona = { ...user.persona, ...updates, updated_at: new Date() };
            await user.save();
            const msg = this.user.lang === 'fr' ? 'Votre persona a été mise à jour.' : 'Your persona has been updated.';
            return this.succeed(formatMessage(msg, 'text'));
        } catch (e) {
            return this.failed('INVALID_PERSONA_JSON');
        }
    }

    async cmd_enable_persona() {
        try {
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            user.persona.use_persona = true;
            user.persona.updated_at = new Date();
            await user.save();
            const msg = this.user.lang === 'fr' ? 'Persona activée.' : 'Persona enabled.';
            return this.succeed(formatMessage(msg, 'text'));
        } catch (e) {
            return this.failed('ERROR_ENABLE_PERSONA');
        }
    }

    async cmd_disable_persona() {
        try {
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            user.persona.use_persona = false;
            user.persona.updated_at = new Date();
            await user.save();
            const msg = this.user.lang === 'fr' ? 'Persona désactivée.' : 'Persona disabled.';
            return this.succeed(formatMessage(msg, 'text'));
        } catch (e) {
            return this.failed('ERROR_DISABLE_PERSONA');
        }
    }

    async cmd_set_tone(code, content) {
        const tone = (content || '').trim();
        if (!tone) {
            const message = {
                type: 'list',
                message: this.user.lang === 'fr' ? 'Choisissez un ton:' : 'Choose a tone:',
                button: this.user.lang === 'fr' ? 'Sélectionner' : 'Select',
                sections: [{ title: 'Tone', rows: ['friendly', 'formal', 'terse'].map(t => ({ id: `@set_tone:${t}`, title: t })) }]
            };
            return this.succeed(formatMessage(message, 'interactive'));
        }
        if (!['friendly', 'formal', 'terse'].includes(tone)) return this.failed('INVALID_TONE');
        try {
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            user.persona.tone = tone;
            user.persona.updated_at = new Date();
            await user.save();
            const msg = this.user.lang === 'fr' ? `Ton réglé: ${tone}` : `Tone set: ${tone}`;
            return this.succeed(formatMessage(msg, 'text'));
        } catch (e) {
            return this.failed('ERROR_SET_TONE');
        }
    }

    // async cmd_set_model(code, content) {
    //     const selection = (content || '').trim();
    //     if (!selection) {
    //         const models = this.#loadAiModels('648157981720049');
    //         const rows = models.map(m => ({
    //             id: `@set_model:${m.model_id}`,
    //             title: m.display_name,
    //             description: m.use_case.join(', ')
    //         }));
    //         const message = {
    //             type: 'list',
    //             message: this.user.lang === 'fr' ? 'Choisissez un modèle:' : 'Choose a model:',
    //             button: this.user.lang === 'fr' ? 'Sélectionner' : 'Select',
    //             sections: [{ title: 'Models', rows }]
    //         };
    //         return this.succeed(formatMessage(message, 'interactive'));
    //     }
    //     try {
    //         const models = this.#loadAiModels('648157981720049');
    //         const found = models.find(m => m.model_id === selection);
    //         if (!found) return this.failed('MODEL_NOT_FOUND');
    //         const user = await this.#getOrCreateUserByPhone(this.user.phone);
    //         user.persona.model['648157981720049'] = selection;
    //         user.persona.updated_at = new Date();
    //         await user.save();
    //         const msg = this.user.lang === 'fr' ? `Modèle défini: ${found.display_name}` : `Model set: ${found.display_name}`;
    //         return this.succeed(formatMessage(msg, 'text'));
    //     } catch (e) {
    //         return this.failed('ERROR_SET_MODEL');
    //     }
    // }

    async cmd_set_bio(code, content) {
        const bio = (content || '').trim();
        if (!bio) return this.failed('BIO_REQUIRED');
        try {
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            user.persona.bio = bio;
            user.persona.updated_at = new Date();
            await user.save();
            const msg = this.user.lang === 'fr' ? 'Bio mise à jour.' : 'Bio updated.';
            return this.succeed(formatMessage(msg, 'text'));
        } catch (e) {
            return this.failed('ERROR_SET_BIO');
        }
    }

    async cmd_profile() {
        try {
            const user = await this.#getOrCreateUserByPhone(this.user.phone);
            const tokenDoc = await createToken({ userId: user._id, phone: this.user.phone, purpose: 'profile', payload: { user_id: String(user._id), phone: this.user.phone }, ttlSeconds: 600 });
            const url = new URL(`${appInfo.client_url}/profile`);
            url.searchParams.set('token', tokenDoc.token);
            const message = { type: 'cta_url', header: { type: 'text', text: this.user.lang === 'fr' ? 'Profil' : 'Profile' }, message: this.user.lang === 'fr' ? 'Ouvrir le profil' : 'Open profile', cta_url: { name: 'cta_url', parameters: { display_text: this.user.lang === 'fr' ? 'Voir profil' : 'View profile', url: url.toString() } } };
            return this.succeed(formatMessage(message, 'interactive'));
        } catch (e) {
            return this.failed('ERROR_PROFILE_LINK');
        }
    }

    // PRIVATE HELPERS
    async #getOrCreateUserByPhone(phone) {
        let user = await User.findOne({ phone }).exec();
        if (!user) {
            user = await User.create({ phone, phone_verified: false, persona: {} });
        }
        return user;
    }

    // #loadAiModels(businessId) {
    //     try {
    //         return aiModelsData[businessId] || [];
    //     } catch (_) {
    //         return [];
    //     }
    // }

    // AGENT COMMANDS : START
    // AGENT COMMANDS : START
    // AGENT COMMANDS : START
    async cmd_get_my_order(code, content) {
        const { id, status } = content
        const { data: orderData, status: orderStatus } = await this.db.getManyWithRefs({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { deliveryAgentId: id, status },
            refs: ['deliveryAgentId', { path: 'vendorId', select: 'name primaryPhone shopName' }, { path: 'productId', select: 'name price quantity hasDeliveryFee product_code image' }]
        });

        const agentMessage = orderData.map(order => {
            const productCost = Number(order.userInfo.quantity) * Number(order.productId.price)
            const totalCost = productCost + (order.productId.hasDeliveryFee ? 0 : Number(order.deliveryAgentId.delivery_fee[order.userInfo.deliveryType]))
            return {
                message: textMessage.deliveryAgentMessage[order.deliveryAgentId.language || 'fr']
                    .replace('{{customer.name}}', order.userInfo.name)
                    .replace('{{customer.phone}}', order.userInfo.phone || order.userInfo.whatsapp)
                    .replace('{{customer.address}}', order.userInfo.address.replace(/[\r\n,]+/g, ', '))
                    .replace('{{total_cost}}', totalCost)
                    .replace('{{product.name}}', order.productId.name)
                    .replace('{{product.price}}', order.productId.price)
                    .replace('{{order.quantity}}', order.userInfo.quantity)
                    .replace('{{order.total_amount}}', productCost)
                    .replace('{{order.delivery_fee}}', order.productId.hasDeliveryFee ? textMessage.free[order.deliveryAgentId.language || 'fr'] : `${order.deliveryAgentId.delivery_fee[order.userInfo.deliveryType]} FCFA`)
                    .replace('{{product.code}}', order.productId.product_code)
                    .replace('{{order.notes}}', (order.userInfo.notes || textMessage.noAdditionalNotes[order.deliveryAgentId.language || 'fr']).replace(/[\r\n]+/g, '\n\n> '))
                    .replace('{{vendor.name}}', order.vendorId?.shopName || order.vendorId.name)
                    .replace('{{vendor.phone}}', order.vendorId.primaryPhone)
                    .replace('{{order.code}}', order.order_code)
                    .replace('{{order.createdAt}}', new Date(order.createdAt).toLocaleString())
                    .replace('{{order.updatedAt}}', new Date(order.updatedAt).toLocaleString()),
                type: 'button',
                header: {
                    type: "image",
                    image: {
                        link: order.productId.image[0]
                    }
                },
                buttons: [
                    {
                        type: "reply",
                        reply: {
                            id: `@agent_has_seen:${order._id}`,
                            title: textMessage.markAsRead[order.deliveryAgentId.language || 'fr']
                        }
                    },
                    {
                        type: "reply",
                        reply: {
                            id: `@agent_on_way:${order._id}`,
                            title: textMessage.onTheWay[order.deliveryAgentId.language || 'fr']
                        }
                    }
                ]
            }
        })

        const allMessages = agentMessage.map(msg => formatMessage(msg, 'interactive'))
        return this.succeed(allMessages)
    }

    async cmd_agent_has_seen(code, content) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            updateData: { status: ORDER_STATUS.READ },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) throw new Error('ERROR_UPDATING_ORDER_STATUS');
        if (WhatsappService.messageId) {
            const message = {
                message_id: WhatsappService.messageId,
                emoji: '👍'
            }

            return this.succeed(formatMessage(message, 'reaction'));
        } else {
            const message = textMessage.orderStatusMessage[this.user.lang]
                .replace('{{order.code}}', data.order_code)
                .replace('{{order.status}}', textMessage[data.status][this.user.lang])
                .replace('{{order.updatedAt}}', new Date(data.updatedAt).toLocaleString())

            return this.succeed(formatMessage(message, 'text'));
        }
    }

    async cmd_agent_on_way(code, content) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            updateData: { status: ORDER_STATUS.ON_THE_WAY },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) throw new Error('ERROR_UPDATING_ORDER_STATUS');
        if (WhatsappService.messageId) {
            const message = {
                message_id: WhatsappService.messageId,
                emoji: '🛵'
            }

            return this.succeed(formatMessage(message, 'reaction'));
        } else {
            const message = textMessage.orderStatusMessage[this.user.lang]
                .replace('{{order.code}}', data.order_code)
                .replace('{{order.status}}', textMessage[data.status][this.user.lang])
                .replace('{{order.updatedAt}}', new Date(data.updatedAt).toLocaleString())

            return this.succeed(formatMessage(message, 'text'));
        }
    }

    async cmd_check_order_status(code, content) {
        const { data, status } = await this.db.getOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) throw new Error('ERROR_ORDER_STATUS');
        // if (CodeExecutor.messageId) {
        //     const message = {
        //         message_id: CodeExecutor.messageId,
        //         emoji: '📦'
        //     }

        //     return this.succeed(formatMessage(message, 'reaction'));
        // }
        const message = textMessage.orderStatusMessage[this.user.lang]
            .replace('{{order.code}}', data.order_code)
            .replace('{{order.status}}', textMessage[data.status][this.user.lang])
            .replace('{{order.updatedAt}}', new Date(data.updatedAt).toLocaleString())

        return this.succeed(formatMessage(message, 'text'));
    }

    async cmd_mark_as_delivered(code, content) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            updateData: { status: ORDER_STATUS.DELIVERED },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) throw new Error('ERROR_UPDATING_ORDER_STATUS');
        if (WhatsappService.messageId) {
            const message = {
                message_id: WhatsappService.messageId,
                emoji: '📦'
            }

            return this.succeed(formatMessage(message, 'reaction'));
        } else {
            const message = textMessage.orderStatusMessage[this.user.lang]
                .replace('{{order.code}}', data.order_code)
                .replace('{{order.status}}', textMessage[data.status][this.user.lang])
                .replace('{{order.updatedAt}}', new Date(data.updatedAt).toLocaleString())

            return this.succeed(formatMessage(message, 'text'));
        }
    }

    async cmd_reset_password(code, content) {
        const { whatsapp, role } = enc.decryptData({ data: content })

        if (!whatsapp) return this.failed('RESET_TOKEN_EXPIRED')
        if (whatsapp.replace('+', '') !== this.user.phone) return this.failed('UNAUTHORIZED_SENDER')

        const common = new Common()
        const utils = new Utility()
        const newPassword = `${utils.generateRandomString({ type: 'number', length: 4 })}MRZENN`;
        const password = await bcrypt.hash(newPassword, 12);

        const { data, status } = await this.db.updateOne({
            modelName: common.getCollectionForRole[role],
            filters: { whatsapp },
            updateData: { password },
            restrictions: this.restrictions
        })

        if (status === 'error' || !data) return this.failed('ERROR_UPDATING_PASSWORD')

        const message = textMessage.passwordUpdated[this.user.lang].replace('{{password}}', newPassword);
        return this.succeed(formatMessage(message, 'text'));
    }

    async cmd_help(code, content) {
        const msg = helpCommandMessage[this.user.lang || 'en'];
        const sections = [
            msg.header,
            '',
            msg.products,
            msg.product,
            msg.more_options,
            msg.gallery,
            msg.faq,
            msg.vendor_contact,
            msg.more_from_vendor,
            '',
            msg.ecommerce,
            msg.cart,
            msg.add_to_cart,
            msg.my_orders,
            msg.order,
            '',
            msg.ai_persona,
            msg.set_persona,
            msg.enable_persona,
            msg.disable_persona,
            msg.set_tone,
            msg.set_model,
            msg.set_bio,
            msg.profile,
            '',
            msg.system,
            msg.lang,
        ].filter(Boolean).join('\n');
        return this.succeed(formatMessage(sections, 'text'));
    }

    // UTILS
    // UTILS
    // UTILS
    // UTILS
    // UTILS

    async getProductFromStorage(content) {
        let product = null;

        // get product from product code provided else get recent product
        if (content && /^[A-Z]{3,}-[A-Z]{2}\d$/i.test(content)) {
            product = await this.getProductByCode(content.toUpperCase())
        } else {
            product = await this.getRecentProduct()
        }

        if (!product) {
            return product;
        } else if (product && product?.error) {
            return product;
        }
        // update vendors product usage as product is being accessed
        // keep track of the user's interaction with the products
        const userHasProductRelation = await this.getUserProductRelation({ cxPhone: this.user.phone, product_code: product.product_code })
        if (userHasProductRelation) {
            return product
        } else {
            const { data, status } = await this.db.getOne({
                modelName: COLLECTION.VENDORS_PLAN,
                filters: { vendorId: product.vendor_id._id }
            })

            if (status === 'error' || !data) throw new Error('ERROR_GETTING_PRODUCT_PLAN')
            if (!data.availability) throw new Error('ERROR_GETTING_PRODUCT_PLAN')
            if (data.status === PLAN_STATUS.TRIAL) {
                await this.db.updateOne({
                    modelName: COLLECTION.VENDORS_PLAN,
                    filters: { _id: data._id },
                    updateData: {
                        $inc: {
                            conversations: 1,
                            total_conversations: 1,
                        }
                    },
                    restrictions: { _id: 1 }
                });
                return product
            }


            if (data.plan_type === PLAN_TYPE.AUTO) {
                const isBalanceOk = data.balance > data.price
                let notified = false
                if (isBalanceOk) {
                    // notify vendor on low balance
                    if (data.balance < 1000 && data.notified < 2) {
                        const userService = new UserService()
                        const message = notificationMessage[NOTIFICATION_TYPE.PLAN_WARNING].message[product.vendor_id.language || 'fr']
                            .replace('{{name}}', product.vendor_id.name)
                            .replace('{{plan_type}}', data.plan_type)
                            .replace('{{balance}}', data.balance);

                        const canSendToVendor = await this.isWithin24hrWindow(product.vendor_id.whatsapp)

                        if (canSendToVendor) {
                            await this.sendMessage(product.vendor_id.whatsapp, formatMessage(message, 'text'))
                        } else {
                            await userService.notifyVendor({ message, vendors: [{ vendorId: product.vendor_id._id, role: ROLE.VENDOR }] })
                        }
                        notified = true
                    }

                    await this.db.updateOne({
                        modelName: COLLECTION.VENDORS_PLAN,
                        filters: { _id: data._id },
                        updateData: {
                            $inc: {
                                balance: -data.price,
                                conversations: 1,
                                total_conversations: 1,
                                ...(notified && { notified: 1 })
                            }
                        },
                        restrictions: { _id: 1 }
                    });

                    await this.upsertUserProductRelation({ cxPhone: this.user.phone, vendorId: product.vendor_id._id, product_code: product.product_code })

                    return product
                } else {
                    if (data.notified < 2) {
                        const userService = new UserService()
                        const message = notificationMessage[NOTIFICATION_TYPE.PLAN_EXPIRED].message[product.vendor_id.language || 'fr']
                            .replace('{{name}}', product.vendor_id.name)
                            .replace('{{plan_type}}', data.plan_type)

                        const canSendToVendor = await this.isWithin24hrWindow(product.vendor_id.whatsapp)

                        if (canSendToVendor) {
                            await this.sendMessage(product.vendor_id.whatsapp, formatMessage(message, 'text'))
                        } else {
                            await userService.notifyVendor({ message, vendors: [{ vendorId: product.vendor_id._id, role: ROLE.VENDOR }] })
                        }
                        notified = true
                    }


                    await this.db.updateOne({
                        modelName: COLLECTION.VENDORS_PLAN,
                        filters: { _id: data._id },
                        updateData: {
                            $set: {
                                ...(data.plan_type === PLAN_TYPE.AUTO && { status: PLAN_STATUS.EXPIRED, availability: false })
                            },
                            $inc: {
                                ...(notified && { notified: 1 })
                            }
                        },
                        restrictions: { _id: 1 }
                    });

                    await this.db.update({
                        modelName: COLLECTION.PRODUCTS,
                        filters: { vendorId: product.vendor_id._id },
                        updateData: { isActive: false },
                        restrictions: this.restrictions,
                    })

                    return null
                }

            } else {
                // for static PLAN (non-AUTO)
                await this.upsertUserProductRelation({ cxPhone: this.user.phone, vendorId: product.vendor_id._id, product_code: product.product_code })

                return product
            }
        }
    }

    async getRecentProduct() {
        let product = null;
        if (this.user && this.user.recent_product_code) {
            product = await this.getProductByCode(this.user.recent_product_code.toUpperCase() || '')
        } else {
            const { data, status } = await this.db.getOne({
                modelName: COLLECTION.USERS,
                filters: { "wa_binding.wa_phone_id": this.user.phone }
            })

            if (status === 'error' || !data || !data?.recent_product_code) return null

            product = await this.getProductByCode(data.recent_product_code.toUpperCase() || '')
        }

        return product
    }

    extractMessage = (item) => [
        item.text?.body,
        item.image?.link,
        item.image?.caption,
        item.contacts,
        item.interactive
            ? [
                item.interactive.header?.text || item.interactive.header?.link,
                item.interactive.body?.text,
                item.interactive.footer?.text,
            ].filter(Boolean).join('\n')
            : null,
        item.reaction
    ].filter(Boolean).join('\n');

    // REDIS DB INTERACTIONS
    // REDIS DB INTERACTIONS
    // REDIS DB INTERACTIONS
    async updateProductConvo(product) {
        const key = `whatsapp:${product.product_code}`;
        await this.redis.set(key, JSON.stringify(product));
        await this.redis.expire(key, this.openConvoTime); // Set 23h TTL
    }

    // save user basic info in redis for quick access (name, phone, lang, region and recent product)
    async upsertUserConvoInfo({ cxPhone, info = {} }) {
        const key = `whatsapp:${cxPhone}`;

        // first get the info already stored and merge with new info
        let existingInfo = {};
        const existingInfoStr = await this.redis.get(key);
        if (existingInfoStr) {
            existingInfo = JSON.parse(existingInfoStr)
        } else {
            const user = await Users.findOne({ "wa_binding.wa_phone_id": cxPhone });
            if (user) {
                existingInfo = {
                    phone: cxPhone,
                    name: user.display_name || user.name,
                    lang: user.persona.preferences.language || this.user.lang || 'en',
                    region: user.region || null,
                    country_code: user.country || null,
                    recent_product_code: user.recent_product_code || null,
                };
            }
        };

        await this.redis.set(key, JSON.stringify({ ...existingInfo, ...info }));
        this.user = { ...this.user, ...existingInfo, ...info }; // update current user info as well
        await this.redis.expire(key, this.openConvoTime); // Set 23h TTL
    }

    async getUserConvoInfo(cxPhone) {
        const key = `whatsapp:${cxPhone}`;
        return await this.redis.get(key);
    }

    // avoid to charge the vendor everytime the user interact with the product of the vendor
    async upsertUserProductRelation({ cxPhone, product_code }) {
        const key = `whatsapp:${cxPhone}:${product_code}`;
        await this.redis.set(key, product_code);
        await this.redis.expire(key, this.openConvoTime); // Set 23h TTL
    }

    async getUserProductRelation({ cxPhone, product_code }) {
        const key = `whatsapp:${cxPhone}:${product_code}`;
        return await this.redis.get(key);
    }

    getData(data) {
        try {
            const parsedData = JSON.parse(data);
            return parsedData;
        } catch (error) {
            return data;
        }
    }

    shortenText(text, length) {
        if (typeof length !== 'number') throw new Error("Invalid length type passed in text shortener");
        return text.length > length ? text.substring(0, (length - 3)) + '...' : text
    }

    succeed(data) {
        return { data };
    }

    failed(data) {
        return {
            error: true,
            data,
        };
    }

    async handleMessage(code, content) {
        try {
            console.log({ code, content })
            const data = await this[`cmd_${code}`](code, content);
            if (Array.isArray(data)) {
                for (const message of data) {
                    await this.sendMessage(this.user.phone, message);
                    await new Promise(resolve => setTimeout(resolve, 1500)); // 1-second delay
                }
                return "send";
            }

            return await this.sendMessage(this.user.phone, data);
        } catch (error) {
            console.error(error)
            throw new Error(error.message || 'ERROR_HANDLING_MESSAGE');
        }
    }

    async sendMessage(to, message) {
        console.log({ message: JSON.stringify(message, null, 2), to })
        // return null
        const url = process.env.WHATSAPP_API_URL;
        const headers = {
            'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN_V2}`,
            'Content-Type': 'application/json'
        }
        const response = await got.post(url, {
            headers,
            json: { ...message, ...(to ? { to } : {}) },
            throwHttpErrors: false
        }).json();

        return response;
    }
}
