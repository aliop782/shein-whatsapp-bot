# 🛍️ SHEIN WhatsApp Shopping Bot

بوت تسوق ذكي لواتساب متكامل مع **Green API** لواتساب و **RapidAPI (SHEIN)** لبيانات المنتجات.

## الميزات
- 👋 رسالة ترحيب تفاعلية بالعربية
- 🔗 معالج ذكي لروابط شي إن (يجيب الاسم/السعر/الصورة/الألوان/المقاسات)
- 🛒 سلة تسوق مستقلة لكل رقم مع خصم تلقائي (Promo Code)
- ✅ تدفق إتمام الطلب: الاسم → العنوان → رقم بديل
- 🔔 إشعار فوري للأدمن عند وصول طلب جديد
- 🚚 تتبع الشحنات: عند إدخال رقم التتبع من لوحة التحكم، البوت يرسل رسالة تحفيزية للزبون تلقائياً

## التشغيل

```bash
cd bot
cp .env.example .env       # عبّي المفاتيح
npm install
npm run dev
```

## إعداد الويبهوك (Green API)
1. سجّل في https://green-api.com واربط رقم واتساب عبر مسح كود QR.
2. من Console → **Settings** ضع:
   - `webhookUrl` = `https://your-domain.com/webhook`
   - فعّل `incomingWebhook = yes`

## إعداد RapidAPI (SHEIN)
1. اشترك في أي SHEIN provider على RapidAPI (مثال: `unofficial-shein.p.rapidapi.com`).
2. ضع مفتاح `RAPIDAPI_KEY` واسم `RAPIDAPI_HOST` في `.env`.
3. عدّل الـ endpoint في `src/services/sheinApi.js` حسب المزوّد.

## نقاط API للأدمن
- `GET  /admin/orders` — عرض آخر 100 طلب
- `POST /admin/orders/:id/tracking` — body: `{ "trackingNumber": "..." }` (يرسل تلقائياً رسالة التتبع للزبون)
- `GET  /health` — فحص التشغيل

## النشر
جاهز للنشر على **Railway** أو **Render**. اربط MongoDB Atlas عبر `MONGODB_URI`.
