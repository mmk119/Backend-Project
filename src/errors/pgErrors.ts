import { DatabaseError } from "pg";
import { HttpError } from "./HttpError";

// Unique constraint messages
const uniqueMessages: Record<string, string> = {
  users_email_key: "This email is already registered.",
  users_doctorid_key: "This doctor already has an account.",
  users_nurseid_key: "This nurse already has an account.",

  doctors_email_key: "Doctor email already exists.",
  nurses_email_key: "Nurse email already exists.",

  departments_departmentname_key: "Department already exists.",
  departments_headdoctorid_key: "Doctor is already a department head.",

  patients_fullname_dob_contactnumber_key: "Patient already exists.",

  appointments_doctorid_appointmentdatetime_key:
    "Doctor already has an appointment at this time.",

  appointments_patientid_appointmentdatetime_key:
    "Patient already has an appointment at this time.",

  medicalrecords_appointmentid_key: "Medical record already exists.",

  prescriptions_recordid_itemid_key: "Medicine already prescribed.",

  suppliers_email_key: "Supplier email already exists.",
  suppliers_suppliername_key: "Supplier name already exists.",

  inventory_itemname_key: "Inventory item already exists.",

  rooms_roomnumber_key: "Room number already exists.",
  beds_roomid_bednumber_key: "Bed number already exists in this room.",

  one_patient_per_bed: "Bed is already occupied.",
  one_stay_per_patient: "Patient is already admitted.",
};

// Check constraint messages
const checkMessages: Record<string, string> = {
  doctors_consultationfee_check: "Fee cannot be negative.",

  doctorschedules_check: "End time must be after start time.",

  patients_dob_check: "Date of birth cannot be in the future.",

  prescriptions_durationdays_check: "Duration must be at least one day.",

  prescriptions_itemcategory_check: "Only medicines can be prescribed.",

  admissions_check: "Discharge date must be after admission date.",

  users_check: "Invalid role or linked staff member.",

  inventory_quantity_check: "Inventory quantity cannot be negative.",

  rooms_floor_check: "Invalid room floor.",
};

const foreignKeyEntities: ReadonlyMap<string, string> = new Map([
  ["departments_headdoctorid_departmentid_fkey", "Doctor"],
  ["doctors_departmentid_fkey", "Department"],
  ["nurses_departmentid_fkey", "Department"],
  ["doctorschedules_doctorid_fkey", "Doctor"],
  ["inventory_supplierid_fkey", "Supplier"],
  ["appointments_doctorid_fkey", "Doctor"],
  ["appointments_patientid_fkey", "Patient"],
  ["medicalrecords_appointmentid_fkey", "Appointment"],
  ["prescriptions_itemid_itemcategory_fkey", "Medicine"],
  ["prescriptions_recordid_fkey", "Medical record"],
  ["rooms_departmentid_fkey", "Department"],
  ["beds_roomid_fkey", "Room"],
  ["admissions_bedid_fkey", "Bed"],
  ["admissions_doctorid_fkey", "Doctor"],
  ["admissions_patientid_fkey", "Patient"],
  ["users_doctorid_fkey", "Doctor"],
  ["users_nurseid_fkey", "Nurse"],
  ["fk_refresh_token_user", "User"],
]);

function lookupMessage(
  messages: Record<string, string>,
  constraint: string
): string | undefined {
  return Object.prototype.hasOwnProperty.call(messages, constraint)
    ? messages[constraint]
    : undefined;
}

function handleForeignKey(error: DatabaseError): HttpError {
  const constraint = error.constraint ?? "";
  const isReferenced = error.detail?.includes("is still referenced");

  // Composite constraints require domain-specific messages.
  if (constraint === "departments_headdoctorid_departmentid_fkey") {
    return new HttpError(
      409,
      isReferenced
        ? "Cannot move a head doctor to another department. Remove the head doctor assignment first."
        : "Head doctor must work in this department."
    );
  }

  if (isReferenced) {
    return new HttpError(409, "This record is used by other records.");
  }

  if (constraint === "prescriptions_itemid_itemcategory_fkey") {
    return new HttpError(
      409,
      "Only medicines from the inventory can be prescribed."
    );
  }

  if (error.detail?.includes("is not present")) {
    const entity = foreignKeyEntities.get(constraint);

    return new HttpError(
      404,
      entity ? `${entity} not found.` : "Related record not found."
    );
  }

  return new HttpError(409, "Related record conflict.");
}

// Convert database errors to HTTP errors
export function fromDatabaseError(error: unknown): HttpError | null {
  if (!(error instanceof DatabaseError)) {
    return null;
  }

  const constraint = error.constraint ?? "";

  switch (error.code) {
    case "23505":
      return new HttpError(
        409,
        lookupMessage(uniqueMessages, constraint) ?? "Record already exists."
      );

    case "23503":
      return handleForeignKey(error);

    case "23514":
      return new HttpError(400, lookupMessage(checkMessages, constraint) ?? "Invalid value.");

    case "23P01":
      if (constraint === "doctorschedules_doctorid_dayofweek_timerange_excl") {
        return new HttpError(409, "Doctor schedules cannot overlap.");
      }

      return new HttpError(409, "Records cannot overlap.");

    case "23502":
      return new HttpError(400, "Required field is missing.");

    case "22P02":
    case "22007":
    case "22008":
      return new HttpError(400, "Invalid data format.");

    case "22001":
      return new HttpError(400, "Value is too long.");

    case "22003":
      return new HttpError(400, "Number is out of range.");

    default:
      return null;
  }
}
