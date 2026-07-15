const green = require('../services/greenApi');
const shein = require('../services/sheinApi');
const cartSvc = require('../services/cartService');
const Order = require('../models/Order');
const config = require('../config');

const WELCOME =
`يا هلا ومسهلا بك في بوت تسوق شي إن الذكي! 🛍️✨

أنا مستشارك الشخصي هنا.. ريح بالك وازهلها، جيب لي روابط المنتجات أو صورها اللي تبيها، وأنا بجمع لك السلة وأحسب لك أقوى الخصومات! وش حاب نطلب اليوم؟ 👇🏻

الأوامر السريعة:
• *سلة* — عرض سلتك
• *طلب* — تأكيد الطلب
• *مسح* — إفراغ السلة
• *مساعدة* — عرض هذه القائمة`;

function extractPhone(chatId) {
  return String(chatId || '').replace('@c.us', '');
}

function getIncomingText(body) {
  const md = body?.messageData || {};
  return (
    md.textMessageData?.textMessage ||
    md.extendedTextMessageData?.text ||
    md.quotedMessage?.textMessage ||
    ''
  ).trim();
}

async function handleWebhook(body) {
  if (body?.typeWebhook !== 'incomingMessageReceived') return;

  const chatId = body.senderData?.chatId;
  if (!chatId || !chatId.endsWith('@c.us')) return; // ignore groups

  const phone = extractPhone(chatId);
  const text = getIncomingText(body);
  if (!text) return;

  try {
    await route(phone, text);
  } catch (err) {
    console.error('handler error:', err);
    await green.sendMessage(phone, 'صار خطأ بسيط عندي 😅 جرب مرة ثانية بعد لحظات.');
  }
}

async function route(phone, text) {
  const lower = text.toLowerCase();
  const cart = await cartSvc.getCart(phone);

  // Global commands
  if (/^(hi|hello|hey|السلام|مرحبا|هلا|ابدأ|start|بدء)$/i.test(text)) {
    return green.sendMessage(phone, WELCOME);
  }
  if (/^(مساعدة|help|قائمة)$/i.test(text)) return green.sendMessage(phone, WELCOME);
  if (/^(سلة|cart|السلة)$/i.test(text)) return green.sendMessage(phone, cartSvc.renderCart(cart));
  if (/^(مسح|clear|إفراغ|افراغ)$/i.test(text)) {
    await cartSvc.clearCart(phone);
    return green.sendMessage(phone, 'تم إفراغ سلتك ✅');
  }
  if (/^(طلب|تأكيد|تاكيد|checkout|order)$/i.test(text)) {
    return startCheckout(phone, cart);
  }

  // Checkout flow states
  if (cart.state === 'checkout_name') return captureName(phone, text);
  if (cart.state === 'checkout_address') return captureAddress(phone, text);
  if (cart.state === 'checkout_altphone') return captureAltPhone(phone, text);

  // Awaiting size/color for pending item
  if (cart.state === 'awaiting_size') return captureSize(phone, text);
  if (cart.state === 'awaiting_color') return captureColor(phone, text);

  // Link handling
  const url = shein.extractUrl(text);
  if (url && shein.isSheinUrl(url)) {
    return handleSheinLink(phone, url);
  }

  return green.sendMessage(phone,
    'ما فهمت طلبك تماماً 🤔\nأرسل لي *رابط منتج من شي إن*، أو اكتب *مساعدة* لعرض الأوامر.');
}

async function handleSheinLink(phone, url) {
  await green.sendMessage(phone, 'لحظات… أجيب لك تفاصيل المنتج من شي إن 🔎');
  let product;
  try {
    product = await shein.fetchProductByUrl(url);
  } catch {
    return green.sendMessage(phone, 'ما قدرت أجيب تفاصيل المنتج الحين 😔 جرب رابط ثاني أو أعد المحاولة.');
  }

  const caption =
`🛍️ *${product.name}*
💰 السعر: *${product.price} ${product.currency}*
${product.colors?.length ? `🎨 الألوان: ${product.colors.slice(0, 8).join('، ')}` : ''}
${product.sizes?.length ? `📏 المقاسات: ${product.sizes.slice(0, 12).join('، ')}` : ''}

الرجاء إرسال *المقاس* المطلوب 👇🏻`;

  if (product.image) {
    try { await green.sendFileByUrl(phone, product.image, 'product.jpg', caption); }
    catch { await green.sendMessage(phone, caption); }
  } else {
    await green.sendMessage(phone, caption);
  }

  await cartSvc.setState(phone, 'awaiting_size', { pendingItem: product });
}

async function captureSize(phone, text) {
  const cart = await cartSvc.getCart(phone);
  if (!cart.pendingItem) return cartSvc.setState(phone, 'idle');
  cart.pendingItem.size = text.trim();
  cart.state = 'awaiting_color';
  await cart.save();

  const colors = cart.pendingItem.colors || [];
  await green.sendMessage(phone,
    colors.length
      ? `تمام ✅ اختر *اللون*:\n${colors.slice(0, 8).map((c, i) => `${i + 1}. ${c}`).join('\n')}`
      : 'تمام ✅ أرسل *اللون* المطلوب (أو اكتب "بدون" إذا ما تحتاج تحديد).');
}

async function captureColor(phone, text) {
  const cart = await cartSvc.getCart(phone);
  if (!cart.pendingItem) return cartSvc.setState(phone, 'idle');
  const value = text.trim();
  let color = value;
  const idx = parseInt(value, 10);
  if (!isNaN(idx) && cart.pendingItem.colors?.[idx - 1]) color = cart.pendingItem.colors[idx - 1];
  if (/^بدون$/i.test(value)) color = '';

  const item = {
    productId: cart.pendingItem.productId,
    url: cart.pendingItem.url,
    name: cart.pendingItem.name,
    image: cart.pendingItem.image,
    price: cart.pendingItem.price,
    currency: cart.pendingItem.currency,
    size: cart.pendingItem.size,
    color,
    quantity: 1,
  };

  await cartSvc.addItem(phone, item);
  const updated = await cartSvc.getCart(phone);
  await green.sendMessage(phone, `تمت الإضافة للسلة ✅\n\n${cartSvc.renderCart(updated)}`);
}

async function startCheckout(phone, cart) {
  if (!cart.items.length) {
    return green.sendMessage(phone, 'سلتك فاضية 🛒 أضف منتجات قبل تأكيد الطلب.');
  }
  await cartSvc.setState(phone, 'checkout_name');
  return green.sendMessage(phone, 'حلو! نبدأ إجراءات الطلب 📝\nأرسل *الاسم الكامل* لصاحب الشحنة:');
}

async function captureName(phone, text) {
  const cart = await cartSvc.getCart(phone);
  cart.address = { ...(cart.address?.toObject?.() || {}), fullName: text.trim() };
  cart.state = 'checkout_address';
  await cart.save();
  return green.sendMessage(phone, 'ممتاز 👌🏻 الحين أرسل *عنوان التوصيل بالتفصيل* (المدينة، الحي، الشارع، أقرب معلم):');
}

async function captureAddress(phone, text) {
  const cart = await cartSvc.getCart(phone);
  cart.address = { ...(cart.address?.toObject?.() || {}), address: text.trim() };
  cart.state = 'checkout_altphone';
  await cart.save();
  return green.sendMessage(phone, 'تمام ✅ أرسل *رقم جوال بديل* للتواصل (أو اكتب "تخطي" إذا ما فيه):');
}

async function captureAltPhone(phone, text) {
  const cart = await cartSvc.getCart(phone);
  const altPhone = /^(تخطي|skip)$/i.test(text.trim()) ? '' : text.trim();
  cart.address = { ...(cart.address?.toObject?.() || {}), altPhone };
  await cart.save();

  const totals = cartSvc.calcTotals(cart);
  const order = await Order.create({
    phone,
    items: cart.items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    total: totals.total,
    currency: totals.currency,
    customer: cart.address,
  });

  const summary =
`✅ *استلمنا طلبك يا بطل!*
رقم الطلب: *${order._id.toString().slice(-6).toUpperCase()}*

🧾 الإجمالي: ${totals.total} ${totals.currency}
📦 راح نجهز شحنتك ونحدّثك أول بأول.
شكراً لثقتك فينا 💛`;

  await green.sendMessage(phone, summary);
  await cartSvc.clearCart(phone);
  await notifyAdmin(order);
}

async function notifyAdmin(order) {
  if (!config.admin.phone) return;
  const itemsText = order.items.map((i, idx) =>
    `${idx + 1}. ${i.name}\n   📏 ${i.size || '-'} | 🎨 ${i.color || '-'} | 💰 ${i.price} ${i.currency}\n   🔗 ${i.url}`
  ).join('\n\n');

  const msg =
`🔔 *طلب جديد*
رقم الطلب: ${order._id}
👤 ${order.customer?.fullName}
📱 ${order.phone}${order.customer?.altPhone ? ` | بديل: ${order.customer.altPhone}` : ''}
📍 ${order.customer?.address}

*المنتجات:*
${itemsText}

المجموع: ${order.subtotal} ${order.currency}
الخصم: -${order.discount} ${order.currency}
*الإجمالي: ${order.total} ${order.currency}*`;

  try { await green.sendMessage(config.admin.phone, msg); }
  catch (e) { console.error('notifyAdmin failed:', e.message); }
}

async function sendTrackingUpdate(orderId, trackingNumber) {
  const order = await Order.findById(orderId);
  if (!order) throw new Error('ORDER_NOT_FOUND');
  order.trackingNumber = trackingNumber;
  order.status = 'shipped';
  await order.save();

  const msg =
`أبشرك يا بطل! 🎉
شحنتك الحين تحركت وهي في الطريق إليك 🚚✨
رقم التتبع: *${trackingNumber}*
ملبوس العافية مقدماً! 💛`;

  await green.sendMessage(order.phone, msg);
  return order;
}

module.exports = { handleWebhook, sendTrackingUpdate };
