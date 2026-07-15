require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGODB_URI,
  greenApi: {
    idInstance: process.env.GREEN_API_ID_INSTANCE,
    token: process.env.GREEN_API_TOKEN,
    baseUrl: process.env.GREEN_API_BASE_URL || 'https://api.green-api.com',
  },
  rapidApi: {
    key: process.env.RAPIDAPI_KEY,
    host: process.env.RAPIDAPI_HOST || 'unofficial-shein.p.rapidapi.com',
  },
  admin: {
    phone: process.env.ADMIN_PHONE,
  },
  promo: {
    code: process.env.PROMO_CODE || 'SHEIN10',
    percent: parseFloat(process.env.PROMO_DISCOUNT_PERCENT || '10'),
  },
  currency: process.env.CURRENCY || 'SAR',
};
