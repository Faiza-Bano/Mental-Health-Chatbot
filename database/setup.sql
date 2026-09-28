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
    detected_emotion VARCHAR(50) DEFAULT 'default',
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    session_id VARCHAR(100) DEFAULT NULL,
    INDEX idx_timestamp (timestamp),
    INDEX idx_emotion (detected_emotion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional: Admin user for monitoring (if admin panel added later)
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

-- View: Emotion Statistics (useful for analysis)
CREATE OR REPLACE VIEW emotion_stats AS
SELECT 
    detected_emotion,
    COUNT(*) as count,
    DATE(timestamp) as date
FROM chat_logs
GROUP BY detected_emotion, DATE(timestamp)
ORDER BY date DESC, count DESC;

-- Verify setup
SELECT 'Database setup complete!' AS Status;
SELECT TABLE_NAME FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'mental_health_chatbot';
