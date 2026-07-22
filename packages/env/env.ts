import { createEnv } from "@t3-oss/env-core";
import z from "zod";

type EnvShape = z.ZodRawShape;

function buildRuntimeEnv<T extends EnvShape>(shape: T) {
	return Object.fromEntries(Object.keys(shape).map((key) => [key, process.env[key]])) as Record<
		keyof T,
		string | undefined
	>;
}

const ENV_VALUES = ["development", "test", "production"] as const;

const server = {
	PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(ENV_VALUES).default("development"),
	DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
	DATABASE_SSL: z
  .enum(["true", "false"])
  .default("false")
  .transform((val) => val === "true"),
  BETTER_AUTH_URL: z.string().min(1, "BETTER_AUTH_URL is required"),
  BETTER_AUTH_SECRET: z.string().min(1, "BETTER_AUTH_SECRET is required"),
} satisfies EnvShape;

export const backendEnv = createEnv({
	server,
	runtimeEnv: buildRuntimeEnv(server)
});

// NB: Devono sempre iniziare per `CLIENT`
const client = {
	CLIENT_PORT: z.coerce.number().default(3000),
	CLIENT_NODE_ENV: z.enum(ENV_VALUES).default("development")
} satisfies EnvShape;

export const frontendEnv = createEnv({
	clientPrefix: "CLIENT_",
	client,
	runtimeEnv: buildRuntimeEnv(client)
});
