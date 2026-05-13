import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
});

export function getDatabaseUrl() {
  return serverEnvSchema.parse(process.env).DATABASE_URL;
}
