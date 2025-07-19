import { COLLECTION, ORDER_STATUS, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { Resp } from './response.service.js';
import FileManager from "../managers/file.manager.js";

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
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0, notchRecipientId: 0, bottles: 0 };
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
                    filters: { vendorId: userId }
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
                    data: { ...details, vendorId: userId, product_code, isActive: req?.activePlan }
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
                        filters: { _id: productId, vendorId: userId },
                        updateData: { $pull: { gallery: { $in: imagesToRemove } } }
                    })
                }

                // check that total gallery is within plan subscription
                const { data: galleryData, status: galleryStatus } = await this.db.getOne({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { _id: productId, vendorId: userId },
                    restrictions: { gallery: 1 }
                })

                if (galleryStatus == 'error') throw new Error(galleryData ?? 'Un expected error occured');

                const maxImagesForGallery = req?.files?.gallery ? galleryData.gallery.length + req.files.gallery.length : galleryData.gallery.length
                const totalImagesForGallery = imagesToRemove ? maxImagesForGallery - imagesToRemove.length : maxImagesForGallery
                if (req.imagesPerProduct && totalImagesForGallery > req.imagesPerProduct) return resolve(this.resp.getRes(this.resp.getError(undefined, undefined, `You have exceeded the number of images for a product gallery. Your plan allow ${req.imagesPerProduct} max`)))

                // Proceed to update the database
                const { data, status } = await this.db.updateOne({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { _id: productId, vendorId: userId },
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
                            path: 'vendorId',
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
                    filters: { vendorId: userId },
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
                    filters: { vendorId: userId, _id: productId },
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
                    filters: { vendorId: userId, _id: productId }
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
}
