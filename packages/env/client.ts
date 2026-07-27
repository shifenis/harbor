// env/client.ts
import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const frontendEnv = createEnv({
	clientPrefix: "CLIENT_",
	client: {
		CLIENT_SERVER_URL: z.string().min(1, "CLIENT_SERVER_URL is required")
	},
	runtimeEnv: {
		CLIENT_SERVER_URL: process.env.CLIENT_SERVER_URL
	}
});
