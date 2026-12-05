"use strict";

const { handleApi, HttpError, sendJson } = require("./server");

function createVercelHandler(route, options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || fetch;

  return async function vercelHandler(request, response) {
    const url = new URL(request.url || route, `https://${request.headers.host || "localhost"}`);
    url.pathname = route;
    try {
      await handleApi(request, response, url, env, fetchImpl);
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status >= 500) console.error("Request failed:", error.message);
      if (!response.headersSent) sendJson(response, status, { error: error.message || "Unexpected server error." });
      else response.end();
    }
  };
}

module.exports = { createVercelHandler };