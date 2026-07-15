const axios = require('axios');
const config = require('../config');

// Uses a RapidAPI SHEIN provider. Endpoint paths differ per provider; adjust to your chosen one.
// Default assumes an endpoint like: GET /product-detail?url=<sheinUrl>
const client = axios.create({
  baseURL: `https://${config.rapidApi.host}`,
  headers: {
    'X-RapidAPI-Key': config.rapidApi.key,
    'X-RapidAPI-Host': config.rapidApi.host,
  },
  timeout: 20000,
});

function extractGoodsIdFromUrl(url) {
  // SHEIN URLs commonly end with -p-<goodsId>.html
  const m = String(url).match(/-p-(\d+)/i);
  return m ? m[1] : null;
}

async function fetchProductByUrl(sheinUrl) {
  const goodsId = extractGoodsIdFromUrl(sheinUrl);

  let raw;
  try {
    if (goodsId) {
      const { data } = await client.get('/product-detail', { params: { goods_id: goodsId } });
      raw = data;
    } else {
      const { data } = await client.get('/product-detail', { params: { url: sheinUrl } });
      raw = data;
    }
  } catch (err) {
    console.error('RapidAPI error:', err.response?.status, err.response?.data || err.message);
    throw new Error('SHEIN_FETCH_FAILED');
  }

  return normalizeProduct(raw, sheinUrl);
}

function normalizeProduct(raw, url) {
  // Try to be resilient to different response shapes.
  const info = raw?.info || raw?.data?.info || raw?.data || raw || {};
  const name = info.goods_name || info.name || info.title || 'منتج شي إن';
  const price = parseFloat(
    info.sale_price?.amount ||
    info.salePrice?.amount ||
    info.retailPrice?.amount ||
    info.price ||
    0
  ) || 0;

  const currency =
    info.sale_price?.currency ||
    info.salePrice?.currency ||
    info.currency ||
    config.currency;

  const image =
    info.goods_img ||
    info.original_img ||
    info.image ||
    (Array.isArray(info.detail_image) ? info.detail_image[0] : null) ||
    (Array.isArray(info.images) ? info.images[0] : null);

  const colors = (info.related_color || info.colors || info.mainSaleAttribute?.info || [])
    .map(c => c.goods_color_name || c.attr_value_name_en || c.name)
    .filter(Boolean);

  const sizes = (info.sizeInfo || info.attrSize || info.sizes || info.multiLevelSaleAttribute?.sku_list || [])
    .map(s => s.attr_value_name || s.size || s.name)
    .filter(Boolean);

  return {
    productId: info.goods_id || info.goodsSn || extractGoodsIdFromUrl(url) || String(Date.now()),
    url,
    name,
    price,
    currency,
    image,
    colors,
    sizes,
  };
}

function isSheinUrl(text) {
  return /shein\.(com|co|me)|\.shein\./i.test(text);
}

function extractUrl(text) {
  const m = String(text).match(/https?:\/\/[^\s]+/i);
  return m ? m[0] : null;
}

module.exports = { fetchProductByUrl, isSheinUrl, extractUrl };
