-- ==========================================================================
-- CampusHub: Student Registration Management System
-- Sample Demonstration Data (campushub_db)
-- ==========================================================================

USE campushub_db;

-- Seed Departments
INSERT INTO departments (department_id, department_code, department_name) VALUES
    (1, 'CSE', 'Computer Science'),
    (2, 'ISE', 'Information Science'),
    (3, 'ECE', 'Electronics'),
    (4, 'ME',  'Mechanical'),
    (5, 'CV',  'Civil'),
    (6, 'EE',  'Electrical');

-- Seed Students (Demonstration Records)
INSERT INTO students (student_id, usn, full_name, email, phone, department_id, admission_year, semester, created_at) VALUES
    (101, '01FE25BCS001', 'Aarav Sharma',    'aarav.sharma@campushub.edu',    '9876543210', 1, 2025, 3, '2025-08-12 00:00:00'),
    (102, '01FE25BCS042', 'Karthik Reddy',   'karthik.reddy@campushub.edu',   '9900123456', 1, 2025, 3, '2025-08-14 00:00:00'),
    (103, '01FE26BCS014', 'Diya Nair',       'diya.nair@campushub.edu',       '9845011223', 1, 2026, 1, '2026-08-05 00:00:00'),
    (104, '01FE26BCS027', 'Ishaan Verma',    'ishaan.verma@campushub.edu',    '9811223344', 1, 2026, 1, '2026-08-09 00:00:00'),
    (105, '01FE25BIS007', 'Sneha Kulkarni',  'sneha.kulkarni@campushub.edu',  '9741234567', 2, 2025, 3, '2025-08-15 00:00:00'),
    (106, '01FE26BIS019', 'Rohan Mehta',     'rohan.mehta@campushub.edu',     '9611223344', 2, 2026, 1, '2026-08-07 00:00:00'),
    (107, '01FE26BEC002', 'Vikram Joshi',    'vikram.joshi@campushub.edu',    '9448012345', 3, 2026, 1, '2026-08-08 00:00:00'),
    (108, '01FE25BEC028', 'Meera Menon',     'meera.menon@campushub.edu',     '9980554433', 3, 2025, 3, '2025-08-16 00:00:00'),
    (109, '01FE25BME003', 'Aditya Hegde',    'aditya.hegde@campushub.edu',    '9739011220', 4, 2025, 3, '2025-08-18 00:00:00'),
    (110, '01FE26BME016', 'Pooja Deshmukh',  'pooja.deshmukh@campushub.edu',  '9663445566', 4, 2026, 1, '2026-08-11 00:00:00'),
    (111, '01FE26BCV004', 'Ananya Iyer',     'ananya.iyer@campushub.edu',     '9535098765', 5, 2026, 1, '2026-08-12 00:00:00'),
    (112, '01FE25BEE005', 'Siddharth Rao',   'siddharth.rao@campushub.edu',   '9886778899', 6, 2025, 3, '2025-08-20 00:00:00');
