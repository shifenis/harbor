import { meQuery } from "#/lib/queries/auth";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getSessionState } from "#/server/session";

export const Route = createFileRoute("/_dashboard/")({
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
		<section className="island-shell rounded-2xl p-6 sm:p-8 text-">
			<p className="island-kicker mb-2">Dashboard</p>
			<h1 className="display-title mb-3 text-3xl font-bold text-(--sea-ink) sm:text-4xl">
				Ciao {me.name} · {me.type}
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
