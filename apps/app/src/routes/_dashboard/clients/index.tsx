import { DataTable } from "#/components/DataTable";
import { GenericError } from "#/components/GenericError";
import { organizationsQuery } from "#/lib/queries/organizations";
import { assertSufficientRole, ForbiddenError } from "#/lib/utils/error";
import { getMe } from "#/server/session";
import { InfoIcon } from "@animateicons/react/lucide";
import { Button, createTimeFormatter } from "@repo/ui";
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
			accessorFn: (row) => row.name,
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
		}
	];
	const table = useTable({ columns, data: clients, features });

	return <DataTable table={table} />;
}

function NotFoundComponent() {
	return (
		<div className="flex h-full justify-center items-center">
			<div className="flex flex-col items-center gap-2">
				<InfoIcon className="text-primary" size={38} />
				<h2 className="text-lg font-bold tracking-tight text-muted-foreground sm:text-2xl">
					Ups, è così vuoto qui!
				</h2>
				<div className="flex flex-col gap-6">
					<span>Forse dovresti creare un nuovo cliente per iniziare a lavorare con Harbor!</span>
					<Button size="md" className="flex self-center">
						Crea nuovo cliente
					</Button>
				</div>
			</div>
		</div>
	);
}
