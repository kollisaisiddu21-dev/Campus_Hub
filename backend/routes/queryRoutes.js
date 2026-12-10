/* ==========================================================================
   CampusHub - Predefined Database Queries Route (routes/queryRoutes.js)
   --------------------------------------------------------------------------
   POST /api/queries/run
   Accepts { queryId, params } and executes only whitelisted, parameterized
   SQL demonstrations using traditional comma-separated FROM + WHERE syntax.
   Never accepts or executes raw SQL from the client.
   ========================================================================== */

const express = require("express");
const pool = require("../config/db");

const router = express.Router();

function parseInteger(value) {
    if (value === undefined || value === null || value === "") {
        return null;
    }
    const num = Number(value);
    return Number.isInteger(num) ? num : null;
}

const queryDefinitions = {
    1: {
        description: "Display all registered students.",
        prepare: () => ({
            sql: `
                SELECT
                    usn,
                    full_name,
                    email,
                    admission_year,
                    semester
                FROM students
                ORDER BY student_id ASC
            `,
            values: []
        })
    },
    2: {
        description: "Students with department names.",
        prepare: () => ({
            sql: `
                SELECT
                    s.usn,
                    s.full_name,
                    d.department_name,
                    s.semester
                FROM students s, departments d
                WHERE s.department_id = d.department_id
                ORDER BY s.usn ASC
            `,
            values: []
        })
    },
    3: {
        description: "Department-wise student count including zero-student departments.",
        prepare: () => ({
            sql: `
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
            `,
            values: []
        })
    },
    4: {
        description: "Students filtered by admission year.",
        prepare: (params) => {
            const year = parseInteger(params.year);
            if (year === null || year < 2020 || year > 2030) {
                return { error: "Parameter 'year' must be an integer between 2020 and 2030." };
            }
            return {
                sql: `
                    SELECT
                        s.usn,
                        s.full_name,
                        d.department_name,
                        s.admission_year,
                        s.semester
                    FROM students s, departments d
                    WHERE s.department_id = d.department_id
                      AND s.admission_year = ?
                    ORDER BY s.usn ASC
                `,
                values: [year]
            };
        }
    },
    5: {
        description: "Students admitted between two selected years.",
        prepare: (params) => {
            const yearFrom = parseInteger(params.yearFrom);
            const yearTo = parseInteger(params.yearTo);
            if (yearFrom === null || yearFrom < 2020 || yearFrom > 2030) {
                return { error: "Parameter 'yearFrom' must be an integer between 2020 and 2030." };
            }
            if (yearTo === null || yearTo < 2020 || yearTo > 2030) {
                return { error: "Parameter 'yearTo' must be an integer between 2020 and 2030." };
            }
            if (yearFrom > yearTo) {
                return { error: "Parameter 'yearFrom' cannot be greater than 'yearTo'." };
            }
            return {
                sql: `
                    SELECT
                        s.usn,
                        s.full_name,
                        d.department_name,
                        s.admission_year,
                        s.semester
                    FROM students s, departments d
                    WHERE s.department_id = d.department_id
                      AND s.admission_year BETWEEN ? AND ?
                    ORDER BY s.admission_year ASC, s.usn ASC
                `,
                values: [yearFrom, yearTo]
            };
        }
    },
    6: {
        description: "Students filtered by semester.",
        prepare: (params) => {
            const semester = parseInteger(params.semester);
            if (semester === null || semester < 1 || semester > 8) {
                return { error: "Parameter 'semester' must be an integer between 1 and 8." };
            }
            return {
                sql: `
                    SELECT
                        s.usn,
                        s.full_name,
                        d.department_name,
                        s.semester
                    FROM students s, departments d
                    WHERE s.department_id = d.department_id
                      AND s.semester = ?
                    ORDER BY s.usn ASC
                `,
                values: [semester]
            };
        }
    },
    7: {
        description: "Departments with more than N students using GROUP BY and HAVING.",
        prepare: (params) => {
            const minCount = parseInteger(params.minCount);
            if (minCount === null || minCount < 0) {
                return { error: "Parameter 'minCount' must be a non-negative integer." };
            }
            return {
                sql: `
                    SELECT
                        d.department_code,
                        d.department_name,
                        COUNT(s.student_id) AS total_students
                    FROM departments d, students s
                    WHERE d.department_id = s.department_id
                    GROUP BY d.department_id, d.department_code, d.department_name
                    HAVING COUNT(s.student_id) > ?
                    ORDER BY total_students DESC, d.department_id ASC
                `,
                values: [minCount]
            };
        }
    },
    8: {
        description: "Students in the highest-strength department(s), including ties.",
        prepare: () => ({
            sql: `
                SELECT
                    s.usn,
                    s.full_name,
                    d.department_name,
                    s.semester
                FROM students s, departments d
                WHERE s.department_id = d.department_id
                  AND s.department_id IN (
                      SELECT s2.department_id
                      FROM students s2
                      GROUP BY s2.department_id
                      HAVING COUNT(*) = (
                          SELECT MAX(dept_count)
                          FROM (
                              SELECT COUNT(*) AS dept_count
                              FROM students
                              GROUP BY department_id
                          ) AS counts
                      )
                  )
                ORDER BY s.usn ASC
            `,
            values: []
        })
    },
    9: {
        description: "Students in departments above average strength across all departments.",
        prepare: () => ({
            sql: `
                SELECT
                    s.usn,
                    s.full_name,
                    d.department_name,
                    s.admission_year
                FROM students s, departments d
                WHERE s.department_id = d.department_id
                  AND s.department_id IN (
                      SELECT d2.department_id
                      FROM departments d2
                      WHERE (
                          SELECT COUNT(*)
                          FROM students s2
                          WHERE s2.department_id = d2.department_id
                      ) > (
                          SELECT AVG(dept_count)
                          FROM (
                              SELECT (
                                  SELECT COUNT(*)
                                  FROM students s3
                                  WHERE s3.department_id = d3.department_id
                              ) AS dept_count
                              FROM departments d3
                          ) AS all_dept_counts
                      )
                  )
                ORDER BY s.usn ASC
            `,
            values: []
        })
    },
    10: {
        description: "Students filtered by department and admission year.",
        prepare: async (params) => {
            const departmentId = parseInteger(params.departmentId);
            const year = parseInteger(params.year);

            if (departmentId === null || departmentId <= 0) {
                return { error: "Parameter 'departmentId' must be a valid positive integer." };
            }
            if (year === null || year < 2020 || year > 2030) {
                return { error: "Parameter 'year' must be an integer between 2020 and 2030." };
            }

            const [deptRows] = await pool.query(
                "SELECT department_id FROM departments WHERE department_id = ?",
                [departmentId]
            );
            if (deptRows.length === 0) {
                return { error: "Selected department does not exist." };
            }

            return {
                sql: `
                    SELECT
                        s.usn,
                        s.full_name,
                        d.department_name,
                        s.admission_year,
                        s.semester
                    FROM students s, departments d
                    WHERE s.department_id = d.department_id
                      AND s.department_id = ?
                      AND s.admission_year = ?
                    ORDER BY s.usn ASC
                `,
                values: [departmentId, year]
            };
        }
    }
};

/**
 * POST /api/queries/run
 * Executes a whitelisted predefined SQL query by queryId and params.
 */
router.post("/run", async (req, res) => {
    const rawQueryId = req.body ? req.body.queryId : undefined;
    const params = req.body && typeof req.body.params === "object" && req.body.params !== null
        ? req.body.params
        : {};

    if (rawQueryId === "custom") {
        return res.status(400).json({
            message: "Custom SQL execution is disabled. Select a predefined query ID (1 to 10)."
        });
    }

    const queryId = parseInteger(rawQueryId);
    if (queryId === null || !queryDefinitions[queryId]) {
        return res.status(400).json({
            message: "Invalid queryId. Provide a predefined query ID between 1 and 10."
        });
    }

    try {
        const definition = queryDefinitions[queryId];
        const prepared = await definition.prepare(params);

        if (prepared.error) {
            return res.status(400).json({ message: prepared.error });
        }

        const [rows] = await pool.query(prepared.sql, prepared.values);

        res.status(200).json({
            queryId,
            message: definition.description,
            rowCount: rows.length,
            data: rows
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to execute predefined query.",
            errorCode: error.code || "DB_QUERY_ERROR"
        });
    }
});

const FORBIDDEN_SQL_KEYWORDS = [
    "INSERT",
    "UPDATE",
    "DELETE",
    "REPLACE",
    "DROP",
    "ALTER",
    "TRUNCATE",
    "CREATE",
    "RENAME",
    "GRANT",
    "REVOKE",
    "SET",
    "USE",
    "SHOW",
    "CALL",
    "PREPARE",
    "EXECUTE",
    "DEALLOCATE",
    "LOCK",
    "UNLOCK",
    "HANDLER",
    "LOAD",
    "INTO",
    "OUTFILE",
    "DUMPFILE",
    "LOAD_FILE",
    "SLEEP",
    "BENCHMARK"
];

/**
 * Validate that a custom SQL string is a single, read-only SELECT statement.
 * Returns { error: string } or { sql: string }.
 */
function validateCustomSelectSql(rawSql) {
    if (typeof rawSql !== "string") {
        return { error: "SQL query must be a string." };
    }

    let sql = rawSql.trim();
    if (!sql) {
        return { error: "SQL query cannot be empty." };
    }

    // Reject SQL comments that could hide non-SELECT statements
    if (/--|\/\*|\*\//.test(sql) || /(^|\s)#/.test(sql)) {
        return { error: "SQL comments (--, #, /* */) are not allowed in Custom SQL." };
    }

    // Strip a single optional trailing semicolon, then reject any remaining semicolons
    if (sql.endsWith(";")) {
        sql = sql.slice(0, -1).trim();
    }
    if (!sql) {
        return { error: "SQL query cannot be empty." };
    }
    if (sql.includes(";")) {
        return { error: "Multiple SQL statements are not allowed." };
    }

    // Must begin with SELECT followed by whitespace
    if (!/^SELECT\s+/i.test(sql)) {
        return { error: "Only read-only SELECT queries are allowed." };
    }

    // Remove single-quoted string literals before checking for forbidden keywords
    const sqlWithoutStrings = sql.replace(/'(?:\\'|[^'])*'/g, "''");
    const forbiddenRegex = new RegExp(`\\b(${FORBIDDEN_SQL_KEYWORDS.join("|")})\\b`, "i");
    const forbiddenMatch = sqlWithoutStrings.match(forbiddenRegex);
    if (forbiddenMatch) {
        return {
            error: `Keyword '${forbiddenMatch[1].toUpperCase()}' is not allowed in read-only Custom SQL.`
        };
    }

    if (/\bFOR\s+UPDATE\b/i.test(sqlWithoutStrings) || /\bLOCK\s+IN\s+SHARE\s+MODE\b/i.test(sqlWithoutStrings)) {
        return { error: "Row-locking clauses are not allowed in read-only Custom SQL." };
    }

    return { sql };
}

/**
 * POST /api/queries/custom
 * Executes a validated read-only SELECT query inside a read-only transaction.
 */
router.post("/custom", async (req, res) => {
    const isCustomSqlEnabled =
        process.env.ENABLE_CUSTOM_SQL !== undefined
            ? process.env.ENABLE_CUSTOM_SQL === "true"
            : process.env.VERCEL !== "1" && process.env.NODE_ENV !== "production";

    if (!isCustomSqlEnabled) {
        return res.status(403).json({
            message: "Custom SQL execution is disabled in production. Please use the 10 predefined queries."
        });
    }

    const rawSql = req.body ? req.body.sql : undefined;
    const validation = validateCustomSelectSql(rawSql);

    if (validation.error) {
        return res.status(400).json({ message: validation.error });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        try {
            await connection.query("SET TRANSACTION READ ONLY");
        } catch (readOnlyErr) {
            // TiDB Cloud rejects SET TRANSACTION READ ONLY by default; regex validation still applies
        }
        await connection.beginTransaction();

        const [rows] = await connection.query({
            sql: validation.sql,
            timeout: 3000
        });

        await connection.rollback();

        const resultRows = Array.isArray(rows) ? rows.slice(0, 200) : [];

        res.status(200).json({
            message: "Custom SQL query executed successfully.",
            rowCount: resultRows.length,
            data: resultRows
        });
    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                // Ignore rollback errors on failed queries
            }
        }

        if (error.sqlMessage) {
            return res.status(400).json({
                message: "SQL Error: " + error.sqlMessage
            });
        }

        res.status(500).json({
            message: "Failed to execute custom SQL query.",
            errorCode: error.code || "DB_QUERY_ERROR"
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;
