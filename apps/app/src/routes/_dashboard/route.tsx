import { meQuery } from "#/lib/queries/auth";
import { SideBarProvider } from "#/lib/queries/providers/sidebar-provider";
import { getSessionState } from "#/server/session";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Header } from "./-components/Header";
import { Sidebar } from "./-components/Sidebar";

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
	return (
		<SideBarProvider>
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
	);
}
