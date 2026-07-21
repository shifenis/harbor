import { createEnv } from "@t3-oss/env-core";
import z from "zod";

type EnvShape = z.ZodRawShape;

function buildRuntimeEnv<T extends EnvShape>(shape: T) {
	return Object.fromEntries(Object.keys(shape).map((key) => [key, process.env[key]])) as Record<
		keyof T,
		string | undefined
	>;
}

const server = {
	PORT: z.coerce.number().default(3001),
	DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
	DATABASE_SSL: z
		.enum(["true", "false"])
		.default("false")
		.transform((val) => val === "true")
} satisfies EnvShape;

export const backendEnv = createEnv({
	server,
	runtimeEnv: buildRuntimeEnv(server)
});

const client = {
	CLIENT_PORT: z.coerce.number().default(3000)
} satisfies EnvShape;

export const frontendEnv = createEnv({
	clientPrefix: "CLIENT_",
	client,
	runtimeEnv: buildRuntimeEnv(client)
});
