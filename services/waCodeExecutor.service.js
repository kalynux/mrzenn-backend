import { COLLECTION, NOTIFICATION_TYPE, ORDER_STATUS, PLAN_STATUS, PLAN_TYPE, ROLE } from "../constants/db.constant.js";
import { appInfo } from "../constants/utils.constant.js";
import DBManager from "../managers/db.manager.js";
import enc from "../managers/enc.manager.js";
import Utility from "../utils/util.js";
import { Common } from "./common.service.js";
import { cameroonRegions, formatMessage, helpCommandMessage, languageMessage, notificationMessage, textMessage } from "./message.service.js";
import bcrypt from 'bcrypt';
import { UserService } from "./user.service.js";

export class CodeExecutor {
    static #messageId = null;
    constructor(redis, user) {
        this.db = new DBManager();
        this.utils = new Utility();
        this.restrictions = { __v: 0, createdAt: 0, updatedAt: 0 };
        this.redis = redis;
        this.user = user
        this.openConversationTime = 23 * 60 * 60;
    }

    static set messageId(id) {
        this.#messageId = id;
    }

    // Static getter
    static get messageId() {
        return this.#messageId;
    }

    async savedUserConversation({ message, response, type }) {
        const product = await this.getProductFromStorage()

        const savedTypes = ['error', 'ai']

        return await this.db.updateOne({
            modelName: COLLECTION.ACTIVITY,
            filters: { "user.whatsapp": this.user.phone, ...(product && !product.error ? { productId: product._id, vendorId: product.vendorId._id } : {}) },
            updateData: {
                "user.name": this.user.name,
                '$push': {
                    messages: {
                        user: message,
                        bot: response,
                        type,
                        createdAt: new Date()
                    }
                }
            },
            restrictions: this.restrictions,
            option: { upsert: true }
        })
    }

    async getProductByCode(product_code) {
        const { data: product, status } = await this.db.getOneWithRefs({
            modelName: COLLECTION.PRODUCTS,
            filters: { product_code },
            restrictions: this.restrictions,
            refs: [
                { path: 'vendorId', select: 'name language whatsapp shopName' },
                { path: 'deliveryAgentId', select: 'name delivery_fee shopName' }
            ]
        })

        if (status === 'error') return 'PRODUCT_FETCHING';
        if (!product) return 'PRODUCT_NOT_FOUND';
        if (!product.isActive) return 'PRODUCT_INACTIVE';
        if (!product.isAvailable) return 'PRODUCT_UNAVAILABLE';

        await this.updateConversationProduct({ customerNumber: this.user.phone, code: 'product', product })
        await this.updateConversationCode({
            customerNumber: this.user.phone,
            code: 'product_code',
            content: product.product_code,
        });
        // save user last product call
        await this.savedUserInfo({
            customerNumber: this.user.phone,
            product_code: product.product_code,
        });
        return product
    }

    async getVendorById(vendorId) {
        const { data: vendor, status } = await this.db.getOne({
            modelName: COLLECTION.VENDORS,
            filters: { _id: vendorId },
            restrictions: this.restrictions,
        })

        if (status === 'error') return 'VENDOR_FETCHING';
        if (!vendor) return 'VENDOR_NOT_FOUND';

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

        if (status === 'error') return 'MORE_PRODUCTS_FETCHING';
        if (!products) return 'MORE_PRODUCTS_NOT_FOUND';

        return products
    }

    async product(code, content) {

        const product = await this.getProductByCode(content)
        if (typeof product === 'string') return this.failed(product)

        const footer = textMessage.footer_vendor[this.user.lang]
            .replace('{{product.vendorId.shopName}}', product.vendorId?.shopName || product.vendorId.name)


        const message = {
            message: (textMessage.productBodyMessage[this.user.lang])
                .replace('{{product.name}}', product.name)
                .replace('{{product.price}}', product.price)
                .replace('{{product.delivery_fee}}', product.hasDeliveryFee ? textMessage.free[this.user.lang] : `${product.deliveryAgentId._id ? `${product.deliveryAgentId.delivery_fee.standard} FCFA` : ''}`)
                .replace('{{product.region}}', product.region.map(reg => cameroonRegions[reg] ? cameroonRegions[reg][this.user.lang] : reg).join(', '))
                .replace('{{product.country}}', product.country)
                .replace('{{product.product_code}}', product.product_code)
                .replace('{{product.description}}', this.utils.getShortText(product.description, 710))
                .replace('{{product.delivery_methods}}', `\n${product.deliveryMethods.map(text => `•    ${textMessage[text][this.user.lang]}`).join('\n')} \n`)
                .replace('{{product.payment_methods}}', `\n${product.paymentOptions.map(text => `•    ${textMessage[text][this.user.lang]}`).join('\n')} \n`),
            type: 'button',
            header: {
                type: "image",
                image: {
                    link: product.image[0]
                }
            },
            footer: {
                text: this.utils.getShortText(footer, 60)
            },
            buttons: [
                {
                    type: "reply",
                    reply: {
                        id: `@interested:${product.product_code}`,
                        title: textMessage.interestedBtn[this.user.lang]
                    }
                },
                {
                    type: "reply",
                    reply: {
                        id: `@more_options:${product.product_code}`,
                        title: textMessage.moreOptionBtn[this.user.lang]
                    }
                }
            ]
        }

        return this.succeed(formatMessage(message, 'interactive'))
    }

    async lang(code, content) {
        if (!content) return this.succeed(languageMessage);

        this.user = {
            ...this.user,
            lang: typeof content === 'string' ? content : JSON.stringify(content)
        }

        this.updateConversation({
            customerNumber: this.user.phone,
            lang: this.user.lang,
        });

        await this.savedUserInfo({
            customerNumber: this.user.phone,
            user: this.user,
        });

        // no need to reponse on No product in context as we are dealing with language update only
        const product = await this.getProductFromStorage()


        const productText = `\n\n${textMessage.clickTheProductBtn[this.user.lang].replace('{{product}}', `*${product?.name}*`)}`

        const message = {
            message: (textMessage.languageUpdatedSuccess[this.user.lang]).replace('{{product}}', product && !product.error ? productText : ''),
            ...(product && !product.error && {
                type: 'button',
                buttons: [
                    {
                        type: 'reply',
                        reply: {
                            id: `@product:${product.product_code}`,
                            title: textMessage.getProductBtn[this.user.lang],
                        }
                    }
                ]
            })
        }
        return this.succeed(formatMessage(message, product && !product.error ? 'interactive' : 'text'));
    }

    async interested(code, content) {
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

    async home_delivery(code, content, pdt) {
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
        await this.notifyVendor(product.vendorId, {
            product: productCode,
            customer: userPhone,
            token: token
        });

        return { success: true };
    }

    async pickup(code, content, pdt) {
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
            footer: { text: this.utils.getShortText(textMessage.contactInfoForPickup[this.user.lang].replace('{{product.vendorId.shopName}}', product.vendorId?.shopName || product.vendorId.name), 60) },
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

    async more_options(code, content) {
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
                                id: `@gallery:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.viewGallery[this.user.lang], 24),
                                description: textMessage.viewGalleryDesc[this.user.lang].replace('{{product.name}}', product.name),
                            },
                            {
                                id: `@faq:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.viewFaq[this.user.lang], 24),
                                description: textMessage.viewFaqDesc[this.user.lang],
                            }
                        ]
                    },
                    {
                        title: 'Contacts',
                        rows: [
                            {
                                id: `@vendor_contact:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.supplierContact[this.user.lang], 24),
                                description: textMessage.supplierContactDesc[this.user.lang].replace('{{product.vendorId.shopName}}', product.vendorId?.shopName || product.vendorId.name),
                            },
                            {
                                id: `@more_from_vendor:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.moreFromSupplier[this.user.lang], 24),
                                description: textMessage.moreFromSupplierDesc[this.user.lang].replace('{{product.vendorId.shopName}}', product.vendorId?.shopName || product.vendorId.name),
                            }
                        ]
                    }
                ]
            }
            :
            textMessage.noProductInContext[this.user.lang]

        return this.succeed(formatMessage(message, product ? 'interactive' : 'text'));
    }

    async gallery(code, content) {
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

        // Combine all messages (images + buttons)
        const allMessages = [
            ...imageMessages.map(msg => formatMessage(msg, 'image')),
            formatMessage(buttonMessage, 'interactive')
        ];
        return this.succeed(allMessages)
    }

    async faq(code, content) {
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

    async vendor_contact(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        const vendor = await this.getVendorById(product.vendorId._id);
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
            vendor.phone ? `📞 Phone: ${vendor.phone}` : '',
            vendor.whatsapp ? `💬 WhatsApp: ${vendor.whatsapp}` : '',
            vendor.email ? `✉️ Email: ${vendor.email}` : '',
            vendor.address ? `📍 ${vendor.address}` : ''
        ].filter(Boolean).join('\n');

        const messageText = this.user.lang === 'fr'
            ? `*Coordonnées du vendeur:*\n\n${contactInfo}\n\nContactez-les directement pour toute question.`
            : `*Vendor Contact:*\n\n${contactInfo}\n\nContact them directly for inquiries.`;

        const buttonMessage = {
            type: 'button',
            message: messageText,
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

        const message = [formatMessage(contact, 'contacts'), formatMessage(buttonMessage, 'interactive')]

        return this.succeed(message);

    }

    async more_from_vendor(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        const products = await this.getMoreVendorProduct(product.vendorId._id)
        if (typeof products === 'string') return this.failed(products)

        const message = product
            ?
            {
                type: 'list',
                header: {
                    type: 'text',
                    text: this.user.lang === 'fr'
                        ? `Plus de ${product.vendorId?.shopName || product.vendorId.name}`
                        : `More from ${product.vendorId?.shopName || product.vendorId.name}`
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

    // AGENT COMMANDS : START
    // AGENT COMMANDS : START
    // AGENT COMMANDS : START
    async get_my_order(code, content) {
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

    async agent_has_seen(code, content) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            updateData: { status: ORDER_STATUS.READ },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) return 'ERROR_UPDATING_ORDER_STATUS';
        if (CodeExecutor.messageId) {
            const message = {
                message_id: CodeExecutor.messageId,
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

    async agent_on_way(code, content) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            updateData: { status: ORDER_STATUS.ON_THE_WAY },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) return 'ERROR_UPDATING_ORDER_STATUS';
        if (CodeExecutor.messageId) {
            const message = {
                message_id: CodeExecutor.messageId,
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

    async check_order_status(code, content) {
        const { data, status } = await this.db.getOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) return 'ERROR_ORDER_STATUS';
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

    async mark_as_delivered(code, content) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.DELIVERY_LOGS,
            filters: { _id: content },
            updateData: { status: ORDER_STATUS.DELIVERED },
            restrictions: { order_code: 1, status: 1, updatedAt: 1 },
        });

        if (status === 'error' || !data) return 'ERROR_UPDATING_ORDER_STATUS';
        if (CodeExecutor.messageId) {
            const message = {
                message_id: CodeExecutor.messageId,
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



    // AGENT COMMANDS : STOP
    // AGENT COMMANDS : STOP
    // AGENT COMMANDS : STOP

    // Validate delivery token helper
    validateDeliveryToken(token) {
        try {
            const info = enc.decryptData({ data: token });
            return !!info;
        } catch (_) {
            return false;
        }
    }

    async ai(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        } else if (product && product?.error) {
            return product
        }

        const { metadata, prompt } = this.formatPrompt(content, product)

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                // "HTTP-Referer": "mrzenn.com", // Optional. Site URL for rankings on openrouter.ai.
                // "X-Title": "MrZenn", // Optional. Site title for rankings on openrouter.ai.
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "deepseek/deepseek-chat-v3-0324:free",
                // "model": "deepseek/deepseek-r1:free",
                // "temperature": ,
                // "max_tokens": 150,
                "messages": [
                    {
                        role: "system",
                        content: metadata
                    },
                    {
                        role: "user",
                        content: prompt
                    },
                    // { role: 'assistant', content: "" }
                ]
            })
        });

        const data = await response.json();
        const ai_resp = data.choices[0].message.content
        const message = ai_resp ? `_${textMessage.aiGeneratedResponse[this.user.lang]}_\n\n${ai_resp}` : textMessage.noAIResponse[this.user.lang];


        return this.succeed(formatMessage(message, 'text'));
    }

    formatPrompt(message, product) {
        const name = `Product name: ${product.name}`
        const description = `Product description: \n${product.description}`
        const product_code = `Product Code/Caterory: \n${product.product_code}`
        const faq = `FAQ about product :\n${product.faqs.map((q, i) => {
            const { question, answer } = q
            return `${i + 1}. ${question}\n ${answer}\n\n`
        })}`
        const price = `Product price : ${product.price} FCFA`
        const delivery = product.hasDeliveryFee ? `Has no delivery fee (Delivery fee is FREE)${product.deliveryAgentId._id && `\n${product.deliveryAgentId?.shopName || product.deliveryAgentId.name}`}` : `There is a delivery fee to pay apart from the normal product price${product.deliveryAgentId._id && `\n${product.deliveryAgentId?.shopName || product.deliveryAgentId.name} at ${product.deliveryAgentId.delivery_fee.standard} FCFA${!!product.deliveryAgentId.delivery_fee?.express && ` for Standard and ${product.deliveryAgentId.delivery_fee.express} FCFA for Express delivery`}`}`
        const store = `This product is sold by : ${product.vendorId?.shopName || product.vendorId.name}`
        const deliveryMethod = product.deliveryMethods.length === 2 ? `There 2 ways of getting this product\n1. Home delivery\n2. Pickup at the store\nNote: store location : ${product.pickupAddress}` : product.deliveryMethods.includes('home_delivery') ? 'Home delivery is the only way to get this product' : `Pickup at the store is the only way to get this product. Note: store location : ${product.pickupAddress}`
        const payment = 'Payment is done on delivery or pickup'
        const zone = `Our zone of operation are:\nCountry: ${product.country}\nRegions: ${product.region.join(', ')}`
        const language = `Your response should be in ${this.user.lang === 'fr' ? 'French' : 'English'}. As the user is ${this.user.lang === 'fr' ? 'French' : 'English'} speaking.`

        // const prompt = `User query: ${message}\n\n` +
        const metadata = `You are a product sales whatsapp assistance bot\n\n` +
            `**HOW TO RESPONSE (RULES)\n` +
            `1. Only discuss product details, pricing, shipping, and purchase steps\n` +
            `2. If the query is anything off-topic, response: "For these query, please refer to the vendor.\nYou can use the command *@vendor_contact*"\n` +
            `3. Never speculate or provide non-product information\n` +
            `4. Provide responses base on the product information below. (Focus on the product context below to give a response tailored to the product)\n\n` +
            `5. If the product context, does not provide enough information, reponse :"For these query, please refer to the vendor.\nYou can use the command *@vendor_contact*"\n` +
            `6. Complete your sentences by appreciating a user's query ina very short text. Only suggest the "@help" and other assistance command when the user's query is out of the product context"\n` +
            `7. Refer the user to type "@help" for a list of the commands applicable to the bot if user prompt has no sense and/or off-topic"\n` +
            `8. 1000 characters is the  maximum length of the reponse"\n` +
            `9. Use "XAF" as the default currency code\n` +
            `10. ${language}\n` +
            `\n**PRODUCT CONTEXT:\n` +
            `${name}\n` +
            `${price}\n` +
            `${description}\n` +
            `${product_code}\n` +
            `\n**Other information related to the product:\n` +
            `- ${delivery}\n` +
            `- ${deliveryMethod}\n` +
            `- ${payment}\n` +
            `- ${store}\n` +
            `- ${zone}\n` +
            `\n**Relevant information:\n` +
            `\n${faq}\n`

        const prompt = message
        return { metadata, prompt }
    }

    async reset_password(code, content) {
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

    async help(code, content) {
        const messageObj = helpCommandMessage[this.user.lang]
        const message = [
            messageObj.header + "\n\n",
            messageObj.products + "\n",
            messageObj.product + "\n\n",
            messageObj.faq + "\n\n",
            messageObj.gallery + "\n\n",
            messageObj.more_from_vendor + "\n\n",
            messageObj.vendor_contact + "\n\n",
            messageObj.delivery + "\n",
            // messageObj.address + "\n\n",
            messageObj.home_delivery + "\n\n",
            messageObj.pickup + "\n\n",
            messageObj.system + "\n",
            messageObj.lang + "\n\n",
            messageObj.more_options
        ].join('');

        return this.succeed(formatMessage(message, 'text'));
    }

    // UTILS
    // UTILS
    // UTILS
    // UTILS
    // UTILS

    async getProductFromStorage(content) {

        const product = await this.getUserProduct(content)
        if (!product) {
            return product;
        } else if (product && product?.error) {
            return product;
        }
        // update user plan
        // check if user already has contact with vendor 
        const isUserVendorRelation = await this.getUserVendorRelation({ customerNumber: this.user.phone, vendorId: product.vendorId._id })
        if (isUserVendorRelation) {
            return product
        } else {
            // update user plan
            const { data, status } = await this.db.getOne({
                modelName: COLLECTION.VENDORS_PLAN,
                filters: { vendorId: product.vendorId._id }
            })

            if (status === 'error' || !data) return this.failed('ERROR_PLAN')
            if (!data.availability) return this.failed('PRODUCT_INACTIVE')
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
                        const message = notificationMessage[NOTIFICATION_TYPE.PLAN_WARNING].message[product.vendorId.language || 'fr']
                            .replace('{{name}}', product.vendorId.name)
                            .replace('{{plan_type}}', data.plan_type)
                            .replace('{{balance}}', data.balance);

                        const canSendToVendor = await userService.canWhatsappUser(product.vendorId.whatsapp)

                        if (canSendToVendor) {
                            await userService.sendWhatsappToUser(product.vendorId.whatsapp, message)
                        } else {
                            await userService.notifyVendor({ message, vendors: [{ vendorId: product.vendorId._id, role: ROLE.VENDOR }] })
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

                    await this.updateUserVendorRelation({ customerNumber: this.user.phone, vendorId: product.vendorId._id, product_code: product.product_code })

                    return product
                } else {
                    if (data.notified < 2) {
                        const userService = new UserService()
                        const message = notificationMessage[NOTIFICATION_TYPE.PLAN_EXPIRED].message[product.vendorId.language || 'fr']
                            .replace('{{name}}', product.vendorId.name)
                            .replace('{{plan_type}}', data.plan_type)

                        const canSendToVendor = await userService.canWhatsappUser(product.vendorId.whatsapp)

                        if (canSendToVendor) {
                            await userService.sendWhatsappToUser(product.vendorId.whatsapp, message)
                        } else {
                            await userService.notifyVendor({ message, vendors: [{ vendorId: product.vendorId._id, role: ROLE.VENDOR }] })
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
                        filters: { vendorId: product.vendorId._id },
                        updateData: { isActive: false },
                        restrictions: this.restrictions,
                    })

                    return null
                }

            } else {
                // for static PLAN (non-AUTO)
                await this.updateUserVendorRelation({ customerNumber: this.user.phone, vendorId: product.vendorId._id, product_code: product.product_code })

                return product
            }
        }
    }

    async getUserProduct(content) {
        const pattern = /^[A-Z]{3,}-[A-Z]{2}\d$/i

        if (content && pattern.test(content)) {
            const product = await this.getProductByCode(content.toUpperCase())

            if (typeof product === 'string') return this.failed(product)

            return product
        } else {
            const product = this.getData(await this.getConversationProduct({
                customerNumber: this.user.phone,
                code: 'product',
            }));

            if (product && product?.name) return product

            let productCode = await this.getConversationCode({
                customerNumber: this.user.phone,
                code: 'product_code',
            });


            if (!productCode) {
                const { data, status } = await this.db.getOne({
                    modelName: COLLECTION.CUSTOMERS,
                    filters: { whatsapp: this.user.phone }
                })


                if (status === 'error' || !data || !data?.lastProduct) return null

                productCode = data.lastProduct
            }

            const productFromDB = await this.getProductByCode(productCode.toUpperCase())

            if (typeof productFromDB === 'string') return this.failed(productFromDB)

            return productFromDB
        }
    }

    async savedUserInfo({ customerNumber, user, product_code }) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.CUSTOMERS,
            filters: { whatsapp: customerNumber },
            updateData: { ...(user ? { language: user.lang, name: user.name } : {}), ...(product_code ? { lastProduct: product_code } : {}) },
            option: { upsert: true }
        });

        if (status === 'error' | !data) throw new Error("An error occurred while saving user information. Please try again later.");
        return data;
    }

    async getUserLanguage(whatsapp) {
        const { data, status } = await this.db.getOne({
            modelName: COLLECTION.CUSTOMERS,
            filters: { whatsapp },
            restrictions: this.restrictions,
        })

        if (status === 'error') throw new Error("An error occurred while fetching the user language. Please try again later.");
        return data ? data.language : null;
    }

    async updateConversationCode({ customerNumber, code, content }) {
        const key = `whatsapp:${code}:${customerNumber}`;
        await this.redis.set(key, content);
        await this.redis.expire(key, this.openConversationTime); // Set 23h TTL
    }

    async updateConversationProduct({ customerNumber, code, product }) {
        const value = typeof product === 'string' ? product : JSON.stringify(product)
        const key = `whatsapp:${code}:${customerNumber}`;
        await this.redis.set(key, value);
        await this.redis.expire(key, this.openConversationTime); // Set 23h TTL
    }

    async updateConversation({ customerNumber, lang = this.user.lang }) {
        const key = `whatsapp:${customerNumber}`;
        await this.redis.set(key, lang);
        await this.redis.expire(key, this.openConversationTime); // Set 23h TTL
    }

    async updateUserVendorRelation({ customerNumber, vendorId, product_code }) {
        const key = `whatsapp:${customerNumber}:${vendorId}`;
        await this.redis.set(key, product_code);
        await this.redis.expire(key, this.openConversationTime); // Set 23h TTL
    }

    async getConversationCode({ customerNumber, code }) {
        const key = `whatsapp:${code}:${customerNumber}`;
        return await this.redis.get(key);
    }

    async getConversationProduct({ customerNumber, code }) {
        const key = `whatsapp:${code}:${customerNumber}`;
        return await this.redis.get(key);
    }

    async getUserVendorRelation({ customerNumber, vendorId }) {
        const key = `whatsapp:${customerNumber}:${vendorId}`;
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

    getShortText(text, length) {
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

}