import { COLLECTION } from "../constants/db.constant.js";
import DBManager from "../managers/db.manager.js";
import { formatMessage, languageMessage, textMessage } from "./message.service.js";
// import { WhatsappService } from "./whatsapp.service.js";

export class CodeExecutor {
    constructor(redis, user) {
        this.db = new DBManager();
        // this.wa = new WhatsappService();
        this.restrictions = { __v: 0, createdAt: 0, updatedAt: 0 };
        this.redis = redis;
        this.user = user
        this.openConversationTime = 23 * 60 * 60;
    }

    async getProductByCode(product_code) {
        const { data: product, status } = await this.db.getOneWithRefs({
            modelName: COLLECTION.PRODUCTS,
            filters: { product_code },
            restrictions: this.restrictions,
            refs: [
                { path: 'vendorId', select: 'name' },
                { path: 'deliveryAgentId', select: 'name delivery_fee' }
            ]
        })

        if (status === 'error') return 'PRODUCT_FETCHING';
        if (!product) return 'PRODUCT_NOT_FOUND';

        await this.updateConversationProduct({ contactNumber: this.user.phone, code: 'product', product })
        await this.updateConversationCode({
            customerNumber: this.user.phone,
            code: 'product',
            content: typeof product.product_code === 'string' ? product.product_code : JSON.stringify(product.product_code),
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
        console.log({ code, content, inProduct: 'INPRODUCT' })
        console.log({ userInCodeExecutor: this.user })
        // update the context product of this contact
        await this.updateConversationCode({
            customerNumber: this.user.phone,
            code,
            content: typeof content === 'string' ? content : JSON.stringify(content),
        });

        // check user language
        if (!this.user.lang || this.user.lang === 'dfault') {
            return this.succeed(languageMessage);
        }

        const product = await this.getProductByCode(content)
        if (typeof product === 'string') return this.failed(product)

        const footer = textMessage.footer_vendor[this.user.lang]
            .replace('{{product.vendorId.name}}', product.vendorId.name)

        console.log({ deliveryFee: product.deliveryAgentId.delivery_fee.standard, hasfee: product.hasDeliveryFee })

        const message = {
            message: (textMessage.productBodyMessage[this.user.lang])
                .replace('{{product.name}}', product.name)
                .replace('{{product.price}}', product.price)
                .replace('{{product.delivery_fee}}', product.hasDeliveryFee ? 'FREE' : `${product.deliveryAgentId.delivery_fee.standard} FCFA`)
                .replace('{{product.region}}', product.region)
                .replace('{{product.country}}', product.country)
                .replace('{{product.product_code}}', product.product_code)
                .replace('{{product.description}}', product.description)
                .replace('{{product.delivery_methods}}', `\n${product.deliveryMethods.map(text => `•    ${textMessage[text][this.user.lang]}`).join('\n')} \n`)
                .replace('{{product.payment_methods}}', `\n${product.paymentOptions.map(text => `•    ${textMessage[text][this.user.lang]}`).join('\n')} \n`),
            type: 'button',
            header: {
                type: "image",
                image: {
                    link: product.image
                }
                // type: "image",
                // image: {
                //     link: "https://fastly.picsum.photos/id/0/5000/3333.jpg?hmac=_j6ghY5fCfSD6tvtcV74zXivkJSPIfR9B8w34XeQmvU"
                // }
            },
            footer: {
                text: this.getShortText(footer, 60)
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
        console.log({ code, content, inLand: 'INLANG' })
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

        const product = await this.getProductFromStorage()
        console.log({ product, PRODUCTINLANG: 'PRODUCTINLANG' })

        const productText = `\n\n${textMessage.clickTheProductBtn[this.user.lang].replace('{{product}}', `*${product?.name}*`)}`

        const message = {
            message: (textMessage.languageUpdatedSuccess[this.user.lang]).replace('{{product}}', product ? productText : ''),
            ...(product && {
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
        return this.succeed(formatMessage(message, product ? 'interactive' : 'text'));
    }

    async interested(code, content) {
        const product = await this.getProductFromStorage(content)

        if (!product) {
            const message = textMessage.noProductInContext[this.user.lang];
            return this.succeed(formatMessage(message, 'text'));
        }

        // Prepare delivery options based on product availability
        if (product.deliveryMethods.length === 1) {
            console.log('IN_ONE_DELIVERY_METHOD:', product.deliveryMethods[0], content)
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
        }

        const url = new URL(`https://mrzenn.com/${product.product_code}/delivery`);
        url.searchParams.set('tel', this.user.phone);
        url.searchParams.set('name', this.user.name || '')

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
        }

        const message = {
            type: 'button',
            header: { type: 'text', text: textMessage.pickup[this.user.lang] },
            message: textMessage.pickupProductAtAddress[this.user.lang].replace('{{product.name}}', product.name).replace('{{product.pickupAddress}}', product.pickupAddress),
            footer: { text: this.getShortText(textMessage.contactInfoForPickup[this.user.lang].replace('{{product.vendorId.name}}', product.vendorId.name), 60) },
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
                                title: this.getShortText(textMessage.viewGallery[this.user.lang], 24),
                                description: textMessage.viewGalleryDesc[this.user.lang].replace('{{product.name}}', product.name),
                            },
                            {
                                id: `@faq:${product.product_code}`,
                                title: this.getShortText(textMessage.viewFaq[this.user.lang], 24),
                                description: textMessage.viewFaqDesc[this.user.lang],
                            }
                        ]
                    },
                    {
                        title: 'Contacts',
                        rows: [
                            {
                                id: `@vendor_contact:${product.product_code}`,
                                title: this.getShortText(textMessage.supplierContact[this.user.lang], 24),
                                description: textMessage.supplierContactDesc[this.user.lang].replace('{{product.vendorId.name}}', product.vendorId.name),
                            },
                            {
                                id: `@more_from_vendor:${product.product_code}`,
                                title: this.getShortText(textMessage.moreFromSupplier[this.user.lang], 24),
                                description: textMessage.moreFromSupplierDesc[this.user.lang].replace('{{product.vendorId.name}}', product.vendorId.name),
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
        }

        const vendor = await this.getVendorById(product.vendorId._id);
        if (typeof vendor === 'string') return this.failed(vendor)

        console.log({ vendor })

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
                    wa_id: vendor.whatsapp.slice(1)
                }],
            }
        ]

        // redisplay the informations with buttons
        const contactInfo = [
            `*${vendor.name}*`,
            `📞 ${vendor.phone}`,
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
                        ? `Plus de ${product.vendorId.name}`
                        : `More from ${product.vendorId.name}`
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
                        title: this.getShortText(product.name, 24),
                        description: this.getShortText(product.description, 24),
                    }))
                }]
                // }
            }
            :
            textMessage.noProductInContext[this.user.lang]

        return this.succeed(formatMessage(message, product ? 'interactive' : 'text'));
    }

    async getProductFromStorage(content) {
        const product = this.getData(await this.getConversationProduct({
            customerNumber: this.user.phone,
            code: 'product',
        }));

        const pattern = /^P-[A-Z]{3}-\d{3}-[A-Z]\d-000$/i

        if (product && product?.name) {
            return product
        } else if (content && pattern.test(content)) {
            const product = await this.getProductByCode(content.toUpperCase())

            console.log({ product, INSTORAGE: 'INSTORAGE' })
            if (typeof product === 'string') return null
            return product
        } else {
            const productCode = await this.getConversationCode({
                customerNumber: this.user.phone,
                code: 'product',
            });
            if (!productCode) return null
            const product = await this.getProductByCode(productCode.toUpperCase())
            if (typeof product === 'string') return this.failed(product)
            return product
        }
    }

    async savedUserInfo({ customerNumber, user }) {
        const { data, status } = await this.db.updateOne({
            modelName: COLLECTION.CUSTOMERS,
            filters: { whatsapp: customerNumber },
            updateData: { language: user.lang, name: user.name },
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
        console.log({ customerNumber, lang })
        const key = `whatsapp:${customerNumber}`;
        await this.redis.set(key, lang);
        await this.redis.expire(key, this.openConversationTime); // Set 23h TTL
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


    async getConversationCode({ customerNumber, code }) {
        const key = `whatsapp:${code}:${customerNumber}`;
        return await this.redis.get(key);
    }

    async getConversationProduct({ customerNumber, code }) {
        const key = `whatsapp:${code}:${customerNumber}`;
        return await this.redis.get(key);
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