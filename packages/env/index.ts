import { createEnv } from "@t3-oss/env-core";
import z from "zod";


// export const frontendEnv = createEnv({
//   client: {

//   }
//   runtimeEnv: {
//     NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
//   },
// });

/** Backend environment configuration */
export const backendEnv = createEnv({
	server: { PORT: z.coerce.number().default(3001) },
	runtimeEnv: { PORT: process.env.PORT }
});
