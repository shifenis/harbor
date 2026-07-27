import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/")({
	component: DashboardHome
});

function DashboardHome() {
	return (
		<section className="island-shell rounded-2xl p-6 sm:p-8 text-">
			<p className="island-kicker mb-2">Dashboard</p>
			<h1 className="display-title mb-3 text-3xl font-bold text-(--sea-ink) sm:text-4xl">
				Overview
			</h1>
			<p className="demo-muted m-0 max-w-2xl text-sm">
				Protected route. Press <kbd className="rounded border px-1.5 py-0.5 text-xs">Mod</kbd>+
				<kbd className="rounded border px-1.5 py-0.5 text-xs">R</kbd> to refresh metrics, or{" "}
				<kbd className="rounded border px-1.5 py-0.5 text-xs">Esc</kbd> to sign out — powered by
				TanStack Hotkeys.
			</p>
		</section>
	);
}
