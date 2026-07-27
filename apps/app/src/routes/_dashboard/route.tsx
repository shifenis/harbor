import { meQuery } from "#/lib/queries/auth";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getSessionState } from "#/server/session";
import { Link } from "@tanstack/react-router";
import { Logo } from "@repo/ui";
import { HamburgerIcon } from "lucide-react";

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
	const { data: me } = useSuspenseQuery(meQuery());
	return (
		<div className="flex h-screen overflow-hidden bg-background">
			<aside className="flex flex-col border-r border-border bg-background-muted transition-[width] duration-200 w-64">
				<div className="flex h-16 shrink-0 items-center border-b border-border px-5">
					<Logo variant="dark" />
				</div>
				<nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pt-4">
					<Link className="text-sm text-slate-700 hover:text-slate-900" to={"/team"}>
						Organizzazioni
					</Link>
				</nav>
			</aside>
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
							Panoramica
						</h1>
					</div>
					<div className="flex items-center gap-1">
						<button
							aria-label="Passa al tema scuro"
							className="grid size-9 place-items-center rounded-btn text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="18"
								height="18"
								fill="currentColor"
								viewBox="0 0 256 256"
							>
								<path d="M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z"></path>
							</svg>
						</button>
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
