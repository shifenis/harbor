import { authFetch } from "#/server/utils.server";
import {
	createOrganizationSchema,
	type CreateOrganizationDto,
	type OrganizationResponseDto
} from "@repo/contracts";
import { toast } from "@repo/ui";
import {
	queryOptions,
	useMutation,
	useQueryClient,
	type MutationKey,
	type QueryClient,
	type QueryOptions,
	type UseMutationOptions
} from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

// TODO: ADDS PAGINATION TO THIS QUERY
const getOrganizations = createServerFn().handler(() =>
	authFetch<OrganizationResponseDto[]>("/organizations")
);

const getOrganization = createServerFn()
	.validator((slug: string): string => slug)
	.handler(({ data }) => authFetch<OrganizationResponseDto>(`/organizations/${data}`));

const createOrganization = createServerFn({ method: "POST" })
	.validator((input: CreateOrganizationDto) => createOrganizationSchema.parse(input))
	.handler(({ data }) =>
		authFetch<OrganizationResponseDto>("/organizations", {
			method: "POST",
			body: data
		})
	);

const deleteOrganization = createServerFn({ method: "POST" })
	.validator((slug: string): string => slug)
	.handler(({ data }) =>
		authFetch<void>(`/organizations/${data}`, {
			method: "DELETE"
		})
	);

export function getOrganizationsQuery() {
	return queryOptions({
		queryKey: ["organizations"] as const,
		queryFn: () => getOrganizations(),
		staleTime: 5 * 60_000
	});
}

/**
 * Dettaglio di una singola Organization. Usata dal TenantProvider per validare
 * in background lo snapshot letto dal cookie senza dover scaricare la lista.
 */
export function getOrganizationQuery(slug: string) {
	return queryOptions({
		queryKey: ["organizations", slug] as const,
		queryFn: () => getOrganization({ data: slug }),
		staleTime: 5 * 60_000
	});
}

export const deriveSlug = (name: string): string => {
	return name
		.trim()
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
};

type OrganizationListContext = {
	previous: OrganizationResponseDto[] | undefined;
};

type OrganizationMutationConfig<TData, TVariables> = {
	mutationFn: (variables: TVariables) => Promise<TData>;
	mutationKey: MutationKey;
	/** Aggiorna la lista in cache in modo ottimistico a partire dallo snapshot precedente. */
	applyOptimisticUpdate: (
		previous: OrganizationResponseDto[] | undefined,
		variables: TVariables
	) => OrganizationResponseDto[];
	successMessage: (data: TData, variables: TVariables) => string;
	errorFallback: string;
};

/**
 * Costruisce le opzioni comuni a tutte le mutation ottimistiche sulla lista
 * organizzazioni: snapshot in `onMutate`, rollback in `onError`, toast di
 * esito, invalidate finale. Ogni hook fornisce solo la propria `mutationFn`,
 * l'update ottimistico e i messaggi. Condiviso da create/delete (e in futuro
 * edit) per non riscrivere la stessa orchestrazione.
 */
function buildOrganizationMutationOptions<TData, TVariables>(
	queryClient: QueryClient,
	config: OrganizationMutationConfig<TData, TVariables>
): UseMutationOptions<TData, Error, TVariables, OrganizationListContext> {
	const key = getOrganizationsQuery().queryKey;
	return {
		mutationFn: config.mutationFn,
		mutationKey: config.mutationKey,
		onMutate: async (variables) => {
			await queryClient.cancelQueries({ queryKey: key });
			const previous = queryClient.getQueryData<OrganizationResponseDto[]>(key);
			queryClient.setQueryData<OrganizationResponseDto[]>(key, (prev) =>
				config.applyOptimisticUpdate(prev, variables)
			);
			return { previous };
		},
		onError: (error, _variables, context) => {
			if (context?.previous) {
				queryClient.setQueryData(key, context.previous);
			}
			const message =
				error instanceof Error && error.message ? error.message : config.errorFallback;
			toast.error(message);
		},
		onSuccess: (data, variables) => {
			toast.success(config.successMessage(data, variables));
		},
		onSettled: async () => {
			await queryClient.invalidateQueries({ queryKey: key });
		}
	};
}

export function useCreateOrganization() {
	const queryClient = useQueryClient();

	return useMutation(
		buildOrganizationMutationOptions<OrganizationResponseDto, CreateOrganizationDto>(queryClient, {
			mutationFn: (data) => createOrganization({ data }),
			mutationKey: ["organizations", "create"],
			applyOptimisticUpdate: (previous, input) => {
				const now = new Date().toISOString();
				const optimistic: OrganizationResponseDto = {
					id: `optimistic-${crypto.randomUUID()}`,
					name: input.name,
					slug: input.slug ?? deriveSlug(input.name),
					createdAt: now,
					updatedAt: now
				};
				return previous ? [...previous, optimistic] : [optimistic];
			},
			successMessage: (created) => `Cliente «${created.name}» creato`,
			errorFallback: "Errore durante la creazione del cliente"
		})
	);
}

export function useDeleteOrganization() {
	const queryClient = useQueryClient();

	return useMutation(
		buildOrganizationMutationOptions<void, string>(queryClient, {
			mutationFn: (slug) => deleteOrganization({ data: slug }),
			mutationKey: ["organizations", "delete"],
			applyOptimisticUpdate: (previous, slug) =>
				previous ? previous.filter((org) => org.slug !== slug) : [],
			successMessage: () => "Cliente eliminato",
			errorFallback: "Errore durante l'eliminazione del cliente"
		})
	);
}
