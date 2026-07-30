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
	component: DashboardHome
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
