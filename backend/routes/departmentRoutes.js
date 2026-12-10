/* ==========================================================================
   CampusHub - Department Routes (routes/departmentRoutes.js)
   --------------------------------------------------------------------------
   GET /api/departments
   Fetches all departments with total_students calculated via an SQL subquery.
   ========================================================================== */

const express = require("express");
const pool = require("../config/db");

const router = express.Router();

/**
 * GET /api/departments
 * Fetch all departments and their dynamically counted student totals.
 */
router.get("/", async (req, res) => {
    try {
        const sql = `
            SELECT
                d.department_id,
                d.department_code,
                d.department_name,
                (
                    SELECT COUNT(*)
                    FROM students s
                    WHERE s.department_id = d.department_id
                ) AS total_students
            FROM departments d
            ORDER BY d.department_id ASC
        `;

        const [rows] = await pool.query(sql);
        res.status(200).json(rows);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch departments.",
            errorCode: error.code || "DB_QUERY_ERROR"
        });
    }
});

module.exports = router;
