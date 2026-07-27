import { meQuery } from "#/lib/queries/auth";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/team/")({
	component: RouteComponent
});

function RouteComponent() {
	const { data: me } = useSuspenseQuery(meQuery());

	return <div>{me?.name}</div>;
}
