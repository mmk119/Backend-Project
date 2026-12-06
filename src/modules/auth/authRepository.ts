import { pool } from "../../db/database";

export type UserRole =
  | "Admin"
  | "Doctor"
  | "Nurse"
  | "Receptionist"
  | "Pharmacist";

export interface UserRow {
  id: number;
  email: string;
  role: UserRole;
  doctorId: number | null;
  nurseId: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface UserWithPassword extends UserRow {
  passwordHash: string;
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  role: UserRole;
  doctorId: number | null;
  nurseId: number | null;
}

// Public user fields without the password hash
const fields = `
  UserID AS "id",
  Email AS "email",
  Role AS "role",
  DoctorID AS "doctorId",
  NurseID AS "nurseId",
  IsActive AS "isActive",
  CreatedAt AS "createdAt"
`;

export const authRepository = {
  async findById(id: number): Promise<UserRow | null> {
    const { rows } = await pool.query<UserRow>(
      `SELECT ${fields}
       FROM Users
       WHERE UserID = $1`,
      [id]
    );

    return rows[0] ?? null;
  },

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const { rows } = await pool.query<UserWithPassword>(
      `SELECT ${fields},
              PasswordHash AS "passwordHash"
       FROM Users
       WHERE Email = $1`,
      [email]
    );

    return rows[0] ?? null;
  },

  async create(input: CreateUserInput): Promise<UserRow> {
    const { rows } = await pool.query<UserRow>(
      `INSERT INTO Users (
         Email,
         PasswordHash,
         Role,
         DoctorID,
         NurseID
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${fields}`,
      [
        input.email,
        input.passwordHash,
        input.role,
        input.doctorId,
        input.nurseId,
      ]
    );

    return rows[0];
  },
};
