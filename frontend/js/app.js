/* ==========================================================================
   CampusHub - Student Registration Management System Logic (app.js)
   --------------------------------------------------------------------------
   Connects the frontend UI to the Express + MySQL backend via CampusHubAPI
   using async/await and Fetch API calls.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
    // ----------------------------------------------------------------------
    // DOM Element References
    // ----------------------------------------------------------------------
    const sidebar = document.getElementById("sidebar");
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");
    const menuToggleBtn = document.getElementById("menu-toggle-btn");
    const sidebarCloseBtn = document.getElementById("sidebar-close-btn");
    const navLinks = document.querySelectorAll(".nav-link");
    const pageSections = document.querySelectorAll(".page-section");
    const topbarPageName = document.getElementById("topbar-page-name");

    // Alert Banner
    const alertBanner = document.getElementById("alert-banner");
    const alertMessage = document.getElementById("alert-message");
    const alertCloseBtn = document.getElementById("alert-close-btn");

    // Dashboard Elements
    const statTotalStudents = document.getElementById("stat-total-students");
    const statTotalDepartments = document.getElementById("stat-total-departments");
    const recentStudentsTbody = document.getElementById("recent-students-tbody");
    const dashboardAddBtn = document.getElementById("dashboard-add-btn");
    const viewAllStudentsBtn = document.getElementById("view-all-students-btn");

    // Students Page Elements
    const studentsAddBtn = document.getElementById("students-add-btn");
    const studentSearchInput = document.getElementById("student-search-input");
    const filterDepartmentSelect = document.getElementById("filter-department");
    const filterSemesterSelect = document.getElementById("filter-semester");
    const filterYearSelect = document.getElementById("filter-year");
    const clearStudentFiltersBtn = document.getElementById("clear-student-filters-btn");
    const studentRecordCount = document.getElementById("student-record-count");
    const studentsTbody = document.getElementById("students-tbody");

    // Departments Page Elements
    const departmentRecordCount = document.getElementById("department-record-count");
    const departmentsTbody = document.getElementById("departments-tbody");

    // Add / Edit Student Form Elements
    const formHeading = document.getElementById("form-heading");
    const formSubtitle = document.getElementById("form-subtitle");
    const studentForm = document.getElementById("student-form");
    const editStudentIdInput = document.getElementById("edit-student-id");
    const usnInput = document.getElementById("student-usn");
    const nameInput = document.getElementById("student-name");
    const emailInput = document.getElementById("student-email");
    const phoneInput = document.getElementById("student-phone");
    const departmentInput = document.getElementById("student-department");
    const admissionYearInput = document.getElementById("student-admission-year");
    const semesterInput = document.getElementById("student-semester");
    const saveStudentBtn = document.getElementById("save-student-btn");
    const cancelStudentBtn = document.getElementById("cancel-student-btn");

    // Database Queries Elements
    const querySelect = document.getElementById("query-select");
    const queryActiveDesc = document.getElementById("query-active-desc");
    const queryActiveTag = document.getElementById("query-active-tag");
    const queryParamsBar = document.getElementById("query-params-bar");
    const queryModeIndicator = document.getElementById("query-mode-indicator");
    const querySqlEditor = document.getElementById("query-sql-editor");
    const runQueryBtn = document.getElementById("run-query-btn");
    const resetQueryBtn = document.getElementById("reset-query-btn");
    const queryOutputSubtitle = document.getElementById("query-output-subtitle");
    const queryExecStatus = document.getElementById("query-exec-status");
    const queryResultCount = document.getElementById("query-result-count");
    const queryOutputMessage = document.getElementById("query-output-message");
    const queryOutputTableWrap = document.getElementById("query-output-table-wrap");
    const queryResultsThead = document.getElementById("query-results-thead");
    const queryResultsTbody = document.getElementById("query-results-tbody");

    // Database Status Elements
    const dbBackendStatus = document.getElementById("db-backend-status");
    const dbMysqlStatus = document.getElementById("db-mysql-status");
    const dbNameValue = document.getElementById("db-name-value");

    // View Modal Elements
    const viewModal = document.getElementById("view-modal");
    const viewModalBody = document.getElementById("view-modal-body");
    const viewModalClose = document.getElementById("view-modal-close");
    const viewModalOk = document.getElementById("view-modal-ok");

    // Delete Modal Elements
    const deleteModal = document.getElementById("delete-modal");
    const deleteModalText = document.getElementById("delete-modal-text");
    const deleteModalClose = document.getElementById("delete-modal-close");
    const deleteCancelBtn = document.getElementById("delete-cancel-btn");
    const deleteConfirmBtn = document.getElementById("delete-confirm-btn");

    let pendingDeleteId = null;
    let activeQueryKey = "1";
    let hasExecutedActiveQuery = false;
    let isSubmittingForm = false;
    let cachedDepartments = [];
    let cachedYears = [];

    // ----------------------------------------------------------------------
    // Helper Functions
    // ----------------------------------------------------------------------
    function escapeHtml(text) {
        const div = document.createElement("div");
        div.textContent = String(text);
        return div.innerHTML;
    }

    function showAlert(message, type) {
        alertMessage.textContent = message;
        alertBanner.classList.remove("hidden", "alert-success", "alert-error");
        if (type === "success") {
            alertBanner.classList.add("alert-success");
        } else if (type === "error") {
            alertBanner.classList.add("alert-error");
        }
    }

    function hideAlert() {
        alertBanner.classList.add("hidden");
    }

    async function populateDepartmentDropdowns() {
        cachedDepartments = await CampusHubAPI.getDepartments();
        const selects = [departmentInput, filterDepartmentSelect];

        selects.forEach((selectEl, index) => {
            const defaultLabel = index === 0 ? "Select Department" : "All Departments";
            const currentValue = selectEl.value;
            selectEl.innerHTML = '<option value="">' + defaultLabel + "</option>";
            cachedDepartments.forEach((dept) => {
                const option = document.createElement("option");
                option.value = String(dept.department_id);
                option.textContent = dept.department_name;
                selectEl.appendChild(option);
            });
            selectEl.value = currentValue;
        });
    }

    async function populateAdmissionYearFilter() {
        cachedYears = await CampusHubAPI.getAdmissionYears();
        const currentValue = filterYearSelect.value;
        filterYearSelect.innerHTML = '<option value="">All Years</option>';
        cachedYears.forEach((year) => {
            const option = document.createElement("option");
            option.value = String(year);
            option.textContent = String(year);
            filterYearSelect.appendChild(option);
        });
        filterYearSelect.value = currentValue;
    }

    async function ensureFilterOptionsLoaded() {
        const tasks = [];
        if (cachedDepartments.length === 0) {
            tasks.push(populateDepartmentDropdowns().catch(() => {}));
        }
        if (cachedYears.length === 0) {
            tasks.push(populateAdmissionYearFilter().catch(() => {}));
        }
        if (tasks.length > 0) {
            await Promise.all(tasks);
        }
    }

    async function refreshAllViews() {
        try {
            await Promise.all([
                populateDepartmentDropdowns(),
                populateAdmissionYearFilter()
            ]);
            await Promise.all([
                renderDashboard(),
                renderStudentsTable(),
                renderDepartmentsTable()
            ]);
            if (hasExecutedActiveQuery && activeQueryKey !== "custom") {
                await executeSelectedQuery();
            }
        } catch (error) {
            showAlert(error.message || "Failed to refresh data from backend.", "error");
        }
    }

    // ----------------------------------------------------------------------
    // Mobile Sidebar Toggle
    // ----------------------------------------------------------------------
    function openSidebar() {
        sidebar.classList.add("open");
        sidebarBackdrop.classList.add("open");
        menuToggleBtn.setAttribute("aria-expanded", "true");
    }

    function closeSidebar() {
        sidebar.classList.remove("open");
        sidebarBackdrop.classList.remove("open");
        menuToggleBtn.setAttribute("aria-expanded", "false");
    }

    menuToggleBtn.addEventListener("click", openSidebar);
    sidebarCloseBtn.addEventListener("click", closeSidebar);
    sidebarBackdrop.addEventListener("click", closeSidebar);

    // ----------------------------------------------------------------------
    // Page Navigation (Single-Page View Switching)
    // ----------------------------------------------------------------------
    const pageLabels = {
        dashboard: "Dashboard",
        students: "Students Directory",
        "add-student": "Add Student",
        departments: "Departments",
        queries: "Database Queries",
        "database-status": "Database Status"
    };

    async function navigateTo(pageName) {
        navLinks.forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.page === pageName);
        });

        pageSections.forEach((section) => {
            section.classList.toggle("active", section.id === "page-" + pageName);
        });

        if (pageName === "add-student") {
            topbarPageName.textContent = editStudentIdInput.value
                ? "Edit Student"
                : "Add Student";
        } else {
            topbarPageName.textContent = pageLabels[pageName] || "CampusHub";
        }

        closeSidebar();

        if (pageName === "dashboard") {
            await renderDashboard();
        } else if (pageName === "students") {
            await ensureFilterOptionsLoaded();
            await renderStudentsTable();
        } else if (pageName === "add-student") {
            await ensureFilterOptionsLoaded();
        } else if (pageName === "departments") {
            await renderDepartmentsTable();
        } else if (pageName === "queries") {
            await initQueryWorkspace();
        } else if (pageName === "database-status") {
            await renderDatabaseStatus();
        }
    }

    navLinks.forEach((btn) => {
        btn.addEventListener("click", function () {
            const targetPage = this.dataset.page;
            if (targetPage === "add-student") {
                resetStudentForm();
            }
            navigateTo(targetPage);
        });
    });

    dashboardAddBtn.addEventListener("click", function () {
        resetStudentForm();
        navigateTo("add-student");
    });

    studentsAddBtn.addEventListener("click", function () {
        resetStudentForm();
        navigateTo("add-student");
    });

    viewAllStudentsBtn.addEventListener("click", function () {
        navigateTo("students");
    });

    alertCloseBtn.addEventListener("click", hideAlert);

    // ----------------------------------------------------------------------
    // Dashboard Rendering
    // ----------------------------------------------------------------------
    async function renderDashboard() {
        statTotalStudents.textContent = "...";
        statTotalDepartments.textContent = "...";
        recentStudentsTbody.innerHTML =
            '<tr><td colspan="6" class="empty-state">Loading recent registrations...</td></tr>';

        try {
            const [allStudents, departments] = await Promise.all([
                CampusHubAPI.getStudents(),
                CampusHubAPI.getDepartments()
            ]);

            statTotalStudents.textContent = allStudents.length;
            statTotalDepartments.textContent = departments.length;

            const recentStudents = [...allStudents].reverse().slice(0, 5);
            if (recentStudents.length === 0) {
                recentStudentsTbody.innerHTML =
                    '<tr><td colspan="6" class="empty-state">No student registrations found in database.</td></tr>';
                return;
            }

            recentStudentsTbody.innerHTML = recentStudents
                .map((student) => {
                    const deptCode = student.department_code || "N/A";
                    const deptName = student.department_name || "Unknown Department";
                    return `
                    <tr>
                        <td class="cell-usn">${escapeHtml(student.usn)}</td>
                        <td class="cell-name">${escapeHtml(student.full_name)}</td>
                        <td><span class="dept-badge" title="${escapeHtml(deptName)}">${escapeHtml(deptCode)}</span></td>
                        <td>${escapeHtml(student.admission_year)}</td>
                        <td><span class="sem-badge">Sem ${escapeHtml(student.semester)}</span></td>
                        <td class="cell-id">${escapeHtml(student.created_at || "-")}</td>
                    </tr>
                `;
                })
                .join("");
        } catch (error) {
            statTotalStudents.textContent = "-";
            statTotalDepartments.textContent = "-";
            recentStudentsTbody.innerHTML =
                '<tr><td colspan="6" class="empty-state">' +
                escapeHtml(error.message || "Unable to load dashboard data.") +
                "</td></tr>";
        }
    }

    // ----------------------------------------------------------------------
    // Students Page: Backend Search & Multi-Filter Rendering
    // ----------------------------------------------------------------------
    let latestStudentRequestId = 0;
    let searchDebounceTimer = null;

    async function renderStudentsTable() {
        const requestId = ++latestStudentRequestId;
        const filters = {
            search: studentSearchInput.value.trim(),
            department_id: filterDepartmentSelect.value,
            semester: filterSemesterSelect.value,
            admission_year: filterYearSelect.value
        };

        studentRecordCount.textContent = "Loading...";
        studentsTbody.innerHTML =
            '<tr><td colspan="5" class="empty-state">Loading student records...</td></tr>';

        try {
            const filteredStudents = await CampusHubAPI.getStudents(filters);

            // Ignore outdated responses if a newer request has started
            if (requestId !== latestStudentRequestId) {
                return;
            }

            studentRecordCount.textContent =
                "Showing " + filteredStudents.length + " student" + (filteredStudents.length === 1 ? "" : "s");

            if (filteredStudents.length === 0) {
                studentsTbody.innerHTML =
                    '<tr><td colspan="5" class="empty-state">No matching student registrations found. Try clearing filters.</td></tr>';
                return;
            }

            studentsTbody.innerHTML = filteredStudents
                .map((student) => {
                    const deptCode = student.department_code || "N/A";
                    const deptName = student.department_name || "Unknown Department";
                    return `
                    <tr>
                        <td class="cell-usn">${escapeHtml(student.usn)}</td>
                        <td class="cell-name">${escapeHtml(student.full_name)}</td>
                        <td><span class="dept-badge" title="${escapeHtml(deptName)}">${escapeHtml(deptCode)}</span></td>
                        <td><span class="sem-badge">Sem ${escapeHtml(student.semester)}</span></td>
                        <td>
                            <div class="action-group">
                                <button
                                    type="button"
                                    class="action-btn action-btn-view"
                                    data-action="view"
                                    data-id="${student.student_id}"
                                    title="View Student Details"
                                    aria-label="View ${escapeHtml(student.full_name)}"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                        <circle cx="12" cy="12" r="3"></circle>
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    class="action-btn action-btn-edit"
                                    data-action="edit"
                                    data-id="${student.student_id}"
                                    title="Edit Student"
                                    aria-label="Edit ${escapeHtml(student.full_name)}"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    class="action-btn action-btn-delete"
                                    data-action="delete"
                                    data-id="${student.student_id}"
                                    title="Delete Student"
                                    aria-label="Delete ${escapeHtml(student.full_name)}"
                                >
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <polyline points="3 6 5 6 21 6"></polyline>
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                    </svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
                })
                .join("");
        } catch (error) {
            if (requestId !== latestStudentRequestId) {
                return;
            }
            studentRecordCount.textContent = "Error";
            studentsTbody.innerHTML =
                '<tr><td colspan="5" class="empty-state">' +
                escapeHtml(error.message || "Unable to fetch students.") +
                "</td></tr>";
        }
    }

    studentSearchInput.addEventListener("input", function () {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(function () {
            renderStudentsTable();
        }, 200);
    });

    [filterDepartmentSelect, filterSemesterSelect, filterYearSelect].forEach((el) => {
        el.addEventListener("change", function () {
            clearTimeout(searchDebounceTimer);
            renderStudentsTable();
        });
    });

    clearStudentFiltersBtn.addEventListener("click", function () {
        clearTimeout(searchDebounceTimer);
        studentSearchInput.value = "";
        filterDepartmentSelect.value = "";
        filterSemesterSelect.value = "";
        filterYearSelect.value = "";
        renderStudentsTable();
    });

    studentsTbody.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const action = button.dataset.action;
        const studentId = Number(button.dataset.id);

        if (action === "view") {
            openViewModal(studentId);
        } else if (action === "edit") {
            startEditStudent(studentId);
        } else if (action === "delete") {
            openDeleteModal(studentId);
        }
    });

    // ----------------------------------------------------------------------
    // Departments Page Rendering (Read-Only)
    // ----------------------------------------------------------------------
    async function renderDepartmentsTable() {
        departmentRecordCount.textContent = "Loading...";
        departmentsTbody.innerHTML =
            '<tr><td colspan="4" class="empty-state">Loading departments...</td></tr>';

        try {
            const departmentStats = await CampusHubAPI.getDepartments();
            cachedDepartments = departmentStats;
            departmentRecordCount.textContent = departmentStats.length + " departments";

            if (departmentStats.length === 0) {
                departmentsTbody.innerHTML =
                    '<tr><td colspan="4" class="empty-state">No departments available.</td></tr>';
                return;
            }

            departmentsTbody.innerHTML = departmentStats
                .map(
                    (dept) => `
                    <tr>
                        <td class="cell-id">${escapeHtml(dept.department_id)}</td>
                        <td><span class="dept-badge">${escapeHtml(dept.department_code)}</span></td>
                        <td class="cell-name">${escapeHtml(dept.department_name)}</td>
                        <td class="text-right"><span class="dept-count-value">${escapeHtml(dept.total_students)}</span></td>
                    </tr>
                `
                )
                .join("");
        } catch (error) {
            departmentRecordCount.textContent = "Error";
            departmentsTbody.innerHTML =
                '<tr><td colspan="4" class="empty-state">' +
                escapeHtml(error.message || "Unable to load departments.") +
                "</td></tr>";
        }
    }

    // ----------------------------------------------------------------------
    // View Student Modal (No student_id displayed)
    // ----------------------------------------------------------------------
    async function openViewModal(studentId) {
        viewModalBody.innerHTML = '<p class="empty-state">Loading student details...</p>';
        viewModal.classList.remove("hidden");

        try {
            const student = await CampusHubAPI.getStudentById(studentId);
            const departmentName = student.department_name || "Unknown Department";

            viewModalBody.innerHTML = `
                <div class="detail-list">
                    <span class="detail-label">USN:</span>
                    <span class="detail-value"><strong>${escapeHtml(student.usn)}</strong></span>

                    <span class="detail-label">Full Name:</span>
                    <span class="detail-value">${escapeHtml(student.full_name)}</span>

                    <span class="detail-label">Email:</span>
                    <span class="detail-value">${escapeHtml(student.email)}</span>

                    <span class="detail-label">Phone Number:</span>
                    <span class="detail-value">${escapeHtml(student.phone)}</span>

                    <span class="detail-label">Department Name:</span>
                    <span class="detail-value">${escapeHtml(departmentName)}</span>

                    <span class="detail-label">Admission Year:</span>
                    <span class="detail-value">${escapeHtml(student.admission_year)}</span>

                    <span class="detail-label">Semester:</span>
                    <span class="detail-value">Semester ${escapeHtml(student.semester)}</span>

                    <span class="detail-label">Registered On:</span>
                    <span class="detail-value">${escapeHtml(student.created_at || "-")}</span>
                </div>
            `;
        } catch (error) {
            closeViewModal();
            showAlert(error.message || "Unable to fetch student details.", "error");
        }
    }

    function closeViewModal() {
        viewModal.classList.add("hidden");
    }

    viewModalClose.addEventListener("click", closeViewModal);
    viewModalOk.addEventListener("click", closeViewModal);
    viewModal.addEventListener("click", function (event) {
        if (event.target === viewModal) closeViewModal();
    });

    // ----------------------------------------------------------------------
    // Delete Student Confirmation Modal
    // ----------------------------------------------------------------------
    async function openDeleteModal(studentId) {
        try {
            const student = await CampusHubAPI.getStudentById(studentId);
            pendingDeleteId = student.student_id;
            deleteModalText.textContent =
                'Are you sure you want to delete "' +
                student.full_name +
                '" (' +
                student.usn +
                ") from the database?";
            deleteModal.classList.remove("hidden");
        } catch (error) {
            showAlert(error.message || "Unable to load student for deletion.", "error");
        }
    }

    function closeDeleteModal() {
        pendingDeleteId = null;
        deleteModal.classList.add("hidden");
    }

    deleteModalClose.addEventListener("click", closeDeleteModal);
    deleteCancelBtn.addEventListener("click", closeDeleteModal);
    deleteModal.addEventListener("click", function (event) {
        if (event.target === deleteModal) closeDeleteModal();
    });

    deleteConfirmBtn.addEventListener("click", async function () {
        if (pendingDeleteId === null) return;

        const targetId = pendingDeleteId;
        deleteConfirmBtn.disabled = true;
        deleteConfirmBtn.textContent = "Deleting...";

        try {
            await CampusHubAPI.deleteStudent(targetId);
            closeDeleteModal();
            await refreshAllViews();
            showAlert("Student registration deleted from database.", "success");
        } catch (error) {
            closeDeleteModal();
            showAlert(error.message || "Failed to delete student.", "error");
        } finally {
            deleteConfirmBtn.disabled = false;
            deleteConfirmBtn.textContent = "Delete Student";
        }
    });

    // ----------------------------------------------------------------------
    // Add / Edit Student Form & Validation
    // ----------------------------------------------------------------------
    function clearFormErrors() {
        const errorFields = [
            "usn",
            "name",
            "email",
            "phone",
            "department",
            "admission-year",
            "semester"
        ];
        errorFields.forEach((field) => {
            document.getElementById("error-" + field).textContent = "";
        });

        [
            usnInput,
            nameInput,
            emailInput,
            phoneInput,
            departmentInput,
            admissionYearInput,
            semesterInput
        ].forEach((input) => input.classList.remove("input-error"));
    }

    function setFieldError(inputEl, errorId, message) {
        inputEl.classList.add("input-error");
        document.getElementById(errorId).textContent = message;
    }

    function resetStudentForm() {
        studentForm.reset();
        editStudentIdInput.value = "";
        formHeading.textContent = "Add Student";
        formSubtitle.textContent = "Enter student registration details to create a new record";
        saveStudentBtn.textContent = "Save Student";
        clearFormErrors();
    }

    async function startEditStudent(studentId) {
        try {
            const student = await CampusHubAPI.getStudentById(studentId);
            clearFormErrors();
            editStudentIdInput.value = student.student_id;
            usnInput.value = student.usn;
            nameInput.value = student.full_name;
            emailInput.value = student.email;
            phoneInput.value = student.phone;
            departmentInput.value = String(student.department_id);
            admissionYearInput.value = String(student.admission_year);
            semesterInput.value = String(student.semester);

            formHeading.textContent = "Edit Student";
            formSubtitle.textContent =
                "Update registration details for " + student.full_name + " (" + student.usn + ")";
            saveStudentBtn.textContent = "Update Student";

            await navigateTo("add-student");
        } catch (error) {
            showAlert(error.message || "Unable to load student for editing.", "error");
        }
    }

    function validateStudentForm() {
        clearFormErrors();
        let isValid = true;

        const usn = usnInput.value.trim().toUpperCase();
        const fullName = nameInput.value.trim();
        const email = emailInput.value.trim();
        const phone = phoneInput.value.trim();
        const departmentId = departmentInput.value;
        const admissionYear = admissionYearInput.value.trim();
        const semester = semesterInput.value;

        const usnPattern = /^01FE\d{2}(BCS|BEC|BME|BCV|BEE|BIS)\d{3}$/;
        if (!usn) {
            setFieldError(usnInput, "error-usn", "USN is required.");
            isValid = false;
        } else if (!usnPattern.test(usn)) {
            setFieldError(
                usnInput,
                "error-usn",
                "Use format 01FE + YY + suffix (BCS/BEC/BME/BCV/BEE/BIS) + 3 digits (e.g., 01FE25BCS001)."
            );
            isValid = false;
        }

        if (!fullName) {
            setFieldError(nameInput, "error-name", "Full Name is required.");
            isValid = false;
        } else if (fullName.length < 2) {
            setFieldError(nameInput, "error-name", "Full Name must be at least 2 characters.");
            isValid = false;
        }

        if (!email) {
            setFieldError(emailInput, "error-email", "Email is required.");
            isValid = false;
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setFieldError(emailInput, "error-email", "Enter a valid email address.");
            isValid = false;
        }

        if (!phone) {
            setFieldError(phoneInput, "error-phone", "Phone Number is required.");
            isValid = false;
        } else if (!/^\d{10}$/.test(phone)) {
            setFieldError(phoneInput, "error-phone", "Phone Number must be exactly 10 digits.");
            isValid = false;
        }

        if (!departmentId) {
            setFieldError(departmentInput, "error-department", "Please select a department.");
            isValid = false;
        }

        const yearNum = Number(admissionYear);
        if (!admissionYear) {
            setFieldError(admissionYearInput, "error-admission-year", "Admission Year is required.");
            isValid = false;
        } else if (!/^\d{4}$/.test(admissionYear) || yearNum < 2020 || yearNum > 2030) {
            setFieldError(
                admissionYearInput,
                "error-admission-year",
                "Enter a valid 4-digit year between 2020 and 2030."
            );
            isValid = false;
        }

        if (!semester || Number(semester) < 1 || Number(semester) > 8) {
            setFieldError(semesterInput, "error-semester", "Please select a semester (1 to 8).");
            isValid = false;
        }

        return isValid;
    }

    studentForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (isSubmittingForm) return;

        const editId = editStudentIdInput.value ? Number(editStudentIdInput.value) : null;
        if (!validateStudentForm()) {
            showAlert("Please fix the highlighted errors in the form.", "error");
            return;
        }

        const payload = {
            usn: usnInput.value,
            full_name: nameInput.value,
            email: emailInput.value,
            phone: phoneInput.value,
            department_id: Number(departmentInput.value),
            admission_year: Number(admissionYearInput.value),
            semester: Number(semesterInput.value)
        };

        isSubmittingForm = true;
        saveStudentBtn.disabled = true;
        saveStudentBtn.textContent = editId ? "Updating..." : "Saving...";

        try {
            if (editId) {
                await CampusHubAPI.updateStudent(editId, payload);
                showAlert("Student registration updated successfully.", "success");
            } else {
                await CampusHubAPI.addStudent(payload);
                showAlert("New student registered successfully.", "success");
            }

            resetStudentForm();
            await refreshAllViews();
            await navigateTo("students");
        } catch (error) {
            showAlert(error.message || "Failed to save student registration.", "error");
        } finally {
            isSubmittingForm = false;
            saveStudentBtn.disabled = false;
            saveStudentBtn.textContent = editStudentIdInput.value ? "Update Student" : "Save Student";
        }
    });

    cancelStudentBtn.addEventListener("click", function () {
        resetStudentForm();
        navigateTo("students");
    });

    // ----------------------------------------------------------------------
    // Database Queries Page (10 Predefined MySQL Queries)
    // ----------------------------------------------------------------------
    const queryState = {
        year: 2025,
        yearFrom: 2025,
        yearTo: 2026,
        semester: 3,
        minCount: 2,
        departmentId: 1
    };

    const sqlQueries = [
        {
            id: 1,
            label: "Display All Students",
            tag: "SELECT",
            description: "Display all registered students from the students table.",
            params: [],
            getSql: () =>
                "SELECT usn, full_name, email, admission_year, semester\nFROM students\nORDER BY student_id ASC;"
        },
        {
            id: 2,
            label: "Students with Department Names",
            tag: "MULTI-TABLE",
            description: "Display student names, USNs, and department names using FROM and WHERE.",
            params: [],
            getSql: () =>
                "SELECT s.usn, s.full_name, d.department_name, s.semester\nFROM students s, departments d\nWHERE s.department_id = d.department_id\nORDER BY s.usn ASC;"
        },
        {
            id: 3,
            label: "Department-wise Student Count",
            tag: "SUBQUERY",
            description: "Display all departments and their student counts including zero-student departments.",
            params: [],
            getSql: () =>
                "SELECT d.department_id, d.department_code, d.department_name,\n    (SELECT COUNT(*) FROM students s WHERE s.department_id = d.department_id) AS total_students\nFROM departments d\nORDER BY d.department_id ASC;"
        },
        {
            id: 4,
            label: "Filter Students by Admission Year",
            tag: "WHERE",
            description: "Find students admitted in a particular year using WHERE.",
            params: ["year"],
            getSql: () =>
                "SELECT s.usn, s.full_name, d.department_name, s.admission_year, s.semester\nFROM students s, departments d\nWHERE s.department_id = d.department_id\n  AND s.admission_year = " +
                queryState.year +
                "\nORDER BY s.usn ASC;"
        },
        {
            id: 5,
            label: "Students Between Admission Years",
            tag: "BETWEEN",
            description: "Find students whose admission year is BETWEEN two selected years.",
            params: ["yearFrom", "yearTo"],
            getSql: () =>
                "SELECT s.usn, s.full_name, d.department_name, s.admission_year, s.semester\nFROM students s, departments d\nWHERE s.department_id = d.department_id\n  AND s.admission_year BETWEEN " +
                queryState.yearFrom +
                " AND " +
                queryState.yearTo +
                "\nORDER BY s.admission_year ASC, s.usn ASC;"
        },
        {
            id: 6,
            label: "Filter Students by Semester",
            tag: "WHERE",
            description: "Find students belonging to a selected semester.",
            params: ["semester"],
            getSql: () =>
                "SELECT s.usn, s.full_name, d.department_name, s.semester\nFROM students s, departments d\nWHERE s.department_id = d.department_id\n  AND s.semester = " +
                queryState.semester +
                "\nORDER BY s.usn ASC;"
        },
        {
            id: 7,
            label: "Departments with More Than N Students (HAVING)",
            tag: "HAVING",
            description: "Find departments having more than N students using GROUP BY and HAVING.",
            params: ["minCount"],
            getSql: () =>
                "SELECT d.department_code, d.department_name, COUNT(s.student_id) AS total_students\nFROM departments d, students s\nWHERE d.department_id = s.department_id\nGROUP BY d.department_id, d.department_code, d.department_name\nHAVING COUNT(s.student_id) > " +
                queryState.minCount +
                "\nORDER BY total_students DESC, d.department_id ASC;"
        },
        {
            id: 8,
            label: "Students in Highest-Strength Department (Nested MAX)",
            tag: "SUBQUERY",
            description: "Find students belonging to the department(s) with the highest number of registered students.",
            params: [],
            getSql: () =>
                "SELECT s.usn, s.full_name, d.department_name, s.semester\nFROM students s, departments d\nWHERE s.department_id = d.department_id\n  AND s.department_id IN (\n      SELECT s2.department_id\n      FROM students s2\n      GROUP BY s2.department_id\n      HAVING COUNT(*) = (\n          SELECT MAX(dept_count)\n          FROM (SELECT COUNT(*) AS dept_count FROM students GROUP BY department_id) AS counts\n      )\n  )\nORDER BY s.usn ASC;"
        },
        {
            id: 9,
            label: "Students in Above-Average Departments (Nested AVG)",
            tag: "SUBQUERY",
            description: "Find students in departments whose student count is above the average across all departments.",
            params: [],
            getSql: () =>
                "SELECT s.usn, s.full_name, d.department_name, s.admission_year\nFROM students s, departments d\nWHERE s.department_id = d.department_id\n  AND s.department_id IN (\n      SELECT d2.department_id\n      FROM departments d2\n      WHERE (SELECT COUNT(*) FROM students s2 WHERE s2.department_id = d2.department_id) > (\n          SELECT AVG(dept_count)\n          FROM (SELECT (SELECT COUNT(*) FROM students s3 WHERE s3.department_id = d3.department_id) AS dept_count FROM departments d3) AS all_dept_counts\n      )\n  )\nORDER BY s.usn ASC;"
        },
        {
            id: 10,
            label: "Filter by Department and Admission Year",
            tag: "MULTI-COND",
            description: "Find students belonging to a selected department and admission year using multiple conditions.",
            params: ["departmentId", "year"],
            getSql: () =>
                "SELECT s.usn, s.full_name, d.department_name, s.admission_year, s.semester\nFROM students s, departments d\nWHERE s.department_id = d.department_id\n  AND s.department_id = " +
                queryState.departmentId +
                "\n  AND s.admission_year = " +
                queryState.year +
                "\nORDER BY s.usn ASC;"
        }
    ];

    function populateQueryDropdown() {
        querySelect.innerHTML =
            sqlQueries
                .map(
                    (q) =>
                        `<option value="${q.id}">${escapeHtml(q.id + ". " + q.label)}</option>`
                )
                .join("") +
            '<option value="custom">Custom SQL Query</option>';
        querySelect.value = activeQueryKey;
    }

    function setOutputIdleState() {
        hasExecutedActiveQuery = false;
        queryOutputSubtitle.textContent = "Ready to execute";
        queryExecStatus.textContent = "Idle";
        queryExecStatus.className = "status-badge status-idle";
        queryResultCount.textContent = "0 rows";
        queryOutputMessage.className = "query-output-message";
        queryOutputMessage.innerHTML =
            "Select a SQL query from the dropdown and click <strong>Run Query</strong> to execute it against MySQL.";
        queryOutputMessage.classList.remove("hidden");
        queryOutputTableWrap.classList.add("hidden");
    }

    function setOutputMessageState(statusLabel, statusClass, subtitle, messageHtml, messageClass) {
        queryOutputSubtitle.textContent = subtitle;
        queryExecStatus.textContent = statusLabel;
        queryExecStatus.className = "status-badge " + statusClass;
        queryResultCount.textContent = "0 rows";
        queryOutputMessage.className = "query-output-message " + messageClass;
        queryOutputMessage.innerHTML = messageHtml;
        queryOutputMessage.classList.remove("hidden");
        queryOutputTableWrap.classList.add("hidden");
    }

    function renderQueryParams(params) {
        if (!params || params.length === 0) {
            queryParamsBar.classList.add("hidden");
            queryParamsBar.innerHTML = "";
            return;
        }

        queryParamsBar.classList.remove("hidden");
        const departments = cachedDepartments;
        const years = cachedYears.length > 0 ? cachedYears : [2025, 2026];

        queryParamsBar.innerHTML = params
            .map((param) => {
                if (param === "year") {
                    return `
                        <div class="query-param-group">
                            <label class="form-label" for="qp-year">Admission Year</label>
                            <select id="qp-year" class="form-input">
                                ${years
                                    .map(
                                        (y) =>
                                            `<option value="${y}" ${Number(queryState.year) === y ? "selected" : ""}>${y}</option>`
                                    )
                                    .join("")}
                            </select>
                        </div>
                    `;
                }
                if (param === "yearFrom") {
                    return `
                        <div class="query-param-group">
                            <label class="form-label" for="qp-year-from">Year From</label>
                            <input type="number" id="qp-year-from" class="form-input" value="${queryState.yearFrom}" min="2020" max="2030">
                        </div>
                    `;
                }
                if (param === "yearTo") {
                    return `
                        <div class="query-param-group">
                            <label class="form-label" for="qp-year-to">Year To</label>
                            <input type="number" id="qp-year-to" class="form-input" value="${queryState.yearTo}" min="2020" max="2030">
                        </div>
                    `;
                }
                if (param === "semester") {
                    return `
                        <div class="query-param-group">
                            <label class="form-label" for="qp-semester">Semester</label>
                            <select id="qp-semester" class="form-input">
                                ${[1, 2, 3, 4, 5, 6, 7, 8]
                                    .map(
                                        (sem) =>
                                            `<option value="${sem}" ${Number(queryState.semester) === sem ? "selected" : ""}>Semester ${sem}</option>`
                                    )
                                    .join("")}
                            </select>
                        </div>
                    `;
                }
                if (param === "minCount") {
                    return `
                        <div class="query-param-group">
                            <label class="form-label" for="qp-min-count">Minimum Students (&gt;)</label>
                            <input type="number" id="qp-min-count" class="form-input" value="${queryState.minCount}" min="0" max="50">
                        </div>
                    `;
                }
                if (param === "departmentId") {
                    return `
                        <div class="query-param-group">
                            <label class="form-label" for="qp-department">Department</label>
                            <select id="qp-department" class="form-input">
                                ${departments
                                    .map(
                                        (d) =>
                                            `<option value="${d.department_id}" ${Number(queryState.departmentId) === d.department_id ? "selected" : ""}>${escapeHtml(d.department_name)}</option>`
                                    )
                                    .join("")}
                            </select>
                        </div>
                    `;
                }
                return "";
            })
            .join("");

        const syncParamToEditor = () => {
            const query = sqlQueries.find((q) => String(q.id) === activeQueryKey);
            if (query) {
                querySqlEditor.value = query.getSql();
                queryModeIndicator.textContent = "Predefined Query";
            }
        };

        const qpYear = document.getElementById("qp-year");
        const qpYearFrom = document.getElementById("qp-year-from");
        const qpYearTo = document.getElementById("qp-year-to");
        const qpSemester = document.getElementById("qp-semester");
        const qpMinCount = document.getElementById("qp-min-count");
        const qpDepartment = document.getElementById("qp-department");

        if (qpYear) {
            qpYear.addEventListener("change", function () {
                queryState.year = Number(this.value);
                syncParamToEditor();
            });
        }
        if (qpYearFrom) {
            qpYearFrom.addEventListener("input", function () {
                queryState.yearFrom = Number(this.value || 2025);
                syncParamToEditor();
            });
        }
        if (qpYearTo) {
            qpYearTo.addEventListener("input", function () {
                queryState.yearTo = Number(this.value || 2026);
                syncParamToEditor();
            });
        }
        if (qpSemester) {
            qpSemester.addEventListener("change", function () {
                queryState.semester = Number(this.value);
                syncParamToEditor();
            });
        }
        if (qpMinCount) {
            qpMinCount.addEventListener("input", function () {
                queryState.minCount = Number(this.value || 0);
                syncParamToEditor();
            });
        }
        if (qpDepartment) {
            qpDepartment.addEventListener("change", function () {
                queryState.departmentId = Number(this.value);
                syncParamToEditor();
            });
        }
    }

    function loadQueryIntoEditor(key) {
        activeQueryKey = String(key);

        if (activeQueryKey === "custom") {
            queryActiveDesc.textContent =
                "Write and execute read-only SELECT queries against campushub_db.";
            queryActiveTag.textContent = "CUSTOM";
            queryModeIndicator.textContent = "Custom SQL";
            renderQueryParams([]);
            querySqlEditor.value = "SELECT * FROM students;";
            setOutputIdleState();
            return;
        }

        const query = sqlQueries.find((q) => String(q.id) === activeQueryKey) || sqlQueries[0];
        activeQueryKey = String(query.id);
        queryActiveDesc.textContent = query.description;
        queryActiveTag.textContent = query.tag;
        queryModeIndicator.textContent = "Predefined Query";
        renderQueryParams(query.params);
        querySqlEditor.value = query.getSql();
        setOutputIdleState();
    }

    function getParamsForQuery(query) {
        const params = {};
        if (query.params.includes("year")) params.year = queryState.year;
        if (query.params.includes("yearFrom")) params.yearFrom = queryState.yearFrom;
        if (query.params.includes("yearTo")) params.yearTo = queryState.yearTo;
        if (query.params.includes("semester")) params.semester = queryState.semester;
        if (query.params.includes("minCount")) params.minCount = queryState.minCount;
        if (query.params.includes("departmentId")) params.departmentId = queryState.departmentId;
        return params;
    }

    function renderQueryResultTable(result, statusLabel) {
        const rows = result.data || [];

        queryOutputSubtitle.textContent = result.message || "Executed against MySQL";
        queryExecStatus.textContent = statusLabel;
        queryExecStatus.className = "status-badge status-connected";
        queryResultCount.textContent =
            result.rowCount + " row" + (result.rowCount === 1 ? "" : "s");

        if (rows.length === 0) {
            setOutputMessageState(
                statusLabel,
                "status-connected",
                result.message || "Executed against MySQL",
                "Query executed successfully and returned <strong>0 matching rows</strong>.",
                "output-info"
            );
            return;
        }

        const columns = Object.keys(rows[0]);
        queryOutputMessage.classList.add("hidden");
        queryOutputTableWrap.classList.remove("hidden");

        queryResultsThead.innerHTML =
            "<tr>" +
            columns.map((col) => `<th>${escapeHtml(col)}</th>`).join("") +
            "</tr>";

        queryResultsTbody.innerHTML = rows
            .map(
                (row) =>
                    "<tr>" +
                    columns.map((col) => `<td>${escapeHtml(row[col])}</td>`).join("") +
                    "</tr>"
            )
            .join("");
    }

    async function executeSelectedQuery() {
        const editorText = querySqlEditor.value.trim();

        if (!editorText) {
            setOutputMessageState(
                "Error",
                "status-disconnected",
                "Execution failed",
                "<strong>Error:</strong> The SQL editor is empty. Enter a SQL statement or select a predefined query.",
                "output-error"
            );
            return;
        }

        const selectedPredefined =
            activeQueryKey === "custom"
                ? null
                : sqlQueries.find((q) => String(q.id) === activeQueryKey);

        const isCustomExecution =
            activeQueryKey === "custom" ||
            (selectedPredefined && editorText !== selectedPredefined.getSql().trim());

        runQueryBtn.disabled = true;
        setOutputMessageState(
            "Executing...",
            "status-simulated",
            isCustomExecution
                ? "Running custom SELECT query on MySQL..."
                : "Running predefined query on MySQL...",
            "Executing query against <strong>campushub_db</strong>...",
            "output-info"
        );

        try {
            if (isCustomExecution) {
                hasExecutedActiveQuery = false;
                const result = await CampusHubAPI.runCustomQuery(editorText);
                renderQueryResultTable(result, "Executed (Custom SQL)");
            } else if (selectedPredefined) {
                hasExecutedActiveQuery = true;
                const params = getParamsForQuery(selectedPredefined);
                const result = await CampusHubAPI.runQuery(selectedPredefined.id, params);
                renderQueryResultTable(result, "Executed (MySQL)");
            }
        } catch (error) {
            setOutputMessageState(
                "Error",
                "status-disconnected",
                "Query execution failed",
                "<strong>Error:</strong> " + escapeHtml(error.message || "Failed to execute query."),
                "output-error"
            );
        } finally {
            runQueryBtn.disabled = false;
        }
    }

    async function initQueryWorkspace() {
        const hadNoOptions = !querySelect.options.length;
        if (hadNoOptions) {
            populateQueryDropdown();
            loadQueryIntoEditor(activeQueryKey);
        }

        const hadEmptyCache = cachedDepartments.length === 0 || cachedYears.length === 0;
        if (hadEmptyCache) {
            await ensureFilterOptionsLoaded();
            const query = sqlQueries.find((q) => String(q.id) === activeQueryKey);
            if (query && query.params.length > 0) {
                renderQueryParams(query.params);
            }
        }
    }

    querySelect.addEventListener("change", function () {
        loadQueryIntoEditor(this.value);
    });

    querySqlEditor.addEventListener("input", function () {
        if (activeQueryKey === "custom") {
            queryModeIndicator.textContent = "Custom SQL";
            return;
        }
        const query = sqlQueries.find((q) => String(q.id) === activeQueryKey);
        if (query && this.value.trim() !== query.getSql().trim()) {
            queryModeIndicator.textContent = "Modified (Custom SQL)";
        } else {
            queryModeIndicator.textContent = "Predefined Query";
        }
    });

    runQueryBtn.addEventListener("click", executeSelectedQuery);

    resetQueryBtn.addEventListener("click", function () {
        loadQueryIntoEditor(activeQueryKey);
    });

    // ----------------------------------------------------------------------
    // Database Status Page Rendering
    // ----------------------------------------------------------------------
    async function renderDatabaseStatus() {
        dbBackendStatus.textContent = "Checking...";
        dbBackendStatus.className = "status-badge status-idle";
        dbMysqlStatus.textContent = "Checking...";
        dbMysqlStatus.className = "status-badge status-idle";

        const status = await CampusHubAPI.getDatabaseStatus();

        if (status.backendConnected) {
            dbBackendStatus.textContent = "Connected (Port 3000)";
            dbBackendStatus.className = "status-badge status-connected";
        } else {
            dbBackendStatus.textContent = "Server Unreachable";
            dbBackendStatus.className = "status-badge status-disconnected";
        }

        if (status.mysqlConnected) {
            dbMysqlStatus.textContent = "Connected (MySQL)";
            dbMysqlStatus.className = "status-badge status-connected";
        } else {
            dbMysqlStatus.textContent = "Disconnected";
            dbMysqlStatus.className = "status-badge status-disconnected";
        }

        dbNameValue.textContent = status.databaseName || "campushub_db";
    }

    // ----------------------------------------------------------------------
    // Initial Application Load
    // ----------------------------------------------------------------------
    async function initializeApp() {
        // Populate predefined SQL query dropdown and editor regardless of backend status
        if (!querySelect.options.length) {
            populateQueryDropdown();
            loadQueryIntoEditor(activeQueryKey);
        }

        statTotalStudents.textContent = "...";
        statTotalDepartments.textContent = "...";
        recentStudentsTbody.innerHTML =
            '<tr><td colspan="6" class="empty-state">Connecting to CampusHub backend...</td></tr>';

        try {
            const status = await CampusHubAPI.getDatabaseStatus();
            if (!status.backendConnected) {
                throw new Error(
                    "Unable to reach the CampusHub backend server at http://localhost:3000. Start the backend server and reload."
                );
            }

            await Promise.all([
                populateDepartmentDropdowns(),
                populateAdmissionYearFilter()
            ]);

            await Promise.all([
                renderDashboard(),
                renderStudentsTable(),
                renderDepartmentsTable(),
                initQueryWorkspace(),
                renderDatabaseStatus()
            ]);
        } catch (error) {
            statTotalStudents.textContent = "-";
            statTotalDepartments.textContent = "-";
            recentStudentsTbody.innerHTML =
                '<tr><td colspan="6" class="empty-state">' +
                escapeHtml(error.message || "Failed to initialize application.") +
                "</td></tr>";
            showAlert(error.message || "Failed to load data from backend.", "error");
            await renderDatabaseStatus();
        }
    }

    initializeApp();
});
