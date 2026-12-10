/* ==========================================================================
   CampusHub - Vercel Serverless Function Entry Point (api/index.js)
   --------------------------------------------------------------------------
   Exports the Express application from backend/server.js for Vercel.
   ========================================================================== */

const app = require("../backend/server");

module.exports = app;
