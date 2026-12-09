import { Router } from "express";
import { admissionRoutes } from "./modules/admissions/admissionRoutes";
import { appointmentRoutes } from "./modules/appointments/appointmentRoutes";
import { patientRoutes } from "./modules/patients/patientRoutes";
import { authRoutes } from "./modules/auth/authRoutes";
import { departmentRoutes } from "./modules/departments/departmentRoutes";
import { doctorRoutes } from "./modules/doctors/doctorRoutes";
import { scheduleRoutes } from "./modules/doctor-schedules/scheduleRoutes";
import { medicalRecordRoutes } from "./modules/medical-records/medicalRecordRoutes";
import { prescriptionRoutes } from "./modules/prescriptions/prescriptionRoutes";
import { inventoryRoutes } from "./modules/inventory/inventoryRoutes";
export const routes: Router = Router();

// each module router is mounted here, for example:
// routes.use('/patients', patientRoutes)
routes.use("/patients", patientRoutes);
routes.use("/appointments", appointmentRoutes);
routes.use("/auth", authRoutes);
routes.use("/admissions", admissionRoutes);
routes.use("/departments", departmentRoutes);
routes.use("/doctors", doctorRoutes);
routes.use("/doctor-schedules", scheduleRoutes);
routes.use("/medical-records", medicalRecordRoutes);
routes.use("/prescriptions", prescriptionRoutes);
routes.use("/inventory", inventoryRoutes);
