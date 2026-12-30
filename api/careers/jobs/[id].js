'use strict';

const { handleJobDetail } = require('../../../server/careersProxy');

module.exports = async function handler(req, res) {
  let id = req.query && req.query.id;
  if (!id && req.url) {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const match = pathname.match(/\/api\/careers\/jobs\/([^/]+)\/?$/);
    if (match) id = decodeURIComponent(match[1]);
  }
  return handleJobDetail(req, res, id);
};
