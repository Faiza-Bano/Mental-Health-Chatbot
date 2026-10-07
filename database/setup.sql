-- ─────────────────────────────────────────────
--  Mental Health Chatbot - Database Setup
-- Run this script in MySQL to create the database
-- ─────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS mental_health_chatbot
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE mental_health_chatbot;

-- Chat Logs Table
CREATE TABLE IF NOT EXISTS chat_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_message TEXT NOT NULL,
    bot_response TEXT NOT NULL,
    detected_emotion VARCHAR(50) DEFAULT 'Neutral',  --stores the sentiment label: Positive, Negative, Neutral or Crisis
    is_crisis TINYINT(1) DEFAULT 0,  -- 1 if the message triggered crisis detection
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    session_id VARCHAR(100) DEFAULT NULL,
    INDEX idx_timestamp (timestamp),
    INDEX idx_emotion (detected_emotion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contact Messages Table (messages sent from the contact form)
CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional: Admin user for monitoring (if admin panel added later)
-- NOTE: admin_users, user_feedback and the emotion_stats view are planned for
-- future use (admin dashboard, response ratings, mood statistics).
-- The current app does not use them yet.
CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Feedback Table (for future improvement)
CREATE TABLE IF NOT EXISTS user_feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chat_log_id INT,
    rating TINYINT CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_log_id) REFERENCES chat_logs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- View: counts of each sentiment label per day (Positive, Negative, Neutral, Crisis).
-- The name says "emotion" but detected_emotion currently stores the TextBlob sentiment
-- label, or "Crisis" when crisis detection is triggered.
CREATE OR REPLACE VIEW emotion_stats AS
SELECT 
    detected_emotion,
    COUNT(*) as count,
    DATE(timestamp) as date
FROM chat_logs
GROUP BY detected_emotion, DATE(timestamp)
ORDER BY date DESC, count DESC;

-- Optional: create a dedicated MySQL user for the app (change the password!)
-- Remove the leading "--" from the lines below to run them.
-- CREATE USER IF NOT EXISTS 'chatbot'@'localhost' IDENTIFIED BY 'your_password_here';
-- GRANT SELECT, INSERT ON mental_health_chatbot.* TO 'chatbot'@'localhost';
-- FLUSH PRIVILEGES;

-- Verify setup
SELECT 'Database setup complete!' AS Status;
SELECT TABLE_NAME FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'mental_health_chatbot';