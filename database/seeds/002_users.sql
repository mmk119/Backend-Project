-- Hospital Management System (Project 2, version 2)
-- user accounts, run 001_sample_data.sql first

-- 14. users (NEW)
-- every account below has the password Password123! (we only store its bcrypt hash)
-- Doctor and Nurse accounts are linked to their doctor or nurse, the others are not
INSERT INTO Users (Email, PasswordHash, Role, DoctorID, NurseID) VALUES
('admin@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Admin', NULL, NULL),
('reception@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Receptionist', NULL, NULL),
('pharmacy@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Pharmacist', NULL, NULL),
('k.haddad@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Doctor', 1, NULL),
('r.khalil@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Doctor', 2, NULL),
('h.fares@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Doctor', 5, NULL),
('r.hamdan@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Nurse', NULL, 1),
('h.mrad@hospital.lb', '$2b$10$0JbdGtB1p1E.I6yOdtIp4u6i2Y8OZin.UB0I05n2zCqw6eQqAcg8e', 'Nurse', NULL, 5);
