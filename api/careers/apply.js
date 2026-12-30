'use strict';

const { handleApply } = require('../../server/careersProxy');

async function handler(req, res) {
  return handleApply(req, res);
}

handler.config = {
  api: {
    bodyParser: false,
  },
};

module.exports = handler;
module.exports.config = handler.config;
