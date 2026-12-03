-- Hospital Management System (Project 2, version 2)
-- sample data
-- run 01_create_tables.sql first

-- we used CURRENT_DATE for appointment and expiry dates so the
-- "upcoming" and "expiring soon" queries still work on presentation day


-- 1. suppliers
-- Phoenicia Equipment has no items, we use it for the DELETE example
INSERT INTO Suppliers (SupplierName, ContactNumber, Email, Address) VALUES
('MedPharma Lebanon', '+961 1 345 678', 'orders@medpharma.lb', 'Hamra, Beirut'),
('Cedar Medical Supplies', '+961 1 456 789', 'sales@cedarmed.lb', 'Dekwaneh, Beirut'),
('Beirut Pharma Distributors', '+961 1 567 890', 'info@bpd.lb', 'Achrafieh, Beirut'),
('Gulf Health Trading', '+961 7 123 456', 'contact@gulfhealth.com', 'Saida'),
('Phoenicia Equipment', '+961 7 654 321', NULL, 'Tyre');


-- 2. departments
-- no heads yet, we set them after adding the doctors
-- Radiology is new: no doctors, no nurses, no head (good for LEFT JOIN)
INSERT INTO Departments (DepartmentName, Location) VALUES
('Cardiology', 'Floor 2, Block A'),
('Neurology', 'Floor 3, Block A'),
('Pediatrics', 'Floor 1, Block B'),
('Orthopedics', 'Floor 2, Block B'),
('Dermatology', 'Floor 4, Block A'),
('Radiology', 'Ground Floor, Block C');


-- 3. doctors
INSERT INTO Doctors (FullName, Specialization, Email, ContactNumber, ConsultationFee, DepartmentID) VALUES
('Karim Haddad', 'Cardiologist', 'k.haddad@hospital.lb', '+961 3 112 233', 80.00, 1),
('Rana Khalil', 'Cardiologist', 'r.khalil@hospital.lb', '+961 3 223 344', 70.00, 1),
('Ahmad Saleh', 'Neurologist', 'a.saleh@hospital.lb', '+961 3 334 455', 90.00, 2),
('Lina Mansour', 'Neurologist', 'l.mansour@hospital.lb', '+961 70 445 566', 85.00, 2),
('Hiba Fares', 'Pediatrician', 'h.fares@hospital.lb', '+961 70 556 677', 50.00, 3),
('Omar Nasser', 'Pediatrician', 'o.nasser@hospital.lb', '+961 71 667 788', 55.00, 3),
('Samir Aoun', 'Orthopedic Surgeon', 's.aoun@hospital.lb', '+961 71 778 899', 100.00, 4),
('Maya Chahine', 'Orthopedic Surgeon', 'm.chahine@hospital.lb', '+961 76 889 900', 95.00, 4),
('Nour Itani', 'Dermatologist', 'n.itani@hospital.lb', '+961 76 990 011', 60.00, 5),
('Fadi Rizk', 'Dermatologist', 'f.rizk@hospital.lb', '+961 81 101 112', 65.00, 5);


-- now set the head of each department
UPDATE Departments SET HeadDoctorID = 1 WHERE DepartmentID = 1;
UPDATE Departments SET HeadDoctorID = 3 WHERE DepartmentID = 2;
UPDATE Departments SET HeadDoctorID = 5 WHERE DepartmentID = 3;
UPDATE Departments SET HeadDoctorID = 7 WHERE DepartmentID = 4;
UPDATE Departments SET HeadDoctorID = 9 WHERE DepartmentID = 5;


-- 4. nurses
INSERT INTO Nurses (FullName, Email, ContactNumber, DepartmentID) VALUES
('Rasha Hamdan', 'r.hamdan@hospital.lb', '+961 3 121 212', 1),
('Ghada Younes', 'g.younes@hospital.lb', '+961 3 232 323', 1),
('Dana Bazzi', 'd.bazzi@hospital.lb', '+961 70 343 434', 2),
('Ali Sharara', 'a.sharara@hospital.lb', '+961 70 454 545', 2),
('Hala Mrad', 'h.mrad@hospital.lb', '+961 71 565 656', 3),
('Rola Ghandour', 'r.ghandour@hospital.lb', '+961 71 676 767', 3),
('Tarek Zaher', 't.zaher@hospital.lb', '+961 76 787 878', 4),
('Nadine Fakih', 'n.fakih@hospital.lb', '+961 81 898 989', 5);


-- 5. doctor schedules
-- one row per shift, some doctors work two shifts on the same day
-- (Karim Haddad on Monday: 12:00 to 15:00 and 17:00 to 18:00)
INSERT INTO DoctorSchedules (DoctorID, DayOfWeek, StartTime, EndTime) VALUES
(1, 'Monday', '12:00', '15:00'),
(1, 'Monday', '17:00', '18:00'),
(1, 'Wednesday', '08:00', '14:00'),
(1, 'Friday', '08:00', '12:00'),
(2, 'Tuesday', '09:00', '13:00'),
(2, 'Tuesday', '15:00', '18:00'),
(2, 'Thursday', '09:00', '15:00'),
(3, 'Monday', '10:00', '16:00'),
(3, 'Thursday', '10:00', '13:00'),
(3, 'Thursday', '16:00', '19:00'),
(4, 'Tuesday', '08:00', '13:00'),
(4, 'Wednesday', '08:00', '13:00'),
(5, 'Monday', '08:00', '14:00'),
(5, 'Tuesday', '08:00', '14:00'),
(5, 'Saturday', '09:00', '12:00'),
(6, 'Wednesday', '09:00', '15:00'),
(6, 'Friday', '09:00', '15:00'),
(7, 'Monday', '09:00', '13:00'),
(7, 'Monday', '15:00', '17:00'),
(7, 'Thursday', '09:00', '17:00'),
(8, 'Tuesday', '10:00', '16:00'),
(8, 'Friday', '10:00', '16:00'),
(9, 'Wednesday', '11:00', '17:00'),
(9, 'Saturday', '09:00', '13:00'),
(10, 'Thursday', '12:00', '18:00');


-- 6. patients
-- Mariam Kanaan never booked anything (we need her for the LEFT JOIN query)
INSERT INTO Patients (FullName, DOB, Gender, Address, ContactNumber, InsuranceProvider, InsurancePolicyNumber, EmergencyContactName, EmergencyContactPhone, Allergies) VALUES
('Ali Hamdan', '1985-03-12', 'Male', 'Tyre', '+961 3 300 101', 'AXA Middle East', 'AXA-55120', 'Zahraa Hamdan', '+961 3 300 102', 'Penicillin'),
('Fatima Zein', '1990-07-25', 'Female', 'Beirut', '+961 70 300 201', 'Bankers Assurance', 'BNK-88231', 'Hussein Zein', '+961 70 300 202', NULL),
('Hassan Moussa', '1972-11-02', 'Male', 'Saida', '+961 71 300 301', NULL, NULL, 'Amal Moussa', '+961 71 300 302', NULL),
('Zeinab Khatib', '2015-05-18', 'Female', 'Tyre', '+961 76 300 401', 'Allianz SNA', 'ALZ-10293', 'Mona Khatib', '+961 76 300 402', NULL),
('Mahmoud Ibrahim', '1960-01-30', 'Male', 'Nabatieh', '+961 3 300 501', 'Allianz SNA', 'ALZ-20481', 'Khaled Ibrahim', '+961 3 300 502', 'Aspirin'),
('Layla Sabbagh', '1998-09-14', 'Female', 'Beirut', '+961 70 300 601', NULL, NULL, NULL, NULL, NULL),
('Youssef Khoury', '2018-02-08', 'Male', 'Jounieh', '+961 71 300 701', 'Bankers Assurance', 'BNK-99102', 'Elie Khoury', '+961 71 300 702', 'Peanuts'),
('Rima Daher', '1982-12-01', 'Female', 'Tyre', '+961 76 300 801', 'AXA Middle East', 'AXA-66342', 'Walid Daher', '+961 76 300 802', NULL),
('Bilal Srour', '1995-04-22', 'Male', 'Saida', '+961 3 300 901', NULL, NULL, 'Nada Srour', '+961 3 300 902', NULL),
('Sara Hijazi', '2001-06-30', 'Female', 'Beirut', '+961 70 301 001', 'MedNet', 'MDN-30044', 'Rami Hijazi', '+961 70 301 002', 'Latex'),
('Jad Abi Nader', '1988-08-08', 'Male', 'Byblos', '+961 71 301 101', 'MedNet', 'MDN-40581', NULL, NULL, NULL),
('Mariam Kanaan', '1975-10-10', 'Female', 'Nabatieh', '+961 76 301 201', NULL, NULL, 'Ahmad Kanaan', '+961 76 301 202', NULL);


-- 7. inventory
-- some rows are on purpose for our queries:
-- Ibuprofen and Levetiracetam expire soon, Metoprolol and Salbutamol are low, Cetirizine is 0
-- Omeprazole and the Wheelchair are donated (no supplier)
-- Levetiracetam and Omeprazole are never prescribed
INSERT INTO Inventory (ItemName, Category, Quantity, ExpiryDate, SupplierID) VALUES
('Amoxicillin 500 mg', 'Medicine', 200, CURRENT_DATE + INTERVAL '8 months', 1),
('Paracetamol 500 mg', 'Medicine', 500, CURRENT_DATE + INTERVAL '12 months', 1),
('Ibuprofen 400 mg', 'Medicine', 300, CURRENT_DATE + INTERVAL '20 days', 3),
('Aspirin 100 mg', 'Medicine', 150, CURRENT_DATE + INTERVAL '10 months', 3),
('Atorvastatin 20 mg', 'Medicine', 120, CURRENT_DATE + INTERVAL '14 months', 2),
('Metoprolol 50 mg', 'Medicine', 8, CURRENT_DATE + INTERVAL '6 months', 2),
('Levetiracetam 500 mg', 'Medicine', 60, CURRENT_DATE + INTERVAL '25 days', 4),
('Hydrocortisone Cream 1%', 'Medicine', 40, CURRENT_DATE + INTERVAL '9 months', 4),
('Salbutamol Inhaler', 'Medicine', 5, CURRENT_DATE + INTERVAL '4 months', 1),
('Omeprazole 20 mg', 'Medicine', 90, CURRENT_DATE + INTERVAL '11 months', NULL),
('Cetirizine 10 mg', 'Medicine', 0, CURRENT_DATE + INTERVAL '7 months', 3),
('Blood Pressure Monitor', 'Equipment', 15, NULL, 2),
('Wheelchair', 'Equipment', 10, NULL, NULL),
('Surgical Gloves (box)', 'Supply', 300, CURRENT_DATE + INTERVAL '2 years', 2),
('Syringes 5 ml', 'Supply', 1000, CURRENT_DATE + INTERVAL '3 years', 1);


-- 8. appointments
-- CURRENT_DATE - 60 + TIME '09:00' = 60 days ago at 9 AM
-- past ones are Completed / Cancelled / NoShow, future ones are Scheduled
-- Karim Haddad gets the most appointments
-- Ali, Fatima and Bilal really visited 2 doctors (for the GROUP BY + HAVING query)
INSERT INTO Appointments (PatientID, DoctorID, AppointmentDateTime, Status, Reason) VALUES
(1, 1, CURRENT_DATE - 60 + TIME '09:00', 'Completed', 'Chest pain'),
(1, 1, CURRENT_DATE - 20 + TIME '10:00', 'Completed', 'Follow up'),
(1, 3, CURRENT_DATE - 15 + TIME '11:00', 'Completed', 'Frequent headaches'),
(2, 9, CURRENT_DATE - 45 + TIME '12:00', 'Completed', 'Skin rash'),
(2, 1, CURRENT_DATE - 10 + TIME '09:30', 'Completed', 'Palpitations'),
(3, 7, CURRENT_DATE - 40 + TIME '10:00', 'Completed', 'Knee pain'),
(3, 7, CURRENT_DATE + 5 + TIME '10:00', 'Scheduled', 'Knee follow up'),
(4, 5, CURRENT_DATE - 25 + TIME '09:00', 'Completed', 'Fever and cough'),
(4, 5, CURRENT_DATE - 5 + TIME '09:00', 'NoShow', 'Checkup'),
(5, 1, CURRENT_DATE - 30 + TIME '11:00', 'Completed', 'High blood pressure'),
(5, 2, CURRENT_DATE + 3 + TIME '10:30', 'Scheduled', 'Cholesterol check'),
(6, 9, CURRENT_DATE - 12 + TIME '14:00', 'Cancelled', 'Acne consultation'),
(6, 10, CURRENT_DATE + 7 + TIME '13:00', 'Scheduled', 'Acne consultation'),
(7, 6, CURRENT_DATE - 8 + TIME '10:00', 'Completed', 'Breathing problems'),
(8, 4, CURRENT_DATE - 18 + TIME '12:00', 'Completed', 'Migraine'),
(8, 3, CURRENT_DATE + 10 + TIME '11:00', 'Scheduled', 'Migraine follow up'),
(9, 8, CURRENT_DATE - 3 + TIME '15:00', 'Completed', 'Back pain'),
(10, 1, CURRENT_DATE + 2 + TIME '09:00', 'Scheduled', 'Routine heart checkup'),
(11, 1, CURRENT_DATE + 14 + TIME '10:00', 'Scheduled', 'Shortness of breath'),
(11, 7, CURRENT_DATE - 50 + TIME '13:00', 'Cancelled', 'Shoulder pain'),
(9, 1, CURRENT_DATE - 2 + TIME '11:30', 'Completed', 'Walk in, chest tightness');


-- 9. medical records
-- only Completed appointments have a record
-- record 2 and record 12 have no medicine
INSERT INTO MedicalRecords (AppointmentID, Diagnosis, Treatment, Notes, DateRecorded) VALUES
(1, 'Stable angina', 'Medication and lifestyle changes', 'Advised to reduce salt and walk daily', CURRENT_DATE - 60 + TIME '09:30'),
(2, 'Stable angina, improving', 'Continue same medication', NULL, CURRENT_DATE - 20 + TIME '10:30'),
(3, 'Tension headache', 'Pain relief and rest', 'Patient reports stress at work', CURRENT_DATE - 15 + TIME '11:30'),
(4, 'Contact dermatitis', 'Topical cream and antihistamine', NULL, CURRENT_DATE - 45 + TIME '12:30'),
(5, 'Atrial fibrillation', 'Beta blocker started', 'ECG done, follow up in one month', CURRENT_DATE - 10 + TIME '10:00'),
(6, 'Knee ligament strain', 'Physiotherapy and pain relief', NULL, CURRENT_DATE - 40 + TIME '10:30'),
(8, 'Upper respiratory infection', 'Antibiotics and fever control', NULL, CURRENT_DATE - 25 + TIME '09:30'),
(10, 'Hypertension', 'Blood pressure medication', 'Patient is allergic to aspirin', CURRENT_DATE - 30 + TIME '11:30'),
(14, 'Mild asthma', 'Inhaler when needed', NULL, CURRENT_DATE - 8 + TIME '10:30'),
(15, 'Migraine', 'Pain relief, avoid triggers', NULL, CURRENT_DATE - 18 + TIME '12:30'),
(17, 'Lower back muscle strain', 'Pain relief and rest', NULL, CURRENT_DATE - 3 + TIME '15:30'),
(21, 'Chest tightness, ECG normal', 'No medication, come back if it repeats', 'Walk in patient', CURRENT_DATE - 2 + TIME '12:00');


-- 10. prescriptions
-- we checked allergies: Ali (penicillin) and Mahmoud (aspirin) don't get those
INSERT INTO Prescriptions (RecordID, ItemID, Dosage, Frequency, DurationDays, Instructions) VALUES
(1, 4, '100 mg', 'Once a day', 90, 'After breakfast'),
(1, 5, '20 mg', 'Once a day', 90, 'At night'),
(3, 2, '500 mg', 'Every 6 hours', 5, 'Only when needed'),
(4, 8, 'Thin layer', 'Twice a day', 7, 'On the affected area only'),
(4, 11, '10 mg', 'Once a day', 7, NULL),
(5, 6, '50 mg', 'Twice a day', 30, NULL),
(5, 4, '100 mg', 'Once a day', 30, 'After food'),
(6, 3, '400 mg', 'Three times a day', 7, 'After meals'),
(7, 1, '250 mg', 'Three times a day', 7, 'Finish the full course'),
(7, 2, '250 mg', 'Every 6 hours', 5, 'Only if fever'),
(8, 6, '50 mg', 'Once a day', 30, NULL),
(9, 9, '2 puffs', 'When needed', 30, NULL),
(10, 3, '400 mg', 'When needed', 5, 'Max 3 a day'),
(11, 3, '400 mg', 'Twice a day', 5, 'After meals'),
(11, 2, '500 mg', 'When needed', 5, NULL);


-- 11. rooms (NEW)
-- Dermatology and Radiology have no rooms, they don't keep patients overnight
INSERT INTO Rooms (RoomNumber, Floor, RoomType, DepartmentID) VALUES
('201', 2, 'Private', 1),
('202', 2, 'Ward', 1),
('ICU1', 2, 'ICU', 1),
('301', 3, 'Ward', 2),
('101', 1, 'Ward', 3),
('102', 1, 'Private', 3),
('205', 2, 'Ward', 4);


-- 12. beds (NEW)
INSERT INTO Beds (RoomID, BedNumber) VALUES
(1, 'A'),
(2, 'A'), (2, 'B'), (2, 'C'),
(3, 'A'), (3, 'B'),
(4, 'A'), (4, 'B'),
(5, 'A'), (5, 'B'), (5, 'C'),
(6, 'A'),
(7, 'A'), (7, 'B');


-- 13. admissions (NEW)
-- 2 patients already went home, 3 are still in the hospital (DischargeDate is NULL)
INSERT INTO Admissions (PatientID, BedID, DoctorID, AdmissionDate, DischargeDate, Reason) VALUES
(5, 2, 1, CURRENT_DATE - 32 + TIME '14:00', CURRENT_DATE - 28 + TIME '11:00', 'Very high blood pressure'),
(4, 9, 5, CURRENT_DATE - 26 + TIME '20:00', CURRENT_DATE - 23 + TIME '10:00', 'Chest infection'),
(3, 13, 7, CURRENT_DATE - 6 + TIME '09:00', NULL, 'Recovery after knee surgery'),
(1, 5, 1, CURRENT_DATE - 1 + TIME '22:00', NULL, 'Chest pain, under observation'),
(7, 10, 6, CURRENT_DATE - 3 + TIME '18:00', NULL, 'Asthma attack');

