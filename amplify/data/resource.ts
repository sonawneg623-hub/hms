import { a, defineData, type ClientSchema } from "@aws-amplify/backend";

// DynamoDB tables are created automatically from these models.
const schema = a
  .schema({
    Patient: a.model({
      fullName: a.string().required(),
      age: a.integer(),
      gender: a.enum(["FEMALE", "MALE", "OTHER"]),
      phone: a.string(),
      address: a.string(),
      notes: a.string(),
      appointments: a.hasMany("Appointment", "patientId"),
    }),
    Doctor: a.model({
      fullName: a.string().required(),
      department: a.string().required(),
      phone: a.string(),
      appointments: a.hasMany("Appointment", "doctorId"),
    }),
    Appointment: a.model({
      patientId: a.id().required(),
      doctorId: a.id().required(),
      patient: a.belongsTo("Patient", "patientId"),
      doctor: a.belongsTo("Doctor", "doctorId"),
      scheduledAt: a.datetime().required(),
      reason: a.string(),
      status: a.enum(["BOOKED", "COMPLETED", "CANCELLED"]),
    }),
    Bed: a.model({
      ward: a.string().required(),
      bedNumber: a.string().required(),
      occupied: a.boolean().default(false),
      patientName: a.string(),
    }),
  })
  .authorization((allow) => [
    allow.group("ADMIN"),
    allow.group("DOCTOR"),
    allow.group("RECEPTION"),
  ]);

export type Schema = ClientSchema<typeof schema>;
export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: "userPool" },
});
