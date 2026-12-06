import { Router } from "express";
import { admissionRoutes } from "./modules/admissions/admissionRoutes";
import { appointmentRoutes } from "./modules/appointments/appointmentRoutes";
import { patientRoutes } from "./modules/patients/patientRoutes";
import { authRoutes } from "./modules/auth/authRoutes";
export const routes: Router = Router();

// each module router is mounted here, for example:
// routes.use('/patients', patientRoutes)
routes.use("/patients", patientRoutes);
routes.use("/appointments", appointmentRoutes);
routes.use("/auth", authRoutes);
routes.use("/admissions", admissionRoutes);
