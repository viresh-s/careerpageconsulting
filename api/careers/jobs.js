'use strict';

const { handleJobsList } = require('../../server/careersProxy');

module.exports = async function handler(req, res) {
  return handleJobsList(req, res);
};
