import { authFetch } from "#/server/utils.server";
import {
	createOrganizationSchema,
	type CreateOrganizationDto,
	type OrganizationResponseDto
} from "@repo/contracts";
import { toast } from "@repo/ui";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

// TODO: ADDS PAGINATION TO THIS QUERY
const getOrganizations = createServerFn().handler(() =>
	authFetch<OrganizationResponseDto[]>("/organizations")
);

const createOrganization = createServerFn({ method: "POST" })
	.validator((input: CreateOrganizationDto) => createOrganizationSchema.parse(input))
	.handler(({ data }) =>
		authFetch<OrganizationResponseDto>("/organizations", {
			method: "POST",
			body: data
		})
	);

export function organizationsQuery() {
	return queryOptions({
		queryKey: ["organizations"] as const,
		queryFn: () => getOrganizations()
	});
}

function deriveSlug(name: string): string {
	return name
		.trim()
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

type OptimisticContext = {
	previous: OrganizationResponseDto[] | undefined;
	tempId: string;
};

export function useCreateOrganization() {
	const queryClient = useQueryClient();
	const key = organizationsQuery().queryKey;

	return useMutation<OrganizationResponseDto, Error, CreateOrganizationDto, OptimisticContext>({
		mutationFn: (input) => createOrganization({ data: input }),
		mutationKey: ["organizations", "create"],
		onMutate: async (input) => {
			await queryClient.cancelQueries({ queryKey: key });
			const previous = queryClient.getQueryData<OrganizationResponseDto[]>(key);
			const now = new Date().toISOString();
			const tempId = `optimistic-${crypto.randomUUID()}`;
			const optimistic: OrganizationResponseDto = {
				id: tempId,
				name: input.name,
				slug: input.slug ?? deriveSlug(input.name),
				createdAt: now,
				updatedAt: now
			};
			queryClient.setQueryData<OrganizationResponseDto[]>(key, (prev) =>
				prev ? [...prev, optimistic] : [optimistic]
			);
			return { previous, tempId };
		},
		onError: (error, _input, context) => {
			if (context?.previous) {
				queryClient.setQueryData(key, context.previous);
			}
			const message =
				error instanceof Error && error.message
					? error.message
					: "Errore durante la creazione del cliente";
			toast.error(message);
		},
		onSuccess: (created) => {
			toast.success(`Cliente «${created.name}» creato`);
		},
		onSettled: async () => {
			await queryClient.invalidateQueries({ queryKey: key });
		}
	});
}
