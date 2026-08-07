import { authFetch } from "#/server/utils.server";
import type { OrganizationResponseDto } from "@repo/contracts";
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

// TODO: ADDS PAGINATION TO THIS QUERY
const getOrganizations = createServerFn().handler(() =>
	authFetch<OrganizationResponseDto[]>("/organizations")
);

export function organizationsQuery() {
	return queryOptions({
		queryKey: ["organizations"] as const,
		queryFn: () => getOrganizations()
	});
}
