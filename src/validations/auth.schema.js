import { z } from "zod";

// WHAT: Input contracts (DTOs) for signup and login.
// WHY: Never trust the client - trim, lowercase, and length-limit before any DB work.

const NAME_MIN = 2;
const NAME_MAX = 100;
const EMAIL_MAX = 254;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 72; // bcrypt ignores bytes after 72, so we reject longer passwords.

const emailField = z.string().trim().toLowerCase().email("Invalid email address").max(EMAIL_MAX);

export const signupSchema = z.object({
  fullName: z.string().trim().min(NAME_MIN, "Full name must be at least 2 characters").max(NAME_MAX),
  email: emailField,
  password: z.string().min(PASSWORD_MIN, "Password must be at least 6 characters").max(PASSWORD_MAX)
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required").max(PASSWORD_MAX)
});
