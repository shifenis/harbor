import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";
import path from "path";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const config = defineConfig({
	resolve: {
		tsconfigPaths: true,
		alias: {
			"@repo/ui": path.resolve(__dirname, "../../packages/ui/src")
		}
	},
	plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()]
});

export default config;
