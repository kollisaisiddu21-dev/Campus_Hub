/* ==========================================================================
   CampusHub - MySQL Database Configuration (config/db.js)
   --------------------------------------------------------------------------
   Creates a reusable mysql2/promise connection pool using environment
   variables. Supports local WampServer MySQL (DB_SSL=false) and cloud MySQL
   hosts such as TiDB Cloud (DB_SSL=true).
   ========================================================================== */

const mysql = require("mysql2/promise");

const useSsl = process.env.DB_SSL === "true";

const poolConfig = {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "campushub_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

if (useSsl) {
    poolConfig.ssl = {
        rejectUnauthorized: true
    };
}

// Create a connection pool so queries can reuse existing MySQL connections
const pool = mysql.createPool(poolConfig);

module.exports = pool;
