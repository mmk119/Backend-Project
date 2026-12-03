-- Hospital Management System (Project 2, version 2)
-- creating the tables with their keys and constraints
-- PostgreSQL 15 or newer, run it in pgAdmin Query Tool inside the hospital database
-- (or run "npm run db:reset", which runs every migration and seed in order)
--
-- for the API we split the v2 file in two: the Users table is in 002_create_users.sql
--
-- what changed from version 1 (after the instructor's feedback):
--   new tables: Users, Rooms, Beds, Admissions
--   DoctorSchedules: a doctor can now have more than one shift per day, overlapping shifts are blocked
--   Departments: the head must be a doctor from the same department (composite foreign key)
--   Prescriptions: only items with Category = 'Medicine' can be prescribed
--   Doctors and Nurses: IsActive, so staff who leave are deactivated instead of deleted

-- we made the database first (in pgAdmin, connected to the default postgres db):
-- CREATE DATABASE hospital_db;
-- then opened the Query Tool on hospital_db and ran the rest of this file


-- drop everything first so we can run the file again if we change something
-- (Users and user_role are dropped in 002_create_users.sql)
DROP TABLE IF EXISTS Admissions, Beds, Rooms, Prescriptions, MedicalRecords, Appointments,
    Inventory, Patients, DoctorSchedules, Nurses, Doctors, Departments, Suppliers CASCADE;
DROP TYPE IF EXISTS gender_type, appointment_status, item_category, week_day, room_type, timerange;


-- btree_gist lets us block overlapping shifts (see DoctorSchedules)
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- our ENUM types (only these values are allowed)
CREATE TYPE gender_type AS ENUM ('Male', 'Female');
CREATE TYPE appointment_status AS ENUM ('Scheduled', 'Completed', 'Cancelled', 'NoShow');
CREATE TYPE item_category AS ENUM ('Medicine', 'Equipment', 'Supply');
CREATE TYPE week_day AS ENUM ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday');
CREATE TYPE room_type AS ENUM ('Ward', 'Private', 'ICU');

-- a range of hours in one day, like [12:00, 15:00), used to compare shifts
CREATE TYPE timerange AS RANGE (subtype = time);


-- companies we buy medicines and equipment from
CREATE TABLE Suppliers (
    SupplierID SERIAL PRIMARY KEY,
    SupplierName VARCHAR(100) NOT NULL UNIQUE,
    ContactNumber VARCHAR(20) NOT NULL,
    Email VARCHAR(100) UNIQUE,
    Address VARCHAR(255)
);


-- the FK for HeadDoctorID is added at the bottom, Doctors doesn't exist yet here
CREATE TABLE Departments (
    DepartmentID SERIAL PRIMARY KEY,
    DepartmentName VARCHAR(100) NOT NULL UNIQUE,
    Location VARCHAR(100) NOT NULL,
    HeadDoctorID INT UNIQUE   -- UNIQUE = one doctor can be head of one department only (1:1)
);


CREATE TABLE Doctors (
    DoctorID SERIAL PRIMARY KEY,
    FullName VARCHAR(100) NOT NULL,
    Specialization VARCHAR(100) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    ContactNumber VARCHAR(20) NOT NULL,
    ConsultationFee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    DepartmentID INT NOT NULL,
    IsActive BOOLEAN NOT NULL DEFAULT TRUE,   -- a doctor who leaves is set to FALSE, his history stays

    CHECK (ConsultationFee >= 0),
    -- needed so Departments can point to the pair (doctor, his department), see the bottom
    UNIQUE (DoctorID, DepartmentID),
    FOREIGN KEY (DepartmentID) REFERENCES Departments(DepartmentID)
        ON DELETE RESTRICT
);


CREATE TABLE Nurses (
    NurseID SERIAL PRIMARY KEY,
    FullName VARCHAR(100) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    ContactNumber VARCHAR(20) NOT NULL,
    DepartmentID INT NOT NULL,
    IsActive BOOLEAN NOT NULL DEFAULT TRUE,

    FOREIGN KEY (DepartmentID) REFERENCES Departments(DepartmentID)
        ON DELETE RESTRICT
);


-- the shifts each doctor works
-- one row = one shift, so a doctor can work Monday 12:00 to 15:00 AND Monday 17:00 to 18:00
CREATE TABLE DoctorSchedules (
    ScheduleID SERIAL PRIMARY KEY,
    DoctorID INT NOT NULL,
    DayOfWeek week_day NOT NULL,
    StartTime TIME NOT NULL,
    EndTime TIME NOT NULL,

    CHECK (EndTime > StartTime),
    -- two shifts of the same doctor on the same day can't overlap
    -- (12:00 to 15:00 and 15:00 to 16:00 is fine, 12:00 to 15:00 and 14:00 to 16:00 is not)
    EXCLUDE USING gist (
        DoctorID WITH =,
        DayOfWeek WITH =,
        timerange(StartTime, EndTime) WITH &&
    ),
    FOREIGN KEY (DoctorID) REFERENCES Doctors(DoctorID)
        ON DELETE CASCADE
);


CREATE TABLE Patients (
    PatientID SERIAL PRIMARY KEY,
    FullName VARCHAR(100) NOT NULL,
    DOB DATE NOT NULL,
    Gender gender_type NOT NULL,
    Address VARCHAR(255),
    ContactNumber VARCHAR(20) NOT NULL,
    InsuranceProvider VARCHAR(100),
    InsurancePolicyNumber VARCHAR(50),
    EmergencyContactName VARCHAR(100),
    EmergencyContactPhone VARCHAR(20),
    Allergies VARCHAR(255),

    UNIQUE (FullName, DOB, ContactNumber),   -- so the same patient can't be registered twice
    CHECK (DOB <= CURRENT_DATE)               -- birth date can't be in the future
);


-- medicines, equipment and supplies in stock
CREATE TABLE Inventory (
    ItemID SERIAL PRIMARY KEY,
    ItemName VARCHAR(100) NOT NULL UNIQUE,
    Category item_category NOT NULL,
    Quantity INT NOT NULL DEFAULT 0,
    ExpiryDate DATE,   -- null for equipment
    SupplierID INT,    -- null if donated or supplier unknown

    CHECK (Quantity >= 0),
    -- needed so Prescriptions can point to the pair (item, its category)
    UNIQUE (ItemID, Category),
    FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID)
        ON DELETE SET NULL
);


-- junction table: breaks the M:N between Patients and Doctors
CREATE TABLE Appointments (
    AppointmentID SERIAL PRIMARY KEY,
    PatientID INT NOT NULL,
    DoctorID INT NOT NULL,
    AppointmentDateTime TIMESTAMP NOT NULL,
    Status appointment_status NOT NULL DEFAULT 'Scheduled',
    Reason VARCHAR(255),

    UNIQUE (DoctorID, AppointmentDateTime),    -- a doctor can't be booked twice at the same time
    UNIQUE (PatientID, AppointmentDateTime),   -- same for the patient
    FOREIGN KEY (PatientID) REFERENCES Patients(PatientID)
        ON DELETE RESTRICT,
    FOREIGN KEY (DoctorID) REFERENCES Doctors(DoctorID)
        ON DELETE RESTRICT
);


-- what the doctor writes after the visit, one record per appointment
CREATE TABLE MedicalRecords (
    RecordID SERIAL PRIMARY KEY,
    AppointmentID INT NOT NULL UNIQUE,   -- UNIQUE makes it 1:1 with Appointments
    Diagnosis VARCHAR(255) NOT NULL,
    Treatment TEXT,
    Notes TEXT,
    DateRecorded TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (AppointmentID) REFERENCES Appointments(AppointmentID)
        ON DELETE RESTRICT
);


-- junction table: breaks the M:N between MedicalRecords and Inventory
CREATE TABLE Prescriptions (
    PrescriptionID SERIAL PRIMARY KEY,
    RecordID INT NOT NULL,
    ItemID INT NOT NULL,
    -- always 'Medicine': together with ItemID it must match a medicine in Inventory,
    -- so nobody can prescribe a wheelchair or a box of gloves
    ItemCategory item_category NOT NULL DEFAULT 'Medicine',
    Dosage VARCHAR(50) NOT NULL,      -- ex: 500 mg
    Frequency VARCHAR(50) NOT NULL,   -- ex: twice a day
    DurationDays INT NOT NULL,
    Instructions VARCHAR(255),

    UNIQUE (RecordID, ItemID),   -- same medicine can't be added twice to one visit
    CHECK (DurationDays > 0),
    CHECK (ItemCategory = 'Medicine'),
    FOREIGN KEY (RecordID) REFERENCES MedicalRecords(RecordID)
        ON DELETE CASCADE,
    FOREIGN KEY (ItemID, ItemCategory) REFERENCES Inventory(ItemID, Category)
        ON DELETE RESTRICT
);


-- NEW: rooms where patients stay, each room belongs to one department
CREATE TABLE Rooms (
    RoomID SERIAL PRIMARY KEY,
    RoomNumber VARCHAR(10) NOT NULL UNIQUE,   -- text, like '204' or 'ICU1' (we never do math on it)
    Floor INT NOT NULL,                       -- a real number, we sort and filter by it
    RoomType room_type NOT NULL,
    DepartmentID INT NOT NULL,

    CHECK (Floor >= 0),
    FOREIGN KEY (DepartmentID) REFERENCES Departments(DepartmentID)
        ON DELETE RESTRICT
);


-- NEW: the beds inside each room
-- we don't store "occupied" here, we get it from Admissions so it can never be out of date
CREATE TABLE Beds (
    BedID SERIAL PRIMARY KEY,
    RoomID INT NOT NULL,
    BedNumber VARCHAR(10) NOT NULL,   -- like 'A' or 'B'

    UNIQUE (RoomID, BedNumber),   -- no two "Bed A" in the same room
    FOREIGN KEY (RoomID) REFERENCES Rooms(RoomID)
        ON DELETE CASCADE
);


-- NEW: a patient staying in the hospital
-- junction between Patients and Beds (over time a patient uses many beds, a bed has many patients)
CREATE TABLE Admissions (
    AdmissionID SERIAL PRIMARY KEY,
    PatientID INT NOT NULL,
    BedID INT NOT NULL,
    DoctorID INT NOT NULL,   -- the doctor responsible for the stay
    AdmissionDate TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    DischargeDate TIMESTAMP,   -- NULL = the patient is still in the hospital
    Reason VARCHAR(255) NOT NULL,

    CHECK (DischargeDate IS NULL OR DischargeDate > AdmissionDate),
    FOREIGN KEY (PatientID) REFERENCES Patients(PatientID)
        ON DELETE RESTRICT,
    FOREIGN KEY (BedID) REFERENCES Beds(BedID)
        ON DELETE RESTRICT,
    FOREIGN KEY (DoctorID) REFERENCES Doctors(DoctorID)
        ON DELETE RESTRICT
);

-- a bed can only have one patient at a time (only rows with no discharge date count)
CREATE UNIQUE INDEX one_patient_per_bed ON Admissions (BedID) WHERE DischargeDate IS NULL;
-- and a patient can only be admitted once at a time
CREATE UNIQUE INDEX one_stay_per_patient ON Admissions (PatientID) WHERE DischargeDate IS NULL;


-- Doctors exists now, so we can add the head doctor FK (circular reference)
-- it's a composite FK: the pair (HeadDoctorID, DepartmentID) must exist in Doctors as (DoctorID, DepartmentID)
-- so the head of Cardiology must be a doctor who works in Cardiology
-- if the head is deleted, only HeadDoctorID becomes NULL (not DepartmentID)
ALTER TABLE Departments
ADD FOREIGN KEY (HeadDoctorID, DepartmentID) REFERENCES Doctors(DoctorID, DepartmentID)
    ON DELETE SET NULL (HeadDoctorID);
