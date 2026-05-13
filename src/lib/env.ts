import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  CRON_SECRET: z.string().min(1).optional(),
});

export function getDatabaseUrl() {
  return serverEnvSchema.parse(process.env).DATABASE_URL;
}

export function getCronSecret() {
  return process.env.CRON_SECRET ?? "";
}
