CREATE DATABASE IF NOT EXISTS resume_analyzer;

USE resume_analyzer;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE resume_analyses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    resume_name VARCHAR(255) NOT NULL,
    ats_score INT,
    skills TEXT,
    missing_keywords TEXT,
    strengths TEXT,
    weaknesses TEXT,
    suggestions TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);