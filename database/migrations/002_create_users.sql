-- Hospital Management System (Project 2, version 2)
-- the Users table (login accounts for our Express API)
-- run 001_create_tables.sql first: Users points to Doctors and Nurses

DROP TABLE IF EXISTS Users CASCADE;
DROP TYPE IF EXISTS user_role;

CREATE TYPE user_role AS ENUM ('Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist');


-- NEW: login accounts for the system (used by our Express API)
-- a Doctor account is linked to a doctor, a Nurse account to a nurse,
-- Admin / Receptionist / Pharmacist accounts are not linked to either
CREATE TABLE Users (
    UserID SERIAL PRIMARY KEY,
    Email VARCHAR(100) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,   -- we only store the bcrypt hash, never the password
    Role user_role NOT NULL,
    DoctorID INT UNIQUE,   -- UNIQUE = one account per doctor (1:1)
    NurseID INT UNIQUE,    -- same for nurses
    IsActive BOOLEAN NOT NULL DEFAULT TRUE,
    CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- the link must match the role
    CHECK (
        (Role = 'Doctor' AND DoctorID IS NOT NULL AND NurseID IS NULL) OR
        (Role = 'Nurse' AND NurseID IS NOT NULL AND DoctorID IS NULL) OR
        (Role IN ('Admin', 'Receptionist', 'Pharmacist') AND DoctorID IS NULL AND NurseID IS NULL)
    ),
    FOREIGN KEY (DoctorID) REFERENCES Doctors(DoctorID)
        ON DELETE CASCADE,
    FOREIGN KEY (NurseID) REFERENCES Nurses(NurseID)
        ON DELETE CASCADE
);
