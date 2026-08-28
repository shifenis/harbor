import { DataTable } from "#/components/DataTable";
import { Dropdown } from "#/components/Dropdown";
import { GenericError } from "#/components/GenericError";
import { getOrganizationsQuery, useDeleteOrganization } from "#/lib/queries/organizations";
import { assertSufficientRole, ForbiddenError } from "#/lib/utils/error";
import { getMe } from "#/server/session";
import { Settings01Icon } from "@animateicons/react/huge";
import { Button, cn, createTimeFormatter } from "@repo/ui";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	createSortedRowModel,
	rowSortingFeature,
	sortFns,
	tableFeatures,
	useTable,
	type ColumnDef
} from "@tanstack/react-table";
import { PencilIcon } from "lucide-react";
import { useState } from "react";
import { CreateOrganization } from "./-components/CreateOrganization";
import { EmptyClients } from "./-components/EmptyClients";

export const Route = createFileRoute("/_dashboard/clients/")({
	component: RouteComponent,
	staticData: {
		sectionTitle: "Clienti"
	},
	beforeLoad: async () => {
		const session = await getMe();
		assertSufficientRole(session.type, "consulee");
	},
	loader: async ({ context }) => {
		await context.queryClient.query({ ...getOrganizationsQuery(), staleTime: "static" });
	},
	errorComponent: ({ error }) => {
		if (error instanceof ForbiddenError) {
			return (
				<GenericError errorCode={403} title="Forbidden">
					<p>
						Sembra che tu non abbia accesso a questa pagina.
						<br />
						<strong>Contatta</strong> il tuo referente se credi che questo sia un errore.
					</p>
				</GenericError>
			);
		}

		return <>Default error</>;
	},
	pendingComponent: () => (
		<div className="flex h-full justify-center items-center">
			<span className="text-muted-foreground">Caricamento clienti...</span>
		</div>
	)
});

function RouteComponent() {
	const { data: clients } = useSuspenseQuery(getOrganizationsQuery());
	const { mutate: deleteOrganization } = useDeleteOrganization();
	const [isCreateOpen, setCreateOpen] = useState(false);
	const features = tableFeatures({
		sortFns,
		rowSortingFeature,
		sortedRowModel: createSortedRowModel()
	});

	const dateFormatter = createTimeFormatter({
		hour12: false,
		showHour: false,
		showMinute: false,
		showSecond: false
	});
	const columns: Array<ColumnDef<typeof features, (typeof clients)[number]>> = [
		{
			accessorKey: "name",
			id: "name",
			header: "Nome cliente"
		},
		{
			accessorFn: (row) => row.slug,
			id: "slug",
			header: "Slug cliente"
		},
		{
			accessorFn: (row) => dateFormatter.format(new Date(row.createdAt)),
			id: "createdAt",
			header: "Data creazione"
		},
		{
			accessorFn: (row) => dateFormatter.format(new Date(row.updatedAt)),
			id: "updatedAt",
			header: "Ultimo aggiornamento"
		},
		{
			id: "actions",
			header: "Azioni",
			cell: (context) => {
				const client = context.row.original;
				return (
					<Dropdown.Root>
						<Dropdown.Trigger asChild>
							<button
								type="button"
								aria-label="Impostazioni"
								className={cn(
									"grid size-8 cursor-pointer place-items-center rounded-md text-foreground",
									"outline-ring transition-colors duration-100 hover:bg-muted",
									"focus-visible:outline-2 focus-visible:outline-offset-2",
									"data-[state=open]:bg-muted"
								)}
							>
								<Settings01Icon className="size-5" />
							</button>
						</Dropdown.Trigger>

						<Dropdown.Popover>
							<Dropdown.Menu>
								<Dropdown.Item
									label="Modifica"
									icon={<PencilIcon />}
									onSelect={() => console.log(`edit ${client.name}`)}
								/>
								<Dropdown.Separator />
								<Dropdown.Item
									className="bg-error/10 text-error! hover:bg-error/10! hover:brightness-125! gap-2.5"
									icon={<Settings01Icon className="size-4.5 text-error!" />}
									label="Delete"
									onSelect={() => deleteOrganization(client.slug)}
								/>
							</Dropdown.Menu>
						</Dropdown.Popover>
					</Dropdown.Root>
				);
			}
		}
	];
	const table = useTable({ columns, data: clients, features });

	// La lista vuota è uno stato di dominio valido, non un 404: vive qui dentro
	// così che la create ottimistica lo faccia sparire senza ricaricare la pagina.
	if (clients.length === 0) {
		return <EmptyClients />;
	}

	return (
		<div className="flex flex-col w-full h-full gap-6">
			<Button size="sm" className="flex self-end" onClick={() => setCreateOpen(true)}>
				Crea nuovo cliente
			</Button>
			<DataTable table={table} />
			<CreateOrganization open={isCreateOpen} onOpenChange={setCreateOpen} />
		</div>
	);
}
