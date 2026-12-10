/* ==========================================================================
   CampusHub - Database Status Route (routes/statusRoutes.js)
   --------------------------------------------------------------------------
   GET /api/status
   Checks whether Express is running and tests MySQL connectivity with SELECT 1.
   ========================================================================== */

const express = require("express");
const pool = require("../config/db");

const router = express.Router();

router.get("/", async (req, res) => {
    const databaseName = process.env.DB_NAME || "campushub_db";

    try {
        // Test MySQL connection using a lightweight query
        await pool.query("SELECT 1");

        res.status(200).json({
            backendConnected: true,
            mysqlConnected: true,
            databaseName,
            message: "Backend server and MySQL database are connected."
        });
    } catch (error) {
        // Return a safe error response without exposing credentials
        res.status(503).json({
            backendConnected: true,
            mysqlConnected: false,
            databaseName,
            message: "Backend server is running, but MySQL connection failed.",
            errorCode: error.code || "DB_CONNECTION_ERROR"
        });
    }
});

module.exports = router;
