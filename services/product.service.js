import { COLLECTION, ORDER_STATUS, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import FileManager from "../managers/file.manager.js";
import Products_v1 from "../models/products_v1.model.js";
import redisClient from "../managers/redis.manager.js";
import { formatMessage, textMessage } from "./message.service.js";
import { WhatsappService } from "./whatsapp.service.js";
import { readFileSync } from 'fs';
import mongoose from "mongoose";

export class ProductService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
        this.fileManager = new FileManager()
        this.wa = new WhatsappService()
        this.redis = redisClient;
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0, notchRecipientId: 0, bottles: 0 };
        this.countriesData = JSON.parse(readFileSync(new URL('../FILES/countriesData.json', import.meta.url)))
    }

    generateProductCode(category) {
        const cleanCategory = category
            .trim()
            .toUpperCase()
            .replace(/[^A-Z]/g, '')
            .padEnd(3, 'X');


        const formattedCategory = cleanCategory.length >= 3
            ? cleanCategory.slice(0, 10)
            : cleanCategory.padEnd(3, 'X');

        const randomLetter = () => String.fromCharCode(Math.floor(Math.random() * 26) + 65);
        const randomDigit = Math.floor(Math.random() * 10);

        return `${formattedCategory}-${randomLetter()}${randomLetter()}${randomDigit}`;
    }

    genProductCode(country, category) {
        const countryCode = country
            .trim()
            .toUpperCase()
            .replace(/[^A-Z]/g, '')

        const cleanCategory = category
            .trim()
            .toUpperCase()
            .replace(/[^A-Z]/g, '')

        const formattedCategory = cleanCategory.length >= 3 ?
            cleanCategory.slice(0, 10) :
            cleanCategory.padEnd(3, 'X');

        // Generate sequential part using date (last 4 characters: letter + 3 numbers)
        const now = new Date();
        const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
        const milliseconds = now.getMilliseconds();

        // Use day of year and milliseconds to create unique combination
        const sequentialNumber = (dayOfYear * 1000 + milliseconds) % 1000;
        const letterIndex = Math.floor(sequentialNumber / 1000 * 26);
        const sequentialLetter = String.fromCharCode(65 + letterIndex);
        const formattedNumber = String(sequentialNumber).padStart(3, '0');

        return `${countryCode}-${formattedCategory}-${sequentialLetter}${formattedNumber}`;
    }


    bulkUploadProducts = async (productsData = []) => {
        if (!Array.isArray(productsData) || productsData.length === 0) {
            throw new Error("No product data provided");
        }

        const sanitizedProducts = productsData.map(product => {
            const { image, gallery, ...rest } = product;
            rest.product_code = this.genProductCode(rest.country, rest.category[0])
            return rest;
        });

        // Remove duplicates based on product_code before insert
        const uniqueCodes = [...new Set(sanitizedProducts.map(p => p.product_code))];
        const existing = await Product.find({ product_code: { $in: uniqueCodes } }).select("product_code");
        const existingCodes = new Set(existing.map(e => e.product_code));

        const filtered = sanitizedProducts.filter(p => !existingCodes.has(p.product_code));

        if (filtered.length === 0) {
            return { inserted: 0, skipped: sanitizedProducts.length, message: "All products already exist" };
        }

        try {
            const result = await Product.insertMany(filtered, { ordered: false });
            return {
                inserted: result.length,
                skipped: sanitizedProducts.length - result.length,
                message: "Bulk upload completed",
            };
        } catch (err) {
            // Handle validation or duplicate issues gracefully
            console.error("Bulk upload error:", err);
            throw new Error("Error during bulk upload: " + err.message);
        }
    };

    async bulkPreUploadProductsWithValidation() {
        return new Promise(async (resolve, reject) => {
            try {
                const successfulInserts = [];
                const failedInserts = [];
                const productsData = this.req.body

                for (const productData of productsData) {
                    try {
                        // Omit image and gallery fields
                        const { image, gallery, ...productWithoutImages } = productData;

                        // Generate product code if not provided
                        // if (!productWithoutImages.product_code) {
                        productWithoutImages.product_code = this.genProductCode(
                            productWithoutImages.country,
                            productWithoutImages.category[0]
                        );
                        // }

                        // Create product instance for validation
                        const product = new Products_v1(productWithoutImages);

                        // Validate the product
                        await product.validate();

                        // Save the product
                        const savedProduct = await product.save();
                        successfulInserts.push(savedProduct);

                    } catch (productError) {
                        failedInserts.push({
                            productData: productData,
                            error: productError.message
                        });
                    }
                }

                resolve({
                    success: true,
                    summary: {
                        total: productsData.length,
                        successful: successfulInserts.length,
                        failed: failedInserts.length
                    },
                    successfulInserts,
                    failedInserts
                });

            } catch (error) {
                console.error('Bulk upload with validation error:', error);
                reject({
                    success: false,
                    error: error.message
                });
            }
        })

    }

    addProduct({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                if (!req.files.image) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, "No image file provide. An image is required for every product")));

                const details = req.cleanProductData;
                const { userId, role } = req.authInfo;

                // Check if is within subscribe plan
                // faqs
                if (details.faqs && req.faqs && details.faqs.length > req.faqs) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `You have exceeded the number of Faqs. Your plan allow ${req.faqs} max`)))
                // products
                const { data: countData, status: countStatus } = await this.db.count({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { vendor_id: userId }
                })
                if (req.products && countData >= req.products) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `You have exceeded the number of Products. Your plan allow ${req.products} max`)))

                // check the delivery options
                if (!details.deliveryMethods.length) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `A delivery method must be provided`)))

                if (!details.deliveryMethods.includes('home_delivery')) details.deliveryAgentId = null
                if (!details.deliveryMethods.includes('pickup')) details.pickupAddress = null

                // proceed
                const product_code = this.generateProductCode(details?.category)

                const { data, status } = await this.db.save({
                    modelName: COLLECTION.PRODUCTS,
                    data: { ...details, vendor_id: userId, product_code, isActive: req?.activePlan }
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                // now that the data is saved in the db,
                // now save the file in firebase
                let productData = data;

                if (req.files) {
                    try {
                        const urls = await req.saveFile({
                            fileFields: req.files,
                            directory: `whatsapp-products/${data._id}/`,
                            onFileUploadProgress: async (progressInfo) => {
                                // console.log({ FileUploadProgress: JSON.stringify(progressInfo, null, 2) })
                                // await this.sendWebSocketUpdate({
                                //     type: 'progress',
                                //     field: progressInfo.field,
                                //     fileIndex: progressInfo.fileIndex,
                                //     progress: progressInfo.progress,
                                //     fileName: progressInfo.fileName,
                                //     message: `Uploading ${progressInfo.fileName}: ${Math.round(progressInfo.progress)}%`
                                // });
                            }
                        });

                        const updatedData = await this.db.updateOne({
                            modelName: COLLECTION.PRODUCTS,
                            filters: { _id: data._id },
                            updateData: { ...urls },
                            restrictions: this.restrictions,
                        });

                        if (updatedData.status === 'error' || !updatedData.data) throw new Error(updatedData.data);

                        productData = updatedData.data;
                    } catch (error) {
                        reject(this.resp.getRes(this.resp.getError(undefined, undefined, error)));
                    }
                }

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: productData }),
                    message: 'Products saved successfully',
                    field: 'info',
                }));
                // return resolve(this.resp.getRes({message: respData}));
            } catch (error) {
                error.message = `Error in addProduct: ${error.message}`;
                reject(error);
            }
        })
    }

    updateProduct({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { imagesToRemove, productId, ...details } = req.cleanProductData;
                const { userId, role } = req.authInfo;

                // Check if is within subscribe plan
                // faqs
                if (details.faqs && req.faqs && details.faqs.length > req.faqs) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `You have exceeded the number of Faqs. Your plan allow ${req.faqs} max`)))

                // check the delivery options
                // if (!details.deliveryMethods.length) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `A delivery method must be provided`)))

                if (details.deliveryMethods && Array.isArray(details.deliveryMethods)) {
                    if (!details.deliveryMethods.includes('home_delivery')) details.deliveryAgentId = null
                    if (!details.deliveryMethods.includes('pickup')) details.pickupAddress = null
                }

                // proceed
                let newFiles = {}
                // check if we need to update the image or gallery
                if (req.files) {
                    const urls = await req.saveFile({
                        fileFields: req.files,
                        directory: `whatsapp-products/${productId}/`,
                    });

                    newFiles = { ...(urls.image.length ? { image: urls.image } : {}), ...(urls.gallery.length ? { $addToSet: { gallery: { $each: urls.gallery } } } : {}) }
                }

                if (imagesToRemove && imagesToRemove.length > 0) {
                    // Delete old files 
                    await this.fileManager.deleteFiles({ fileUrls: imagesToRemove, path: `whatsapp-products/${productId}/` })
                    // update the poduct gallery by removing those old files
                    await this.db.updateOne({
                        modelName: COLLECTION.PRODUCTS,
                        filters: { _id: productId, vendor_id: userId },
                        updateData: { $pull: { gallery: { $in: imagesToRemove } } }
                    })
                }

                // check that total gallery is within plan subscription
                const { data: galleryData, status: galleryStatus } = await this.db.getOne({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { _id: productId, vendor_id: userId },
                    restrictions: { gallery: 1 }
                })

                if (galleryStatus == 'error') throw new Error(galleryData ?? 'Un expected error occured');

                const maxImagesForGallery = req?.files?.gallery ? galleryData.gallery.length + req.files.gallery.length : galleryData.gallery.length
                const totalImagesForGallery = imagesToRemove ? maxImagesForGallery - imagesToRemove.length : maxImagesForGallery
                if (req.imagesPerProduct && totalImagesForGallery > req.imagesPerProduct) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `You have exceeded the number of images for a product gallery. Your plan allow ${req.imagesPerProduct} max`)))

                // Proceed to update the database
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { _id: productId, vendor_id: userId },
                    updateData: { ...details, ...newFiles },
                    restrictions: this.restrictions
                });

                if (status == 'error') throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Products updated successfully',
                    field: 'info',
                }));

            } catch (error) {
                error.message = `Error in updateProduct: ${error.message}`;
                reject(error);
            }
        })
    }

    getProductById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { role, userId } = req.authInfo
                const { productId } = req.cleanProductIdData

                const { data, status } = await this.db.getOneWithRefs({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { _id: productId, ...(!!role && !!userId && role !== ROLE.DELIVERY_AGENT ? {} : { isActive: true, isAvailable: true }) },
                    refs: [
                        {
                            path: 'vendor_id',
                            select: 'name logo whatsapp shopName'
                        },
                        {
                            path: 'deliveryAgentId',
                            select: 'name region logo whatsapp isVerify delivery_fee shopName'
                        }
                    ]
                })

                if (status === 'error' || !data) throw new Error(data ?? 'An unexpected error occured')

                return resolve(this.resp.getRes({ message: data }));
            } catch (error) {
                error.message = `Error in getProductById: ${error.message}`;
                reject(error);
            }
        })
    }

    getMyProduct({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;

                const { data, status } = await this.db.getMany({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { vendor_id: userId },
                    restrictions: this.restrictions,
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Products fetched successfully',
                    field: 'info',
                }));
                // return resolve(this.resp.getRes({message: respData}));
            } catch (error) {
                error.message = `Error in getMyProduct: ${error.message}`;
                reject(error);
            }
        })
    }

    deleteProductById({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const { userId, role } = req.authInfo;

                const { productId } = req.cleanProductIdData
                const { data: toDelete, status: toDeleteStatus } = await this.db.getOne({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { vendor_id: userId, _id: productId },
                    restrictions: { image: 1, gallery: 1 }
                })

                if (toDeleteStatus === 'error') throw new Error(toDelete ?? 'Un expected error occured');

                const pendingStatus = [ORDER_STATUS.PENDING, ORDER_STATUS.READ, ORDER_STATUS.ON_HOLD]

                // check if product is currently in order log
                const { data: orderData, status: orderStatus } = await this.db.getOne({
                    modelName: COLLECTION.DELIVERY_LOGS,
                    filters: { productId, status: { $in: pendingStatus } },
                })

                if (orderStatus === 'error') throw new Error(orderData ?? 'Un expected error occured');
                if (orderData) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `You can not delete a product that has a ${pendingStatus.join(', ')} status`)));

                const { image, gallery } = toDelete

                await this.fileManager.deleteFiles({ fileUrls: [...image, ...gallery], path: `whatsapp-products/${productId}/` })

                const { data, status } = await this.db.deleteOne({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { vendor_id: userId, _id: productId }
                });

                if (status === 'error') throw new Error(data ?? 'Un expected error occured');

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: data }),
                    message: 'Products Deleted',
                    field: 'info',
                }));
                // return resolve(this.resp.getRes({message: respData}));
            } catch (error) {
                error.message = `Error in getMyProduct: ${error.message}`;
                reject(error);
            }
        })
    }

    /**
     * Get products by RAG search results with validation and template generation
     * @param {Array} products_ids - Array of {id: string, score: number} from RAG search
     * @param {string} lang - User's language preference
     * @param {string} userId - User ID for Redis state management
     * @returns {Promise} Formatted message template
     */
    async getProductsFromRAGSearch() {
        return new Promise(async (resolve, reject) => {
            try {
                const { product_ids, user_info } = this.req.body
                const { userId, roles, name, lang, region, phone, compactMode } = user_info
                // Validate input
                if (!Array.isArray(product_ids) || product_ids.length === 0) {
                    return resolve(this._createNoProductsMessage(lang));
                }

                // Extract and validate product IDs
                const validatedProducts = this._validateAndSortProductIds(product_ids);

                if (validatedProducts.validIds.length === 0) {
                    return resolve(this._createNoProductsMessage(lang));
                }

                // Get current batch (first 3 products)
                const currentBatch = validatedProducts.validIds.slice(0, 3);
                const hasMore = validatedProducts.validIds.length > 3;

                // Fetch product details **** check if we still have 3 products as they should be active
                const products = await this._fetchProductsByIds(currentBatch, user_info);

                // console.log({ products: JSON.stringify(products, null, 2) })

                if (products.length === 0) {
                    return resolve(this._createNoProductsMessage(lang));
                }

                // Save state to Redis for pagination
                if (hasMore) {
                    await this._saveProductStateToRedis(userId, validatedProducts.validIds, 3);
                }

                // Generate appropriate template based on product count
                let template;
                if (products.length === 1) {
                    template = this._createSingleProductTemplate({ product: products[0], lang, compactMode, region });
                } else {
                    template = this._createMultipleProductsTemplate({ products, lang, hasMore, compactMode, region });
                }

                if (Array.isArray(template)) {
                    for (const message of template) {
                        const respo = await this.wa.sendMessage(phone, message);
                        // console.log({ respo: JSON.stringify(respo, null, 2) })
                        await new Promise(resolve => setTimeout(resolve, 1500)); // 1-second delay
                    }
                } else {
                    const respo = await this.wa.sendMessage(phone, template);
                    console.log({ respo: JSON.stringify(respo, null, 2) })
                }

                return resolve(this.resp.getRes({ message: template }));

            } catch (error) {
                error.message = `Error in getProductsFromRAGSearch: ${error.message}`;
                reject(error);
            }
        });
    }

    /**
     * Get next batch of products for pagination
     * @param {string} userId - User ID for Redis state retrieval
     * @param {string} lang - User's language preference
     * @returns {Promise} Formatted message template for next batch
     */
    async getMoreProducts(phone, userId, lang) {
        return new Promise(async (resolve, reject) => {
            try {
                // Retrieve state from Redis
                const state = await this._getProductStateFromRedis(userId);

                if (!state || !state.productIds || state.currentIndex >= state.productIds.length) {
                    return resolve(this._createNoMoreProductsMessage(lang));
                }

                // Get next batch
                const nextBatch = state.productIds.slice(state.currentIndex, state.currentIndex + 3);
                const hasMore = state.currentIndex + 3 < state.productIds.length;

                // Fetch product details
                const products = await this._fetchProductsByIds(nextBatch);

                if (products.length === 0) {
                    return resolve(this._createNoMoreProductsMessage(lang));
                }

                // Update Redis state
                if (hasMore) {
                    const newIndex = state.currentIndex + 3;
                    await this._saveProductStateToRedis(userId, state.productIds, newIndex);
                } else {
                    // Remove state if no more products
                    await this._clearProductStateFromRedis(userId);
                }

                // Generate template
                const template = this._createMultipleProductsTemplate(products, lang, hasMore);

                if (Array.isArray(template)) {
                    for (const message of template) {
                        await this.wa.sendMessage(phone, message);
                        await new Promise(resolve => setTimeout(resolve, 1500)); // 1-second delay
                    }
                } else {
                    await this.wa.sendMessage(phone, template);
                }

                return resolve(this.resp.getRes({ message: template }));

            } catch (error) {
                error.message = `Error in getMoreProducts: ${error.message}`;
                reject(error);
            }
        });
    }

    /**
     * Validate product IDs and sort by relevance score
     */
    _validateAndSortProductIds(product_ids) {
        const validIds = [];
        const invalidIds = [];

        product_ids.forEach(_id => {
            if ((/^[0-9a-fA-F]{24}$/).test(_id)) {
                validIds.push(_id);
            } else {
                invalidIds.push(_id);
            }
        });

        // console.log({ product_ids })

        // // Sort by relevance score (descending)
        // validIds.sort((a, b) => b.score - a.score);

        return {
            validIds,
            invalidIds,
            totalValid: validIds.length,
            totalInvalid: invalidIds.length
        };
    }

    /**
     * Fetch products by IDs with vendor and delivery agent information
     */
    async _fetchProductsByIds(productIds, user_info) {
        const { data, status } = await this.db.getManyWithRefs({
            modelName: COLLECTION.PRODUCTS_V1,
            filters: {
                _id: { $in: productIds },
                is_active: 1
            },
            refs: [
                {
                    path: 'vendor_id',
                    select: 'name logo whatsapp shopName'
                },
                {
                    path: 'delivery_agents.agents',
                    select: 'name region logo whatsapp isVerify delivery_fee shopName'
                }
            ]
        });

        if (status === 'error' || !data) {
            console.error('Error fetching products:', data);
            // return empty array on error as we are passing through AI
            return [];
        }

        // Maintain original order from productIds array
        const productMap = new Map(data.map(product => [product._id.toString(), product]));
        return productIds.map(id => productMap.get(id)).filter(product => product !== undefined);
    }

    /**
     * Create template for single product (button format)
     */
    _createSingleProductTemplate({ product, lang, compactMode, region }) {
        const footer = textMessage.footer_vendor[lang].replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id?.name || 'Unknown Vendor');

        const header = compactMode ? {
            type: "text",
            text: this.utils.getShortText(`${product.name} - ${product.price} FCFA`, 60)
        } : {
            type: "image",
            image: {
                link: product.image[0]
            }
        }

        // const displayType = compactMode ? {
        //     button: textMessage.optionsList[lang] || 'Take Action', // List button title
        //     sections: [
        //         {
        //             title: textMessage.productOptions[lang] || 'Product Options',
        //             rows: [
        //                 {
        //                     id: `/add_to_cart:${product.product_code}`,
        //                     title: `🛒 ${textMessage.addToCart[lang]}`,
        //                     description: textMessage.addToCartDescription[lang]
        //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
        //                 },
        //                 {
        //                     id: `/buy_now:${product.product_code}`,
        //                     title: `💰 ${textMessage.buyNow[lang]}`,
        //                     description: textMessage.buyNowDescription[lang]
        //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
        //                 },
        //                 {
        //                     id: `/more_options:${product.product_code}`,
        //                     title: `ℹ️ ${textMessage.moreOptionBtn[lang]}`,
        //                     description: textMessage.moreOptionsDescription[lang]
        //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
        //                 },
        //                 {
        //                     id: `/view_gallery:${product.product_code}`,
        //                     title: `🖼️ ${textMessage.viewGallery[lang]}`,
        //                     description: textMessage.viewGalleryDescription[lang]
        //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
        //                 },
        //             ]
        //         }
        //     ]
        // } : {
        //     buttons: [
        //         {
        //             type: "reply",
        //             reply: {
        //                 id: `/add_to_cart:${product.product_code}`,
        //                 title: `🛒 ${textMessage.addToCart[lang]}`,
        //             }
        //         },
        //         {
        //             type: "reply",
        //             reply: {
        //                 id: `/buy_now:${product.product_code}`,
        //                 title: `💰 ${textMessage.buyNow[lang]}`,
        //             }
        //         },
        //         {
        //             type: "reply",
        //             reply: {
        //                 id: `/more_options:${product.product_code}`,
        //                 title: `ℹ️ ${textMessage.moreOptionBtn[lang]}`,
        //             }
        //         }
        //     ]
        // }

        const message = {
            message: this._formatProductBody({ product, lang, compactMode, region }),
            type: compactMode ? "list" : "button",
            header,
            footer: {
                text: this.utils.getShortText(footer, 60)
            },

            ...this._getProductActionDisplay({ product, lang, compactMode })
        };

        return formatMessage(message, 'interactive');
    }

    /**
     * Create template for multiple products (list format)
     */
    _createMultipleProductsTemplate({ products, lang, hasMore = false, compactMode, region }) {
        // Create individual product templates with list buttons
        const productTemplates = products.map(product => {
            const footer = textMessage.footer_vendor[lang]
                .replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id?.name || 'Unknown Vendor');

            const header = compactMode ? {
                type: "text",
                text: this.utils.getShortText(`${product.name} - ${product.price} FCFA`, 60)
            } : {
                type: "image",
                image: {
                    link: product.image[0]
                }
            }

            // const displayType = compactMode ? {
            //     button: textMessage.optionsList[lang] || 'Take Action', // List button title
            //     sections: [
            //         {
            //             title: textMessage.productOptions[lang] || 'Product Options',
            //             rows: [
            //                 {
            //                     id: `/add_to_cart:${product.product_code}`,
            //                     title: `🛒 ${textMessage.addToCart[lang]}`,
            //                     description: textMessage.addToCartDescription[lang]
            //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
            //                 },
            //                 {
            //                     id: `/buy_now:${product.product_code}`,
            //                     title: `💰 ${textMessage.buyNow[lang]}`,
            //                     description: textMessage.buyNowDescription[lang]
            //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
            //                 },
            //                 {
            //                     id: `/more_options:${product.product_code}`,
            //                     title: `ℹ️ ${textMessage.moreOptionBtn[lang]}`,
            //                     description: textMessage.moreOptionsDescription[lang]
            //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
            //                 },
            //                 {
            //                     id: `/view_gallery:${product.product_code}`,
            //                     title: `🖼️ ${textMessage.viewGallery[lang]}`,
            //                     description: textMessage.viewGalleryDescription[lang]
            //                         .replace('{{product.name}}', this.utils.getShortText(product.name, 30)),
            //                 },
            //             ]
            //         }
            //     ]
            // } : {
            //     buttons: [
            //         {
            //             type: "reply",
            //             reply: {
            //                 id: `/add_to_cart:${product.product_code}`,
            //                 title: `🛒 ${textMessage.addToCart[lang]}`,
            //             }
            //         },
            //         {
            //             type: "reply",
            //             reply: {
            //                 id: `/buy_now:${product.product_code}`,
            //                 title: `💰 ${textMessage.buyNow[lang]}`,
            //             }
            //         },
            //         {
            //             type: "reply",
            //             reply: {
            //                 id: `/more_options:${product.product_code}`,
            //                 title: `ℹ️ ${textMessage.moreOptionBtn[lang]}`,
            //             }
            //         }
            //     ]
            // }

            const message = {
                message: this._formatProductBody({ product, lang, compactMode, region }),
                type: compactMode ? "list" : "button",
                header,
                footer: {
                    text: this.utils.getShortText(footer, 60)
                },
                ...this._getProductActionDisplay({ product, lang, compactMode })
            };

            return formatMessage(message, 'interactive');
        });

        // If there are more products, add a "View More" template
        if (hasMore) {
            const viewMoreTemplate = this._createViewMoreTemplate(lang);
            productTemplates.push(viewMoreTemplate);
        }

        return productTemplates;
    }

    _getProductActionDisplay({ product, lang, compactMode }) {
        const productName = this.utils.getShortText(product.name, 30);

        if (compactMode) {
            return {
                button: textMessage.optionsList[lang] || 'Take action',
                sections: [
                    {
                        title: textMessage.productOptions[lang] || 'Product options',
                        rows: [
                            {
                                id: `/add_to_cart:${product.product_code}`,
                                title: `🛒 ${textMessage.addToCart[lang]}`,
                                description: textMessage.addToCartDescription[lang]
                                    .replace('{{product.name}}', productName),
                            },
                            {
                                id: `/buy_now:${product.product_code}`,
                                title: `💰 ${textMessage.buyNow[lang]}`,
                                description: textMessage.buyNowDescription[lang]
                                    .replace('{{product.name}}', productName),
                            },
                            // {
                            //     id: `/more_options:${product.product_code}`,
                            //     title: `ℹ️ ${textMessage.moreOptionBtn[lang]}`,
                            //     description: textMessage.moreOptionsDescription[lang]
                            //         .replace('{{product.name}}', productName),
                            // },
                            {
                                id: `/view_gallery:${product.product_code}`,
                                title: `🖼️ ${textMessage.viewGallery[lang]}`,
                                description: textMessage.viewGalleryDescription[lang]
                                    .replace('{{product.name}}', productName),
                            },
                            {
                                id: `/view_faqs:${product.product_code}`,
                                title: `❓ ${textMessage.viewFaq[lang]}`,
                                description: textMessage.viewFaqDescription[lang]
                                    .replace('{{product.name}}', productName),
                            },
                        ],
                    },
                    {
                        title: textMessage.contacts[lang],
                        rows: [
                            {
                                id: `/vendor_contact:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.supplierContact[lang], 24),
                                description: textMessage.supplierContactDesc[lang].replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id.name),
                            },
                            {
                                id: `/more_from_vendor:${product.product_code}`,
                                title: this.utils.getShortText(textMessage.moreFromSupplier[lang], 24),
                                description: textMessage.moreFromSupplierDesc[lang].replace('{{product.vendor_id.shopName}}', product.vendor_id?.shopName || product.vendor_id.name),
                            }
                        ]
                    }
                ],
            };
        }

        return {
            buttons: [
                {
                    type: 'reply',
                    reply: {
                        id: `/add_to_cart:${product.product_code}`,
                        title: `🛒 ${textMessage.addToCart[lang]}`,
                    },
                },
                {
                    type: 'reply',
                    reply: {
                        id: `/buy_now:${product.product_code}`,
                        title: `💰 ${textMessage.buyNow[lang]}`,
                    },
                },
                {
                    type: 'reply',
                    reply: {
                        id: `/more_options:${product.product_code}`,
                        title: `ℹ️ ${textMessage.moreOptionBtn[lang]}`,
                    },
                },
            ],
        };
    }

    _createViewMoreTemplate(lang) {
        const message = {
            message: textMessage.moreProductsAvailable?.[lang] || `📚 More products available from your search\n\nTap below to load the next batch:`,
            type: 'button',
            buttons: [
                {
                    type: "reply",
                    reply: {
                        id: `@view_more_products`,
                        title: '📚 View More Products'
                    }
                }
            ]
        };

        return formatMessage(message, 'interactive');
    }

    /**
     * Format product body text
     */

    // **** update this to use the service country data after having save the product country code to get the country regions
    _formatProductBody({ product, lang, compactMode, region }) {
        return (textMessage.productBodyMessage[lang])
            .replace('{{product.name}}', compactMode ? '' : `*${product.name}*\n\n`)
            .replace('{{product.price}}', compactMode ? '' : '💰 _' + textMessage.price[lang] + '_: `' + product.price + ' FCFA`\n')
            .replace('{{product.product_code}}', product.product_code)
            .replace('{{product.delivery_fee}}', region && !product.has_delivery_fee[region] ? '`' + textMessage.free[lang] + '`' : `\n•    ${textMessage.feeVaryByAgentAndRegion[lang]}`)
            .replace('{{product.region}}', product.regions?.map(reg => {
                const region_code = this.countriesData[product.country].regions[reg] || null;
                const regionName = region_code
                    ? region_code[lang]
                    : reg;
                console.log(reg, region_code)
                return region && reg === region ? `*${regionName}*` : regionName;
            }).join(', ') || '')
            .replace('{{product.description}}', this.utils.getShortText(product.description, 710))
            // .replace('{{product.delivery_methods}}', `\n${product.delivery_methods?.map(text => `•    ${textMessage[text]?.[lang] || text}`).join('\n')} \n`)
            .replace('{{product.delivery_methods}}', `\n${region && product.delivery_methods?.[region]
                ? product.delivery_methods[region].map(text => `•    ${textMessage[text]?.[lang] || text}`).join('\n')
                : `•    ${textMessage.deliveryMethodVariesByRegion[lang]}`
                } \n`)
            .replace('{{product.payment_methods}}', `\n${product.payment_options?.map(text => `•    ${textMessage[text]?.[lang] || text}`).join('\n')} \n`);
    }

    /**
     * Redis state management methods
     */
    async _saveProductStateToRedis(userId, productIds, currentIndex) {
        const state = {
            productIds,
            currentIndex,
            timestamp: Date.now(),
            expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
        };

        // Using Redis to store state with 1-day expiration
        await this.redis.setex(`product_search:${userId}`, 86400, JSON.stringify(state));
    }

    async _getProductStateFromRedis(userId) {
        const state = await this.redis.get(`product_search:${userId}`);
        return state ? JSON.parse(state) : null;
    }

    async _clearProductStateFromRedis(userId) {
        await this.redis.del(`product_search:${userId}`);
    }

    /**
     * Error/empty state messages
     */
    _createNoProductsMessage(lang) {
        const message = textMessage.noProductsFound?.[lang] || 'No products found matching your search criteria.';
        return formatMessage(message, 'text');
    }

    _createNoMoreProductsMessage(lang) {
        const message = textMessage.noMoreProducts?.[lang] || 'No more products available from your search.';
        return formatMessage(message, 'text');
    }

}
