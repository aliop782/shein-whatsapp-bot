const axios = require('axios');
const config = require('../config');

const { idInstance, token, baseUrl } = config.greenApi;

function url(method) {
  return `${baseUrl}/waInstance${idInstance}/${method}/${token}`;
}

// chatId format: "9665XXXXXXXX@c.us"
function toChatId(phone) {
  const clean = String(phone).replace(/\D/g, '');
  return `${clean}@c.us`;
}

async function sendMessage(phone, message) {
  const { data } = await axios.post(url('sendMessage'), {
    chatId: toChatId(phone),
    message,
  });
  return data;
}

async function sendFileByUrl(phone, fileUrl, fileName = 'image.jpg', caption = '') {
  const { data } = await axios.post(url('sendFileByUrl'), {
    chatId: toChatId(phone),
    urlFile: fileUrl,
    fileName,
    caption,
  });
  return data;
}

module.exports = { sendMessage, sendFileByUrl, toChatId };
