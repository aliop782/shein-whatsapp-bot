const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  phone: { type: String, index: true },
  items: Array,
  subtotal: Number,
  discount: Number,
  total: Number,
  currency: String,
  customer: {
    fullName: String,
    address: String,
    altPhone: String,
  },
  status: { type: String, default: 'new' }, // new | processing | shipped | delivered
  trackingNumber: String,
}, { timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);
