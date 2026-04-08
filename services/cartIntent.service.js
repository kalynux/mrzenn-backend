// import User from "../models/user.jovi.model.js";
// import { createToken } from "./token.service.js";

// export async function prepareCartIntent({ userId, phone, items = [], ttlSeconds = 600 }) {
//   if (!userId || !phone) throw new Error('userId and phone are required');
//   const preparedAt = new Date();
//   const user = await User.findById(userId).exec();
//   if (!user) throw new Error('user not found');

//   user.cart_intent.items = items.map(it => ({
//     product_id: it.product_id ? it.product_id : null,
//     sku: it.sku ? it.sku : null,
//     qty: it.qty ? it.qty : 1,
//     price_at_intent: typeof it.price_at_intent === 'number' ? it.price_at_intent : null
//   }));
//   user.cart_intent.prepared_at = preparedAt;
//   user.cart_intent.prepared_by_bot = true;
//   await user.save();

//   const payload = {
//     user_id: userId.toString(),
//     phone,
//     prepared_at: preparedAt.toISOString(),
//   };
//   const tokenDoc = await createToken({ userId, phone, purpose: 'cart_link', payload, ttlSeconds });
//   const link = `/r/ct/${tokenDoc.token}`;
//   return { link, token: tokenDoc.token, prepared_at: preparedAt, items: user.cart_intent.items };
// }

// export async function reconcileCartOnOpen({ tokenString }) {
//   const { consumeToken } = await import('./token.service.js');
//   const payload = await consumeToken({ tokenString });
//   const userId = payload.user_id;
//   const phone = payload.phone;

//   const user = await User.findById(userId).exec();
//   if (!user) throw new Error('user not found for token');
//   if (user.phone !== phone) throw new Error('token phone mismatch');

//   const intent = user.cart_intent || { items: [] };
//   const items = intent.items || [];

//   return {
//     ok: true,
//     user_id: userId,
//     phone,
//     items,
//     note: 'Platform must revalidate stock and prices and merge idempotently'
//   };
// }


