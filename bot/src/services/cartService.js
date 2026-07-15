const Cart = require('../models/Cart');
const config = require('../config');

async function getCart(phone) {
  let cart = await Cart.findOne({ phone });
  if (!cart) cart = await Cart.create({ phone, items: [] });
  return cart;
}

async function addItem(phone, item) {
  const cart = await getCart(phone);
  cart.items.push(item);
  cart.state = 'idle';
  cart.pendingItem = null;
  await cart.save();
  return cart;
}

async function clearCart(phone) {
  await Cart.updateOne({ phone }, { $set: { items: [], state: 'idle', pendingItem: null, address: null } });
}

async function setState(phone, state, extra = {}) {
  const cart = await getCart(phone);
  cart.state = state;
  Object.assign(cart, extra);
  await cart.save();
  return cart;
}

function calcTotals(cart) {
  const subtotal = cart.items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
  const discount = +(subtotal * (config.promo.percent / 100)).toFixed(2);
  const total = +(subtotal - discount).toFixed(2);
  return { subtotal: +subtotal.toFixed(2), discount, total, currency: config.currency };
}

function renderCart(cart) {
  if (!cart.items.length) return 'سلتك فاضية حالياً 🛒\nأرسل لي رابط أي منتج من شي إن وأنا أضيفه لك.';

  const lines = cart.items.map((i, idx) => {
    return `*${idx + 1}.* ${i.name}\n   💰 ${i.price} ${i.currency}${i.size ? ` | 📏 ${i.size}` : ''}${i.color ? ` | 🎨 ${i.color}` : ''}${i.quantity > 1 ? ` × ${i.quantity}` : ''}`;
  });

  const t = calcTotals(cart);
  return [
    '🛍️ *سلتك الحالية:*',
    '',
    ...lines,
    '',
    `المجموع: ${t.subtotal} ${t.currency}`,
    `الخصم (${config.promo.code}): -${t.discount} ${t.currency}`,
    `*المجموع النهائي: ${t.total} ${t.currency}* ✅`,
    '',
    'أرسل *طلب* لتأكيد الطلبية، أو *مسح* لإفراغ السلة.',
  ].join('\n');
}

module.exports = { getCart, addItem, clearCart, setState, calcTotals, renderCart };
