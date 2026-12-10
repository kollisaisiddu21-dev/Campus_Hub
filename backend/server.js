/* ==========================================================================
   CampusHub - Express Server Entry Point (server.js)
   --------------------------------------------------------------------------
   Initializes Express, loads environment variables, configures CORS and JSON
   parsing, registers API routes, and starts the server on port 3000.
   ========================================================================== */

// Load environment variables from backend/.env into process.env
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const statusRoutes = require("./routes/statusRoutes");
const studentRoutes = require("./routes/studentRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const queryRoutes = require("./routes/queryRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Middleware
app.use(cors()); // Allow requests from local frontend origins
app.use(express.json()); // Parse incoming JSON request bodies

// API Routes
app.use("/api/status", statusRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/queries", queryRoutes);

// JSON 404 handler for unknown API routes
app.use((req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
});

// Global Express error-handling middleware
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ message: "Invalid JSON payload." });
    }
    res.status(500).json({ message: "Internal server error." });
});

// Start Express server only when executed directly (not when imported by Vercel)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`CampusHub backend server running on http://localhost:${PORT}`);
    });
}

module.exports = app;
