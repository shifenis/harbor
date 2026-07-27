import { defineConfig, loadEnv } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import path from "path";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const env = loadEnv("development", process.cwd(), "");
const serverUrl = env.CLIENT_SERVER_URL ?? "http://localhost:3004";

const config = defineConfig({
	resolve: {
		tsconfigPaths: true,
		alias: {
			"@repo/ui": path.resolve(__dirname, "../../packages/ui/src")
		}
	},
	server: {
		proxy: {
			"/auth": {
				target: serverUrl,
				changeOrigin: true
			}
		}
	},
	plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()]
});

export default config;
