/* ==========================================================================
   CampusHub - Backend REST API Client (api.js)
   --------------------------------------------------------------------------
   Communicates with the Node.js + Express backend at http://localhost:3000/api
   using the browser Fetch API. All methods are asynchronous.
   ========================================================================== */

const CampusHubAPI = (function () {
    const isLocalHost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.protocol === "file:";
    const API_BASE_URL =
        isLocalHost && window.location.port !== "3000"
            ? "http://localhost:3000/api"
            : "/api";

    /**
     * Shared Fetch helper with JSON parsing and consistent error handling.
     */
    async function request(endpoint, options = {}) {
        const config = {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        };

        let response;
        try {
            response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        } catch (networkError) {
            throw new Error(
                `Unable to connect to the CampusHub backend server (${API_BASE_URL}).`
            );
        }

        let payload = null;
        try {
            payload = await response.json();
        } catch (parseError) {
            payload = null;
        }

        if (!response.ok) {
            const errorMessage =
                payload && payload.message
                    ? payload.message
                    : `Request failed with HTTP status ${response.status}.`;
            throw new Error(errorMessage);
        }

        return payload;
    }

    /**
     * GET /api/status
     * Checks Express server and MySQL database connectivity.
     */
    async function getDatabaseStatus() {
        try {
            const response = await fetch(`${API_BASE_URL}/status`);
            let data = null;
            try {
                data = await response.json();
            } catch (parseError) {
                data = null;
            }
            if (!data || typeof data !== "object") {
                return {
                    backendConnected: false,
                    mysqlConnected: false,
                    databaseName: "campushub_db",
                    message: `Backend returned an invalid response (HTTP ${response.status}).`
                };
            }
            return data;
        } catch (networkError) {
            return {
                backendConnected: false,
                mysqlConnected: false,
                databaseName: "campushub_db",
                message: `Unable to reach the CampusHub backend server (${API_BASE_URL}).`
            };
        }
    }

    /**
     * GET /api/departments
     * Returns all departments with total_students calculated by the backend.
     */
    async function getDepartments() {
        return request("/departments", { method: "GET" });
    }

    /**
     * GET /api/students
     * Supports optional filters: { search, department_id, semester, admission_year }.
     */
    async function getStudents(filters = {}) {
        const params = new URLSearchParams();

        if (filters.search && String(filters.search).trim()) {
            params.append("search", String(filters.search).trim());
        }
        if (filters.department_id) {
            params.append("department_id", String(filters.department_id));
        }
        if (filters.semester) {
            params.append("semester", String(filters.semester));
        }
        if (filters.admission_year) {
            params.append("admission_year", String(filters.admission_year));
        }

        const queryString = params.toString();
        const endpoint = queryString ? `/students?${queryString}` : "/students";
        return request(endpoint, { method: "GET" });
    }

    /**
     * GET /api/students/:id
     * Fetches a single student record by student_id.
     */
    async function getStudentById(id) {
        return request(`/students/${encodeURIComponent(id)}`, { method: "GET" });
    }

    /**
     * POST /api/students
     * Registers a new student in MySQL.
     */
    async function addStudent(studentData) {
        return request("/students", {
            method: "POST",
            body: JSON.stringify(studentData)
        });
    }

    /**
     * PUT /api/students/:id
     * Updates an existing student record in MySQL.
     */
    async function updateStudent(id, studentData) {
        return request(`/students/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(studentData)
        });
    }

    /**
     * DELETE /api/students/:id
     * Deletes a student record from MySQL.
     */
    async function deleteStudent(id) {
        return request(`/students/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
    }

    /**
     * POST /api/queries/run
     * Executes a whitelisted predefined SQL query on the backend.
     */
    async function runQuery(queryId, params = {}) {
        return request("/queries/run", {
            method: "POST",
            body: JSON.stringify({ queryId, params })
        });
    }

    /**
     * POST /api/queries/custom
     * Executes a read-only custom SELECT SQL query on the backend.
     */
    async function runCustomQuery(sql) {
        return request("/queries/custom", {
            method: "POST",
            body: JSON.stringify({ sql })
        });
    }

    /**
     * Derives sorted unique admission years from live student records.
     */
    async function getAdmissionYears() {
        const students = await getStudents();
        const years = [...new Set(students.map((s) => Number(s.admission_year)))];
        return years.sort((a, b) => a - b);
    }

    return {
        getDatabaseStatus,
        getDepartments,
        getStudents,
        getStudentById,
        addStudent,
        updateStudent,
        deleteStudent,
        runQuery,
        runCustomQuery,
        getAdmissionYears
    };
})();
