import { z } from "zod";
import { emailSchema } from "../../common/schemas";

export const roleSchema = z.enum([
  "Admin",
  "Doctor",
  "Nurse",
  "Receptionist",
  "Pharmacist",
]);

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters.")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes."
  );

const staffIdSchema = z
  .number()
  .int()
  .positive()
  .max(2147483647)
  .nullable()
  .default(null);

export const registerSchema = z
  .object({
    email: emailSchema.transform((email) => email.toLowerCase()),
    password: passwordSchema,
    role: roleSchema,
    doctorId: staffIdSchema,
    nurseId: staffIdSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.role === "Doctor") {
      if (data.doctorId === null || data.nurseId !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["doctorId"],
          message: "Doctor accounts require a doctorId and no nurseId.",
        });
      }
    } else if (data.role === "Nurse") {
      if (data.nurseId === null || data.doctorId !== null) {
        ctx.addIssue({
          code: "custom",
          path: ["nurseId"],
          message: "Nurse accounts require a nurseId and no doctorId.",
        });
      }
    } else if (data.doctorId !== null || data.nurseId !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["role"],
        message: "This role cannot be linked to a doctor or nurse.",
      });
    }
  });

export const loginSchema = z
  .object({
    email: emailSchema.transform((email) => email.toLowerCase()),
    password: z
      .string()
      .min(1, "Password is required.")
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must not exceed 72 bytes."
      ),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
