import Cart from "../models/cart.model.js";
import Products from "../models/products.model.js";

export class CartService {
    async getOrCreateCartByUser({ userId, phone, currency = 'XAF' }) {
        let cart = await Cart.findOne({ user_id: userId }).exec();
        if (!cart) {
            cart = await Cart.create({ user_id: userId, phone, currency, items: [], total_minor: 0 });
        }
        return cart;
    }

    async addItem({ userId, phone, product_code, qty = 1 }) {
        const product = await Products.findOne({ product_code }).exec();
        if (!product) throw new Error('PRODUCT_NOT_FOUND');
        const price_minor = Number(product.price);
        const cart = await this.getOrCreateCartByUser({ userId, phone });

        const idx = cart.items.findIndex(i => String(i.product_id) === String(product._id));
        if (idx >= 0) {
            cart.items[idx].qty += qty;
        } else {
            cart.items.push({ product_id: product._id, sku: null, name: product.name, qty, price_minor });
        }
        cart.total_minor = cart.items.reduce((sum, it) => sum + (it.qty * it.price_minor), 0);
        cart.updatedAt = new Date();
        await cart.save();
        return cart;
    }

    async getCartSummary({ userId }) {
        const cart = await Cart.findOne({ user_id: userId }).exec();
        if (!cart) return { items: [], total_minor: 0 };
        return { items: cart.items.slice(0, 3), total_minor: cart.total_minor, has_more: cart.items.length > 3 };
    }
}


