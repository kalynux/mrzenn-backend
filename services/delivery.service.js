import fs from "fs";
import { AGENT_STATUS_IN_STORE, COLLECTION, NOTIFICATION_TYPE, ORDER_STATUS, PLAN_STATUS, PLAN_TYPE, ROLE } from '../constants/db.constant.js';
import DBManager from '../managers/db.manager.js';
import Utility from '../utils/util.js';
import { Common } from './common.service.js';
import { NotificationService } from "./notification.service.js";
import { Resp } from './response.service.js';
import FileManager from "../managers/file.manager.js";
import bcrypt from 'bcrypt';
import { WhatsappService } from "./whatsapp.service.js";
import { formatMessage, notificationMessage, textMessage } from "./message.service.js";
import { UserService } from "./user.service.js";

export class DeliveryService {
    constructor(req, res, next) {
        this.req = req;
        this.res = res;
        this.next = next;
        this.utils = new Utility();
        this.common = new Common();
        this.resp = new Resp();
        this.db = new DBManager();
        this.wa = new WhatsappService()
        this.fileManager = new FileManager()
        this.userService = new UserService()
        this.restrictions = { __v: 0, password: 0, orders: 0, agreeToTerms: 0, notchRecipientId: 0, bottles: 0 };
    }

    addDeliveryInfo({ req, res }) {
        return new Promise(async (resolve, reject) => {
            try {
                const details = req.cleanDeliveryData

                const order_code = 'ORD-' + (this.utils.generateRandomString({ type: 'alphaNumeric', length: 5 })).toUpperCase()

                // check if can send messge to customer if not, need to chat with us
                const canSendToCustomer = await this.wa.isWithin24hrWindow(details.userInfo.whatsapp.replace('+', ''))

                if (!canSendToCustomer) return resolve(this.resp.getRes(this.resp.getError('others', 'canSendYouMessage')));

                const { data: orderData, status: orderStatus } = await this.db.save({
                    modelName: COLLECTION.DELIVERY_LOGS,
                    data: { ...details, order_code }
                });

                if (orderStatus === 'error' || !orderData) throw new Error(orderData ?? 'Un expected error occured');

                // send whatsapp message to delivery agent
                const { data: agentData, status: agentStatus } = await this.db.getOne({
                    modelName: COLLECTION.DELIVERY_AGENT,
                    filters: { _id: orderData.deliveryAgentId }
                })
                if (agentStatus === 'error' || !agentData) throw new Error(agentData ?? 'Un expected error occured');

                const { data: productData, status: productStatus } = await this.db.getOne({
                    modelName: COLLECTION.PRODUCTS,
                    filters: { _id: orderData.productId }
                })
                if (productStatus === 'error' || !productData) throw new Error(productData ?? 'Un expected error occured');

                const { data: vendorData, status: vendorStatus } = await this.db.getOne({
                    modelName: COLLECTION.VENDORS,
                    filters: { _id: orderData.vendorId }
                })
                if (vendorStatus === 'error' || !vendorData) throw new Error(vendorData ?? 'Un expected error occured');

                const { data: customerData, status: customerStatus } = await this.db.getOne({
                    modelName: COLLECTION.CUSTOMERS,
                    filters: { whatsapp: orderData.userInfo.whatsapp.replace('+', '') }
                })
                if (customerStatus === 'error') throw new Error(customerData ?? 'Un expected error occured');


                const productCost = Number(orderData.userInfo.quantity) * Number(productData.price)

                const totalCost = productCost + (productData.hasDeliveryFee ? 0 : Number(agentData.delivery_fee[orderData.userInfo.deliveryType]))

                const agentMessage = {
                    message: textMessage.deliveryAgentMessage[agentData.language || 'fr']
                        .replace('{{customer.name}}', orderData.userInfo.name)
                        .replace('{{customer.phone}}', orderData.userInfo.phone || orderData.userInfo.whatsapp)
                        .replace('{{customer.address}}', orderData.userInfo.address.replace(/[\r\n,]+/g, ', '))
                        // .replace('{{customer.link}}', `https://wa.me/${orderData.userInfo.whatsapp.replace('+', '')}?text=${encodeURIComponent(textMessage.defaultAgentMsgToCx[customerData?.language || details?.lang || 'fr'].replace('{{product.name}}', productData.name).replace('{{product.quantity}}', orderData.userInfo.quantity) + '\n\n')}`)
                        .replace('{{total_cost}}', totalCost)
                        .replace('{{product.name}}', productData.name)
                        .replace('{{product.price}}', productData.price)
                        .replace('{{order.quantity}}', orderData.userInfo.quantity)
                        .replace('{{order.total_amount}}', productCost)
                        .replace('{{order.delivery_fee}}', productData.hasDeliveryFee ? textMessage.free[agentData.language || 'fr'] : `${agentData.delivery_fee[orderData.userInfo.deliveryType]} FCFA`)
                        .replace('{{product.code}}', productData.product_code)
                        .replace('{{order.notes}}', (orderData.userInfo.notes || textMessage.noAdditionalNotes[agentData.language || 'fr']).replace(/[\r\n]+/g, '\n\n> '))
                        .replace('{{vendor.name}}', vendorData.shopName || vendorData.name)
                        .replace('{{vendor.phone}}', vendorData.primaryPhone)
                        // .replace('{{vendor.link}}', `https://wa.me/${vendorData.whatsapp.replace('+', '')}?text=${encodeURIComponent(textMessage.defaultAgentMsgToCx[vendorData.language || agentData.language || 'fr'].replace('{{product.name}}', productData.name).replace('{{product.quantity}}', orderData.userInfo.quantity) + '\n\n')}`)
                        .replace('{{order.code}}', orderData.order_code)
                        .replace('{{order.createdAt}}', new Date(orderData.createdAt).toLocaleString())
                        .replace('{{order.updatedAt}}', new Date(orderData.updatedAt).toLocaleString()),
                    type: 'button',
                    header: {
                        type: "image",
                        image: {
                            link: productData.image[0]
                        }
                    },
                    buttons: [
                        {
                            type: "reply",
                            reply: {
                                id: `@agent_has_seen:${orderData._id}`,
                                title: textMessage.markAsRead[agentData.language || 'fr']
                            }
                        },
                        {
                            type: "reply",
                            reply: {
                                id: `@agent_on_way:${orderData._id}`,
                                title: textMessage.onTheWay[agentData.language || 'fr']
                            }
                        }
                    ]
                }

                const canSendToAgent = await this.wa.isWithin24hrWindow(agentData.whatsapp.replace('+', ''))

                // apply the agent message fee
                // update user plan
                const { data, status } = await this.db.getOneWithARef({
                    modelName: COLLECTION.VENDORS_PLAN,
                    filters: { vendorId: vendorData._id, availability: true },
                    referenceField: 'planId'
                })

                if (status === 'error' || !data) throw new Error(data ?? 'Un expected error occured');

                const isBalanceOk = data.balance > data.price
                await this.db.updateOne({
                    modelName: COLLECTION.VENDORS_PLAN,
                    filters: { _id: data._id },
                    updateData: {
                        $set: {
                            ...(data.plan_type === PLAN_TYPE.AUTO && !isBalanceOk && { status: PLAN_STATUS.EXPIRED, availability: false })
                        },
                        // For AUTO plans, deduct the agent option cost, for others just keep balance as is
                        $inc: {
                            balance: data.plan_type === PLAN_TYPE.AUTO ? -data.planId.interaction.agent : 0,
                            conversations: 1
                        }
                    },
                    restrictions: { _id: 1 }
                });

                if (canSendToAgent) {
                    await this.wa.sendMessage(agentData.whatsapp.replace('+', ''), formatMessage(agentMessage, 'interactive'))
                } else {
                    // send template requesting to send new orders to agent
                    const message = {
                        "messaging_product": "whatsapp",
                        "recipient_type": "individual",
                        "type": "template",
                        "template": {
                            "name": "notify_agent",
                            "language": {
                                "policy": "deterministic",
                                "code": agentData.language || "fr"
                            },
                            "components": [
                                {
                                    "type": "body",
                                    "parameters": [
                                        {
                                            "type": "text",
                                            "parameter_name": "agent_name",
                                            "text": agentData.name
                                        },
                                    ]
                                },
                                {
                                    "type": "button",
                                    "sub_type": "quick_reply",
                                    "index": "0",
                                    "parameters": [
                                        {
                                            "type": "payload",
                                            "payload": `@get_my_order:${JSON.stringify({ id: agentData._id, status: ORDER_STATUS.PENDING })}`
                                        }
                                    ]
                                },
                            ]
                        }
                    }

                    const alreadySent = await this.wa.hasSendTemplate(agentData.whatsapp.replace('+', ''), 'notify_agent');
                    if (!alreadySent) {
                        await this.wa.sendMessage(agentData.whatsapp.replace('+', ''), message)
                    }
                }

                // send confirmation to customer to let him know the order is placed
                const userLang = customerData?.language || details?.lang || 'fr'
                const userMessage = {
                    message: textMessage.deliveryMessage[userLang]
                        .replace('{{customer.name}}', orderData.userInfo.name)
                        .replace('{{customer.phone}}', orderData.userInfo.phone || orderData.userInfo.whatsapp)
                        .replace('{{customer.address}}', orderData.userInfo.address.replace(/[\r\n,]+/g, ', '))
                        .replace('{{total_cost}}', totalCost)
                        .replace('{{product.name}}', productData.name)
                        .replace('{{product.price}}', productData.price)
                        .replace('{{order.quantity}}', orderData.userInfo.quantity)
                        .replace('{{order.total_amount}}', productCost)
                        .replace('{{order.delivery_fee}}', productData.hasDeliveryFee ? textMessage.free[userLang] : `${agentData.delivery_fee[orderData.userInfo.deliveryType]} FCFA`)
                        .replace('{{product.code}}', productData.product_code)
                        .replace('{{order.notes}}', (orderData.userInfo.notes || textMessage.noAdditionalNotes[userLang]).replace(/[\r\n]+/g, '\n\n> '))
                        .replace('{{order.code}}', orderData.order_code)
                        .replace('{{order.createdAt}}', new Date(orderData.createdAt).toLocaleString()),
                    type: 'list',
                    button: textMessage.optionsList[userLang],
                    header: {
                        type: "text",
                        text: textMessage.orderSuccessfullyPlaced[userLang]
                    },
                    sections: [
                        {
                            title: textMessage.productOptions[userLang],
                            rows: [
                                {
                                    id: `@check_order_status:${orderData._id}`,
                                    title: this.utils.getShortText(textMessage.checkOrderStatus[userLang], 24),
                                    description: textMessage.checkOrderStatusDesc[userLang].replace('{{order.code}}', orderData.order_code),
                                },
                                {
                                    id: `@mark_as_delivered:${orderData._id}`,
                                    title: this.utils.getShortText(textMessage.markAsDelivered[userLang], 24),
                                    description: textMessage.markAsDeliveredDesc[userLang].replace('{{order.code}}', orderData.order_code),
                                }
                            ]
                        }
                    ]
                }

                await this.wa.sendMessage(orderData.userInfo.whatsapp.replace('+', ''), formatMessage(userMessage, 'interactive'))

                // notify the vendor by whatsapp or text (SMS)
                const canSendToVendor = await this.wa.isWithin24hrWindow(vendorData.whatsapp.replace('+', ''))

                const message = notificationMessage[NOTIFICATION_TYPE.NEW_ORDER].message[vendorData.language || 'fr']
                    .replace('{{customerName}}', orderData.userInfo.name)
                    .replace('{{customerPhone}}', orderData.userInfo.whatsapp || orderData.userInfo.phone)
                    .replace('{{productName}}', productData.name)
                    .replace('{{price}}', productData.price)
                    .replace('{{quantity}}', orderData.userInfo.quantity)
                    .replace('{{orderDate}}', new Date(orderData.createdAt).toLocaleString())
                    .replace('{{deliveryAgentName}}', agentData.name)
                    .replace('{{deliveryAgentPhone}}', agentData.whatsapp || agentData.primaryPhone)
                    .replace('{{orderCode}}', orderData.order_code)
                    .replace('{{totalPrice}}', totalCost);

                if (canSendToVendor) {
                    await this.wa.sendMessage(vendorData.whatsapp.replace('+', ''), formatMessage(message, 'text'))
                } else {
                    await this.userService.notifyVendor({ message, vendors: [{ vendorId: vendorData._id, role: ROLE.VENDOR }] })
                }

                return resolve(this.resp.setCustomRes({
                    response: this.resp.getRes({ message: orderData }),
                    message: 'Order was successfully placed',
                    field: 'info',
                }));
            } catch (error) {
                error.message = `Error in addDeliveryInfo: ${error.message}`;
                reject(error);
            }
        })
    }
}
