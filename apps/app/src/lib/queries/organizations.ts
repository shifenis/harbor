import type { MeResponse } from "@repo/contracts";
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { authFetch } from "#/server/utils.server";

const getOrganizations = createServerFn().handler(() =>
	authFetch<MeResponse[]>("/organizations")
);

export function organizationsQuery() {
	return queryOptions({
		queryKey: ["organizations"] as const,
		queryFn: () => getOrganizations()
	});
}
