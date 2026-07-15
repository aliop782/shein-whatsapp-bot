const express = require('express');
const { handleWebhook, sendTrackingUpdate } = require('../handlers/messageHandler');
const Order = require('../models/Order');

const router = express.Router();

// Green API webhook receiver
router.post('/webhook', async (req, res) => {
  res.sendStatus(200); // ACK fast, process async
  handleWebhook(req.body).catch(err => console.error('webhook err:', err));
});

// Admin: list orders
router.get('/admin/orders', async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(100);
  res.json(orders);
});

// Admin: set tracking number → notify customer
router.post('/admin/orders/:id/tracking', async (req, res) => {
  try {
    const { trackingNumber } = req.body;
    if (!trackingNumber) return res.status(400).json({ error: 'trackingNumber required' });
    const order = await sendTrackingUpdate(req.params.id, trackingNumber);
    res.json({ ok: true, order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health
router.get('/health', (_req, res) => res.json({ ok: true }));

module.exports = router;
