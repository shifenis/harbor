import { meQuery } from "#/lib/queries/auth";
import { getSessionState } from "#/server/session";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { HamburgerIcon } from "lucide-react";
import { Sidebar } from "./-components/Sidebar";
import { ThemeSwitcher } from "#/components/ThemeSwitcher";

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
		<div className="flex h-screen overflow-hidden bg-background">
			<Sidebar />
			<div className="flex flex-1 flex-col overflow-hidden">
				<header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background-muted px-6">
					<div className="flex items-center gap-3">
						<button
							className="grid size-9 place-items-center rounded-btn text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary lg:hidden"
							aria-label="Apri menu laterale"
						>
							<HamburgerIcon />
						</button>
						<button
							className="hidden lg:grid size-9 place-items-center rounded-btn text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
							aria-label="Comprimi sidebar"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="20"
								height="20"
								fill="currentColor"
								viewBox="0 0 256 256"
							>
								<path d="M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128ZM40,72H216a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16ZM216,184H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z"></path>
							</svg>
						</button>
						<h1 className="text-[24px] font-semibold tracking-[-0.01em] text-text-primary">
							{/* TODO: RETRIEVE THIS FROM ROUTE */}
							Panoramica
						</h1>
					</div>
					<div className="flex items-center gap-2">
						<ThemeSwitcher />

						<button
							className="grid size-9 place-items-center rounded-btn text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
							aria-label="Notifiche"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="18"
								height="18"
								fill="currentColor"
								viewBox="0 0 256 256"
							>
								<path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z"></path>
							</svg>
						</button>
						<img
							src="https://picsum.photos/seed/harbor-user/64/64"
							alt="Avatar utente"
							className="ml-2 size-8 rounded-full object-cover"
						/>
					</div>
				</header>
				<main className="flex-1 overflow-y-auto px-8 py-6">
					<Outlet />
				</main>
			</div>
		</div>
	);
}
