-- ============================================================
-- CRM Database Initialization Script (Full Production Schema)
-- ============================================================

CREATE DATABASE IF NOT EXISTS crm_db;
USE crm_db;

-- 1. Users Table (CRM Admins / Staff)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff') DEFAULT 'staff',
    avatar VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Doctors Table
CREATE TABLE IF NOT EXISTS doctors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    specialization VARCHAR(100),
    qualification VARCHAR(100),
    license_number VARCHAR(100),
    experience_years INT DEFAULT 0,
    gender ENUM('Male', 'Female', 'Other'),
    phone VARCHAR(50),
    email VARCHAR(150) UNIQUE,
    avatar VARCHAR(500),
    color VARCHAR(20) DEFAULT '#cc9226',
    schedule JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Clients Table
CREATE TABLE IF NOT EXISTS clients (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(50),
    email VARCHAR(150),
    dob VARCHAR(20),
    gender ENUM('Male', 'Female', 'Other'),
    `group` VARCHAR(100) DEFAULT 'Standard',
    rate_card VARCHAR(100) DEFAULT 'Default',
    address VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    visits INT DEFAULT 0,
    last_visit DATETIME,
    next_visit DATETIME,
    tags JSON,
    notes TEXT,
    consent BOOLEAN DEFAULT FALSE,
    avatar VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) DEFAULT 'System',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by VARCHAR(100) DEFAULT 'System'
);

-- 4. Leads Table (WhatsApp / Marketing leads)
CREATE TABLE IF NOT EXISTS leads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150),
    phone VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(150),
    source VARCHAR(100) DEFAULT 'Manual',
    status ENUM('NEW', 'CONTACTED', 'BOOKED', 'LOST') DEFAULT 'NEW',
    notes TEXT,
    assigned_to VARCHAR(100),
    pipeline_stage VARCHAR(50) DEFAULT 'new',
    tags JSON,
    is_qualified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 5. Appointments Table
CREATE TABLE IF NOT EXISTS appointments (
    id VARCHAR(50) PRIMARY KEY,
    client_id VARCHAR(50),
    client_name VARCHAR(150),
    service_id VARCHAR(50),
    service_name VARCHAR(200),
    date DATETIME NOT NULL,
    status ENUM('SCHEDULED','CONFIRMED','ARRIVED','COMPLETED','CANCELLED','NOSHOW') DEFAULT 'SCHEDULED',
    doctor VARCHAR(150),
    doctor_id INT,
    source ENUM('WhatsApp','Manual','BookingLink') DEFAULT 'Manual',
    created_by VARCHAR(100) DEFAULT 'System',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
);

-- 6. Messages Table (WhatsApp chat history)
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lead_id INT NOT NULL,
    role ENUM('bot', 'user', 'agent') NOT NULL,
    content TEXT NOT NULL,
    status ENUM('sent', 'delivered', 'read', 'failed') DEFAULT 'sent',
    openclaw_message_id VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
);

-- 7. Promotions / Campaigns Table
CREATE TABLE IF NOT EXISTS promotions (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    image VARCHAR(500),
    audience_type ENUM('All','Tag','Manual','Custom') DEFAULT 'All',
    audience_filter VARCHAR(100),
    recipient_ids JSON,
    status ENUM('Draft','Sending','Paused','Completed','Cancelled','Scheduled') DEFAULT 'Draft',
    total_recipients INT DEFAULT 0,
    sent_count INT DEFAULT 0,
    interval_min INT,
    batch_size INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Visits Table
CREATE TABLE IF NOT EXISTS visits (
    id VARCHAR(50) PRIMARY KEY,
    client_id VARCHAR(50),
    client_name VARCHAR(150),
    date DATETIME NOT NULL,
    service_id VARCHAR(50),
    service_name VARCHAR(200),
    doctor VARCHAR(150),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Webhook Logs Table
CREATE TABLE IF NOT EXISTS webhook_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_type VARCHAR(100),
    payload JSON NOT NULL,
    processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Campaigns Table (for simple broadcasts)
CREATE TABLE IF NOT EXISTS campaigns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    message_template TEXT NOT NULL,
    status ENUM('draft', 'scheduled', 'running', 'completed', 'failed') DEFAULT 'draft',
    scheduled_for DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. Settings Table
CREATE TABLE IF NOT EXISTS settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- DEFAULT SEED DATA
-- ============================================================

-- Admin user: admin@admin.com / password: 123
-- bcrypt hash generated for "123" with cost 10
INSERT IGNORE INTO users (name, email, password_hash, role, avatar)
VALUES (
    'Admin',
    'admin@admin.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lHHy',
    'admin',
    ''
);

-- Default clinic settings
INSERT IGNORE INTO settings (setting_key, setting_value) VALUES
('clinic_name', 'Derma Elite Clinic'),
('clinic_description', 'Dubai''s premier destination for luxury dermatology and aesthetic excellence.'),
('clinic_address', 'Jumeirah Beach Road, Villa 42, Dubai, UAE'),
('clinic_hours', '09:00 - 21:00'),
('clinic_phone', '+971 50 123 4567'),
('clinic_website', 'www.dermaelite.ae'),
('clinic_instagram', '@dermaelite_dubai'),
('welcome_msg', 'Welcome to Derma Elite. How may we assist with your aesthetic journey today?'),
('follow_up_msg', 'Dear {client_name}, we trust you are enjoying your results. It would be our pleasure to welcome you back.');

