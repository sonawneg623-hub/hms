import { defineAuth } from "@aws-amplify/backend";

// Staff sign in with email + password. Groups control what each role can do.
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ["ADMIN", "DOCTOR", "RECEPTION"],
});
