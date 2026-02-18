-- Update user to admin with password 1234
-- Run this SQL in your database

UPDATE users 
SET 
    username = 'admin',
    password = '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: 1234 (hashed)
    role = 'admin',
    is_active = 1
WHERE id = 1;

-- If no user exists, create one:
-- INSERT INTO users (username, password, name, role, is_active, created_at, updated_at)
-- VALUES ('admin', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin', 'admin', 1, NOW(), NOW());
