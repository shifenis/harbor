import { GenericError } from "#/components/GenericError";
import { ThemeProvider, useTheme } from "#/lib/queries/providers/theme-provider";
import { zodConfig } from "@repo/contracts";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import type { QueryClient } from "@tanstack/react-query";
import { HeadContent, Scripts, createRootRouteWithContext } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { Toaster } from "@repo/ui";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import appCss from "../styles.css?url";

// Config globale Zod (locale it + errori custom) applicata all'avvio,
// sia in SSR sia nel bundle client all'hydration. Idempotente.
zodConfig();

interface RouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
	head: () => ({
		meta: [
			{
				charSet: "utf-8"
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{
				title: "TanStack Start Starter"
			}
		],
		links: [
			{
				rel: "stylesheet",
				href: appCss
			}
		]
	}),
	shellComponent: RootDocument,
	notFoundComponent: () => <GenericError errorCode={404} goBackUrl="/" />
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning className="bg-background text-foreground">
			<head>
				<HeadContent />
			</head>
			<body className="font-sans antialiased wrap-anywhere selection:bg-[rgba(79,184,178,0.24)]">
				<HotkeysProvider>
					<ThemeProvider defaultTheme="light">
						{children}
						<ThemedToaster />
					</ThemeProvider>
				</HotkeysProvider>
				<TanStackDevtools
					config={{
						position: "bottom-right"
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />
						},
						TanStackQueryDevtools
					]}
				/>
				<Scripts />
			</body>
		</html>
	);
}

function ThemedToaster() {
	const { resolvedTheme } = useTheme();
	return <Toaster theme={resolvedTheme} />;
}
