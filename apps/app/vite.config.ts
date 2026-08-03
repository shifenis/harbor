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
		host: true, // ascolta su 0.0.0.0 dentro il container
		port: 3000,
		proxy: {
			"/auth": {
				target: serverUrl,
				changeOrigin: true
			}
		},
		watch: {
			// polling necessario per HMR affidabile su bind-mount Docker (macOS/Windows)
			usePolling: true,
			interval: 300
		}
	},
	plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()]
});

export default config;
