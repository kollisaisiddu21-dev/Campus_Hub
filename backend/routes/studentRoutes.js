/* ==========================================================================
   CampusHub - Student CRUD Routes (routes/studentRoutes.js)
   --------------------------------------------------------------------------
   Endpoints mounted at /api/students:
   - GET    /api/students      Fetch all students (with optional search/filters)
   - GET    /api/students/:id  Fetch a single student by student_id
   - POST   /api/students      Register a new student
   - PUT    /api/students/:id  Update an existing student's details
   - DELETE /api/students/:id  Delete a student by student_id
   ========================================================================== */

const express = require("express");
const pool = require("../config/db");

const router = express.Router();

const USN_PATTERN = /^01FE\d{2}(BCS|BEC|BME|BCV|BEE|BIS)\d{3}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\d{10}$/;

/**
 * Validate and normalize student request body fields.
 * Returns { errors: string[], data: object }.
 */
function validateStudentPayload(body) {
    const errors = [];

    const usn = typeof body.usn === "string" ? body.usn.trim().toUpperCase() : "";
    const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : String(body.phone || "").trim();
    const departmentId = Number(body.department_id);
    const admissionYear = Number(body.admission_year);
    const semester = Number(body.semester);

    if (!usn) {
        errors.push("USN is required.");
    } else if (!USN_PATTERN.test(usn)) {
        errors.push("USN must match format 01FE + YY + suffix (BCS/BEC/BME/BCV/BEE/BIS) + 3 digits.");
    }

    if (!fullName || fullName.length < 2) {
        errors.push("Full name is required and must be at least 2 characters.");
    }

    if (!email || !EMAIL_PATTERN.test(email)) {
        errors.push("A valid email address is required.");
    }

    if (!PHONE_PATTERN.test(phone)) {
        errors.push("Phone number must be exactly 10 digits.");
    }

    if (!Number.isInteger(departmentId) || departmentId <= 0) {
        errors.push("A valid department_id is required.");
    }

    if (!Number.isInteger(admissionYear) || admissionYear < 2020 || admissionYear > 2030) {
        errors.push("Admission year must be a 4-digit year between 2020 and 2030.");
    }

    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
        errors.push("Semester must be between 1 and 8.");
    }

    return {
        errors,
        data: {
            usn,
            full_name: fullName,
            email,
            phone,
            department_id: departmentId,
            admission_year: admissionYear,
            semester
        }
    };
}

/**
 * Verify that department_id exists in the departments table.
 */
async function departmentExists(departmentId) {
    const [rows] = await pool.query(
        "SELECT department_id FROM departments WHERE department_id = ?",
        [departmentId]
    );
    return rows.length > 0;
}

/**
 * Parse a strict integer string (rejects decimals, non-numeric text, etc.).
 */
function parseStrictInteger(value) {
    const str = String(value).trim();
    if (!/^-?\d+$/.test(str)) {
        return null;
    }
    const num = Number(str);
    return Number.isInteger(num) ? num : null;
}

/**
 * GET /api/students
 * Fetch all students with department_code and department_name.
 * Supports optional query params: search, department_id, semester, admission_year.
 */
router.get("/", async (req, res) => {
    try {
        const { search, department_id, semester, admission_year } = req.query;

        let sql = `
            SELECT
                s.student_id,
                s.usn,
                s.full_name,
                s.email,
                s.phone,
                s.department_id,
                d.department_code,
                d.department_name,
                s.admission_year,
                s.semester,
                DATE_FORMAT(s.created_at, '%Y-%m-%d') AS created_at
            FROM students s, departments d
            WHERE s.department_id = d.department_id
        `;
        const params = [];

        if (search && search.trim()) {
            const term = `%${search.trim()}%`;
            sql += " AND (s.usn LIKE ? OR s.full_name LIKE ?)";
            params.push(term, term);
        }

        if (department_id !== undefined && department_id !== "") {
            const deptId = parseStrictInteger(department_id);
            if (deptId === null || deptId <= 0) {
                return res.status(400).json({
                    message: "Query parameter 'department_id' must be a positive integer."
                });
            }
            sql += " AND s.department_id = ?";
            params.push(deptId);
        }

        if (semester !== undefined && semester !== "") {
            const sem = parseStrictInteger(semester);
            if (sem === null || sem < 1 || sem > 8) {
                return res.status(400).json({
                    message: "Query parameter 'semester' must be an integer between 1 and 8."
                });
            }
            sql += " AND s.semester = ?";
            params.push(sem);
        }

        if (admission_year !== undefined && admission_year !== "") {
            const year = parseStrictInteger(admission_year);
            if (year === null || year < 2020 || year > 2030) {
                return res.status(400).json({
                    message: "Query parameter 'admission_year' must be an integer between 2020 and 2030."
                });
            }
            sql += " AND s.admission_year = ?";
            params.push(year);
        }

        sql += " ORDER BY s.student_id ASC";

        const [rows] = await pool.query(sql, params);
        res.status(200).json(rows);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch students.",
            errorCode: error.code || "DB_QUERY_ERROR"
        });
    }
});

/**
 * GET /api/students/:id
 * Fetch a single student by student_id.
 */
router.get("/:id", async (req, res) => {
    const studentId = Number(req.params.id);
    if (!Number.isInteger(studentId) || studentId <= 0) {
        return res.status(400).json({ message: "Invalid student ID." });
    }

    try {
        const [rows] = await pool.query(
            `
            SELECT
                s.student_id,
                s.usn,
                s.full_name,
                s.email,
                s.phone,
                s.department_id,
                d.department_code,
                d.department_name,
                s.admission_year,
                s.semester,
                DATE_FORMAT(s.created_at, '%Y-%m-%d') AS created_at
            FROM students s, departments d
            WHERE s.department_id = d.department_id
              AND s.student_id = ?
            `,
            [studentId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Student not found." });
        }

        res.status(200).json(rows[0]);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch student details.",
            errorCode: error.code || "DB_QUERY_ERROR"
        });
    }
});

/**
 * POST /api/students
 * Register a new student.
 */
router.post("/", async (req, res) => {
    const { errors, data } = validateStudentPayload(req.body);
    if (errors.length > 0) {
        return res.status(400).json({ message: errors[0], errors });
    }

    try {
        // Verify foreign key department_id exists
        const deptValid = await departmentExists(data.department_id);
        if (!deptValid) {
            return res.status(400).json({ message: "Selected department does not exist." });
        }

        // Check for duplicate USN or email
        const [duplicates] = await pool.query(
            "SELECT student_id, usn, email FROM students WHERE usn = ? OR email = ?",
            [data.usn, data.email]
        );

        if (duplicates.length > 0) {
            const match = duplicates[0];
            if (match.usn.toUpperCase() === data.usn) {
                return res.status(409).json({ message: "A student with this USN already exists." });
            }
            return res.status(409).json({ message: "A student with this email already exists." });
        }

        const [result] = await pool.query(
            `
            INSERT INTO students
                (usn, full_name, email, phone, department_id, admission_year, semester)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
            [
                data.usn,
                data.full_name,
                data.email,
                data.phone,
                data.department_id,
                data.admission_year,
                data.semester
            ]
        );

        const [createdRows] = await pool.query(
            `
            SELECT
                s.student_id,
                s.usn,
                s.full_name,
                s.email,
                s.phone,
                s.department_id,
                d.department_code,
                d.department_name,
                s.admission_year,
                s.semester,
                DATE_FORMAT(s.created_at, '%Y-%m-%d') AS created_at
            FROM students s, departments d
            WHERE s.department_id = d.department_id
              AND s.student_id = ?
            `,
            [result.insertId]
        );

        res.status(201).json({
            message: "Student registered successfully.",
            student: createdRows[0]
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "Duplicate USN or email address." });
        }
        res.status(500).json({
            message: "Failed to register student.",
            errorCode: error.code || "DB_INSERT_ERROR"
        });
    }
});

/**
 * PUT /api/students/:id
 * Update an existing student's details.
 */
router.put("/:id", async (req, res) => {
    const studentId = Number(req.params.id);
    if (!Number.isInteger(studentId) || studentId <= 0) {
        return res.status(400).json({ message: "Invalid student ID." });
    }

    const { errors, data } = validateStudentPayload(req.body);
    if (errors.length > 0) {
        return res.status(400).json({ message: errors[0], errors });
    }

    try {
        // Check if student exists
        const [existing] = await pool.query(
            "SELECT student_id FROM students WHERE student_id = ?",
            [studentId]
        );
        if (existing.length === 0) {
            return res.status(404).json({ message: "Student not found." });
        }

        // Verify foreign key department_id exists
        const deptValid = await departmentExists(data.department_id);
        if (!deptValid) {
            return res.status(400).json({ message: "Selected department does not exist." });
        }

        // Check for duplicate USN or email on other student records
        const [duplicates] = await pool.query(
            "SELECT student_id, usn, email FROM students WHERE (usn = ? OR email = ?) AND student_id != ?",
            [data.usn, data.email, studentId]
        );

        if (duplicates.length > 0) {
            const match = duplicates[0];
            if (match.usn.toUpperCase() === data.usn) {
                return res.status(409).json({ message: "Another student with this USN already exists." });
            }
            return res.status(409).json({ message: "Another student with this email already exists." });
        }

        await pool.query(
            `
            UPDATE students
            SET usn = ?,
                full_name = ?,
                email = ?,
                phone = ?,
                department_id = ?,
                admission_year = ?,
                semester = ?
            WHERE student_id = ?
            `,
            [
                data.usn,
                data.full_name,
                data.email,
                data.phone,
                data.department_id,
                data.admission_year,
                data.semester,
                studentId
            ]
        );

        const [updatedRows] = await pool.query(
            `
            SELECT
                s.student_id,
                s.usn,
                s.full_name,
                s.email,
                s.phone,
                s.department_id,
                d.department_code,
                d.department_name,
                s.admission_year,
                s.semester,
                DATE_FORMAT(s.created_at, '%Y-%m-%d') AS created_at
            FROM students s, departments d
            WHERE s.department_id = d.department_id
              AND s.student_id = ?
            `,
            [studentId]
        );

        res.status(200).json({
            message: "Student updated successfully.",
            student: updatedRows[0]
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "Duplicate USN or email address." });
        }
        res.status(500).json({
            message: "Failed to update student.",
            errorCode: error.code || "DB_UPDATE_ERROR"
        });
    }
});

/**
 * DELETE /api/students/:id
 * Delete a student by student_id.
 */
router.delete("/:id", async (req, res) => {
    const studentId = Number(req.params.id);
    if (!Number.isInteger(studentId) || studentId <= 0) {
        return res.status(400).json({ message: "Invalid student ID." });
    }

    try {
        const [result] = await pool.query(
            "DELETE FROM students WHERE student_id = ?",
            [studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Student not found." });
        }

        res.status(200).json({
            message: "Student deleted successfully.",
            student_id: studentId
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to delete student.",
            errorCode: error.code || "DB_DELETE_ERROR"
        });
    }
});

module.exports = router;
