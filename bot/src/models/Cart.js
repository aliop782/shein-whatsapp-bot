const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
  productId: String,
  url: String,
  name: String,
  image: String,
  price: Number,
  currency: String,
  color: String,
  size: String,
  quantity: { type: Number, default: 1 },
}, { _id: false });

const AddressSchema = new mongoose.Schema({
  fullName: String,
  address: String,
  altPhone: String,
}, { _id: false });

const CartSchema = new mongoose.Schema({
  phone: { type: String, unique: true, index: true },
  items: [ItemSchema],
  state: { type: String, default: 'idle' }, // idle | awaiting_size | awaiting_color | checkout_name | checkout_address | checkout_altphone
  pendingItem: { type: Object, default: null },
  address: AddressSchema,
  updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Cart', CartSchema);
