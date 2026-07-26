import { config } from "dotenv";

config({ path: "../../.env", quiet: true });

type NodeEnv = "development" | "test" | "production";
type CookieSameSite = "lax" | "strict" | "none";
type EmailProvider = "resend";

export type AppEnv = {
  NODE_ENV: NodeEnv;
  VITE_APP_NAME: string;
  VITE_FRONTEND_URL: string;
  VITE_BACKEND_URL: string;
  PORT: number;
  DATABASE_URL: string;
  ACCESS_TOKEN_SECRET: string;
  ACCESS_TOKEN_EXPIRES_IN: string;
  REFRESH_TOKEN_EXPIRES_IN_DAYS: number;
  COOKIE_DOMAIN: string;
  COOKIE_SECURE: boolean;
  COOKIE_SAME_SITE: CookieSameSite;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_CALLBACK_URL: string;
  EMAIL_PROVIDER: EmailProvider;
  EMAIL_FROM: string;
  RESEND_API_KEY: string;
  VERIFICATION_CODE_EXPIRES_IN_MINUTES: number;
  VERIFICATION_CODE_MAX_ATTEMPTS: number;
  VERIFICATION_CODE_RESEND_DELAY_SECONDS: number;
};

type ValidationResult = {
  env: AppEnv | null;
  errors: string[];
  warnings: string[];
};

const rawEnv = process.env;

function readString(key: keyof AppEnv, errors: string[]): string {
  const value = rawEnv[key]?.trim() ?? "";

  if (!value) {
    errors.push(`${key} is required.`);
  }

  return value;
}

function readOptionalString(key: keyof AppEnv): string {
  return rawEnv[key]?.trim() ?? "";
}

function readUrl(key: keyof AppEnv, errors: string[]): string {
  const value = readString(key, errors);

  if (value) {
    try {
      new URL(value);
    } catch {
      errors.push(`${key} must be a valid URL.`);
    }
  }

  return value;
}

function readPostgresUrl(key: keyof AppEnv, errors: string[]): string {
  const value = readUrl(key, errors);

  if (value && !value.startsWith("postgresql://") && !value.startsWith("postgres://")) {
    errors.push(`${key} must start with postgresql:// or postgres://.`);
  }

  return value;
}

function readNumber(key: keyof AppEnv, errors: string[], min = 0): number {
  const value = readString(key, errors);
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < min) {
    errors.push(`${key} must be an integer greater than or equal to ${min}.`);
  }

  return parsed;
}

function readBoolean(key: keyof AppEnv, errors: string[]): boolean {
  const value = readString(key, errors).toLowerCase();

  if (value !== "true" && value !== "false") {
    errors.push(`${key} must be true or false.`);
  }

  return value === "true";
}

function readEnum<T extends string>(
  key: keyof AppEnv,
  allowedValues: readonly T[],
  errors: string[]
): T {
  const value = readString(key, errors).toLowerCase();

  if (!allowedValues.includes(value as T)) {
    errors.push(`${key} must be one of: ${allowedValues.join(", ")}.`);
  }

  return value as T;
}

function warnIfPlaceholder(key: keyof AppEnv, value: string, warnings: string[]): void {
  const normalizedValue = value.toLowerCase();

  if (
    normalizedValue.includes("replace-with") ||
    normalizedValue.includes("yourdomain.com") ||
    normalizedValue.includes("my application")
  ) {
    warnings.push(`${key} still looks like a placeholder value.`);
  }
}

export function validateEnv(): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const env: AppEnv = {
    NODE_ENV: readEnum("NODE_ENV", ["development", "test", "production"], errors),
    VITE_APP_NAME: readString("VITE_APP_NAME", errors),
    VITE_FRONTEND_URL: readUrl("VITE_FRONTEND_URL", errors),
    VITE_BACKEND_URL: readUrl("VITE_BACKEND_URL", errors),
    PORT: readNumber("PORT", errors, 1),
    DATABASE_URL: readPostgresUrl("DATABASE_URL", errors),
    ACCESS_TOKEN_SECRET: readString("ACCESS_TOKEN_SECRET", errors),
    ACCESS_TOKEN_EXPIRES_IN: readString("ACCESS_TOKEN_EXPIRES_IN", errors),
    REFRESH_TOKEN_EXPIRES_IN_DAYS: readNumber("REFRESH_TOKEN_EXPIRES_IN_DAYS", errors, 1),
    COOKIE_DOMAIN: readOptionalString("COOKIE_DOMAIN"),
    COOKIE_SECURE: readBoolean("COOKIE_SECURE", errors),
    COOKIE_SAME_SITE: readEnum("COOKIE_SAME_SITE", ["lax", "strict", "none"], errors),
    GOOGLE_CLIENT_ID: readOptionalString("GOOGLE_CLIENT_ID"),
    GOOGLE_CLIENT_SECRET: readOptionalString("GOOGLE_CLIENT_SECRET"),
    GOOGLE_CALLBACK_URL: readOptionalString("GOOGLE_CALLBACK_URL"),
    EMAIL_PROVIDER: readEnum("EMAIL_PROVIDER", ["resend"], errors),
    EMAIL_FROM: readOptionalString("EMAIL_FROM"),
    RESEND_API_KEY: readOptionalString("RESEND_API_KEY"),
    VERIFICATION_CODE_EXPIRES_IN_MINUTES: readNumber(
      "VERIFICATION_CODE_EXPIRES_IN_MINUTES",
      errors,
      1
    ),
    VERIFICATION_CODE_MAX_ATTEMPTS: readNumber("VERIFICATION_CODE_MAX_ATTEMPTS", errors, 1),
    VERIFICATION_CODE_RESEND_DELAY_SECONDS: readNumber(
      "VERIFICATION_CODE_RESEND_DELAY_SECONDS",
      errors,
      0
    ),
  };

  warnIfPlaceholder("ACCESS_TOKEN_SECRET", env.ACCESS_TOKEN_SECRET, warnings);
  warnIfPlaceholder("EMAIL_FROM", env.EMAIL_FROM, warnings);
  warnIfPlaceholder("RESEND_API_KEY", env.RESEND_API_KEY, warnings);

  if (env.ACCESS_TOKEN_SECRET.length > 0 && env.ACCESS_TOKEN_SECRET.length < 32) {
    warnings.push("ACCESS_TOKEN_SECRET should be at least 32 characters long.");
  }

  if (env.COOKIE_SAME_SITE === "none" && !env.COOKIE_SECURE) {
    errors.push("COOKIE_SECURE must be true when COOKIE_SAME_SITE is none.");
  }

  if (env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_SECRET) {
    if (!env.GOOGLE_CLIENT_ID) {
      errors.push("GOOGLE_CLIENT_ID is required when Google OAuth is configured.");
    }

    if (!env.GOOGLE_CLIENT_SECRET) {
      errors.push("GOOGLE_CLIENT_SECRET is required when Google OAuth is configured.");
    }

    if (!env.GOOGLE_CALLBACK_URL) {
      errors.push("GOOGLE_CALLBACK_URL is required when Google OAuth is configured.");
    } else {
      try {
        new URL(env.GOOGLE_CALLBACK_URL);
      } catch {
        errors.push("GOOGLE_CALLBACK_URL must be a valid URL.");
      }
    }
  }

  if (env.EMAIL_PROVIDER === "resend") {
    if (!env.EMAIL_FROM) {
      warnings.push("EMAIL_FROM is empty. Email sending will need this before auth emails work.");
    }

    if (!env.RESEND_API_KEY) {
      warnings.push(
        "RESEND_API_KEY is empty. Email sending will need this before auth emails work."
      );
    }
  }

  return {
    env: errors.length === 0 ? env : null,
    errors,
    warnings,
  };
}

const validation = validateEnv();

if (validation.errors.length > 0 || !validation.env) {
  throw new Error(`Invalid environment variables:\n- ${validation.errors.join("\n- ")}`);
}

export const env = validation.env;
export const envWarnings = validation.warnings;
