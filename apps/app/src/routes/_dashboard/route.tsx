import { meQuery } from "#/lib/queries/auth";
import { SideBarProvider, SIDEBAR_COOKIE } from "#/lib/queries/providers/sidebar-provider";
import {
	parseActiveTenantCookie,
	TenantProvider,
	type ActiveTenant
} from "#/lib/queries/providers/tenant-provider";
import { getSessionState } from "#/server/session";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Header } from "./-components/Header";
import { Sidebar } from "./-components/Sidebar";

const getSidebarCollapsed = createServerFn().handler(async (): Promise<boolean> => {
	const { getRequestHeader } = await import("@tanstack/react-start/server");
	const cookieHeader = getRequestHeader("cookie");
	if (!cookieHeader) return false;
	for (const part of cookieHeader.split(/;\s*/)) {
		const eq = part.indexOf("=");
		if (eq === -1) continue;
		if (part.slice(0, eq) === SIDEBAR_COOKIE) return part.slice(eq + 1) === "true";
	}
	return false;
});

/**
 * Legge lo snapshot dell'Organization attiva già sul server, così il primo
 * render HTML contiene il nome corretto: niente flash e niente mismatch di
 * idratazione dovuti a un `localStorage` leggibile solo dopo il mount.
 */
const getActiveTenant = createServerFn().handler(async (): Promise<ActiveTenant | null> => {
	const { getRequestHeader } = await import("@tanstack/react-start/server");
	return parseActiveTenantCookie(getRequestHeader("cookie"));
});

export const Route = createFileRoute("/_dashboard")({
	beforeLoad: async ({ context, location }) => {
		const state = await getSessionState();
		if (state !== "valid") {
			throw redirect({
				to: "/login",
				search: {
					redirect: location.href,
					reason: state === "expired" ? "expired" : undefined
				}
			});
		}
		await context.queryClient.ensureQueryData(meQuery());
	},
	loader: async () => {
		const [sidebarCollapsed, activeTenant] = await Promise.all([
			getSidebarCollapsed(),
			getActiveTenant()
		]);
		return { sidebarCollapsed, activeTenant };
	},
	component: DashboardHome,
	errorComponent: ({ error }) => {
		if (error instanceof Error) {
			return (
				<div className="flex h-screen w-screen items-center justify-center">
					<div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-background p-8">
						<h1 className="text-2xl font-bold">Errore</h1>
						<p className="text-center text-sm text-muted-foreground">{error.message}</p>
					</div>
				</div>
			);
		}
		return null;
	}
});

function DashboardHome() {
	const { sidebarCollapsed, activeTenant } = Route.useLoaderData();
	return (
		<TenantProvider initialTenant={activeTenant}>
			<SideBarProvider initialCollapsed={sidebarCollapsed}>
				<div className="flex h-screen overflow-hidden bg-background">
					<Sidebar />
					<div className="flex flex-1 flex-col overflow-hidden">
						<Header />
						<main className="flex-1 overflow-y-auto px-8 py-6 bg-background">
							<Outlet />
						</main>
					</div>
				</div>
			</SideBarProvider>
		</TenantProvider>
	);
}
