import { DataTable } from "#/components/DataTable";
import { Dropdown } from "#/components/Dropdown";
import { GenericError } from "#/components/GenericError";
import { organizationsQuery, useDeleteOrganization } from "#/lib/queries/organizations";
import { assertSufficientRole, ForbiddenError } from "#/lib/utils/error";
import { getMe } from "#/server/session";
import { Settings01Icon } from "@animateicons/react/huge";
import { InfoIcon } from "@animateicons/react/lucide";
import { Button, cn, createTimeFormatter } from "@repo/ui";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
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

export const Route = createFileRoute("/_dashboard/clients/")({
	component: RouteComponent,
	beforeLoad: async ({ context }) => {
		const session = await getMe();
		assertSufficientRole(session.type, "consulee");
		const response = await context.queryClient.ensureQueryData(organizationsQuery());
		if (response.length === 0) {
			throw notFound();
		}
		return {
			clients: response
		};
	},
	notFoundComponent: NotFoundComponent,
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
	const { data: clients } = useSuspenseQuery(organizationsQuery());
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

	return (
		<div className="flex flex-col w-full h-full gap-6">
			<div className="flex flex-row items-center justify-between">
				<h1>Clienti</h1>
				<Button size="sm" className="flex self-center" onClick={() => setCreateOpen(true)}>
					Crea nuovo cliente
				</Button>
			</div>
			<DataTable table={table} />
			<CreateOrganization open={isCreateOpen} onOpenChange={setCreateOpen} />
		</div>
	);
}

function NotFoundComponent() {
	const [isCreateOpen, setCreateOpen] = useState(false);
	return (
		<div className="flex h-full justify-center items-center">
			<div className="flex flex-col items-center gap-2">
				<InfoIcon className="text-primary" size={38} />
				<h2 className="text-lg font-bold tracking-tight text-muted-foreground sm:text-2xl">
					Ups, è così vuoto qui!
				</h2>
				<div className="flex flex-col gap-6">
					<span>Forse dovresti creare un nuovo cliente per iniziare a lavorare con Harbor!</span>
					<Button size="md" className="flex self-center" onClick={() => setCreateOpen(true)}>
						Crea nuovo cliente
					</Button>
				</div>
			</div>
			<CreateOrganization open={isCreateOpen} onOpenChange={setCreateOpen} />
		</div>
	);
}
