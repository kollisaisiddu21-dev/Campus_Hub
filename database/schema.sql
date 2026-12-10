-- ==========================================================================
-- CampusHub: Student Registration Management System
-- MySQL Database Schema (campushub_db)
-- ==========================================================================

CREATE DATABASE IF NOT EXISTS campushub_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE campushub_db;

-- 1. Departments Table (Parent)
CREATE TABLE IF NOT EXISTS departments (
    department_id INT NOT NULL AUTO_INCREMENT,
    department_name VARCHAR(50) NOT NULL,
    department_code VARCHAR(10) NOT NULL,
    PRIMARY KEY (department_id),
    UNIQUE KEY department_name (department_name),
    UNIQUE KEY department_code (department_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Students Table (Child referencing departments.department_id)
CREATE TABLE IF NOT EXISTS students (
    student_id INT NOT NULL AUTO_INCREMENT,
    usn VARCHAR(20) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) DEFAULT NULL,
    phone VARCHAR(15) DEFAULT NULL,
    department_id INT NOT NULL,
    admission_year INT NOT NULL,
    semester INT NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (student_id),
    UNIQUE KEY usn (usn),
    UNIQUE KEY email (email),
    KEY fk_student_department (department_id),
    CONSTRAINT fk_student_department
        FOREIGN KEY (department_id)
        REFERENCES departments (department_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=101 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
