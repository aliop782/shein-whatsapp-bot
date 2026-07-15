const express = require('express');
const morgan = require('morgan');
const mongoose = require('mongoose');
const config = require('./config');
const routes = require('./routes');

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '2mb' }));
app.use(morgan('tiny'));
app.use('/', routes);

async function start() {
  if (config.mongoUri) {
    await mongoose.connect(config.mongoUri);
    console.log('✅ MongoDB connected');
  } else {
    console.warn('⚠️  MONGODB_URI not set — database features disabled');
  }
  app.listen(config.port, () => {
    console.log(`🤖 SHEIN WhatsApp bot listening on :${config.port}`);
    console.log(`📩 Webhook URL: POST /webhook  (set this in Green API console)`);
  });
}

start().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
