import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";

function generateOrderCode() {
    const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `ORD-${rand}`;
}

export class OrderService {
    async getRecentOrders({ userId, limit = 3 }) {
        const orders = await Order.find({ user_id: userId }).sort({ createdAt: -1 }).limit(limit).exec();
        return orders;
    }

    async getOrderByCode({ userId, order_code }) {
        const order = await Order.findOne({ user_id: userId, order_code }).exec();
        return order;
    }

    async createOrderFromCart({ userId, phone, shipping_method = 'STANDARD', delivery_fee_minor = 0 }) {
        const cart = await Cart.findOne({ user_id: userId }).exec();
        if (!cart || !cart.items.length) throw new Error('CART_EMPTY');

        const subtotal_minor = cart.items.reduce((sum, it) => sum + (it.qty * it.price_minor), 0);
        const total_minor = subtotal_minor + Number(delivery_fee_minor);
        const order = await Order.create({
            order_code: generateOrderCode(),
            user_id: userId,
            phone,
            currency: cart.currency,
            items: cart.items,
            subtotal_minor,
            delivery_fee_minor: Number(delivery_fee_minor),
            total_minor,
            shipping_method,
        });

        // optional: clear cart after creating order
        cart.items = [];
        cart.total_minor = 0;
        await cart.save();

        return order;
    }
}


