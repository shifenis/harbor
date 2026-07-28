import { GenericError } from "#/components/GenericError";
import { organizationsQuery } from "#/lib/queries/organizations";
import { assertSufficientRole, ForbiddenError } from "#/lib/utils/error";
import { getMe } from "#/server/session";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { InfoIcon, type InfoIconHandle } from "@animateicons/react/lucide";
import { useRef } from "react";
import { Button } from "@repo/ui";

export const Route = createFileRoute("/_dashboard/clients/")({
	component: RouteComponent,
	beforeLoad: async ({ context }) => {
		const session = await getMe();
		assertSufficientRole(session.type, "consulee");
		const response = await context.queryClient.ensureQueryData(organizationsQuery());
		console.log(response);
		if (response.length === 0) {
			throw notFound();
		}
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
	}
});

function RouteComponent() {
	const { data: clients } = useSuspenseQuery(organizationsQuery());

	return (
		<ul>
			{clients.map((client) => (
				<li key={client.id}>{client.name}</li>
			))}
		</ul>
	);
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
					<Button size="md" className="flex self-center">Crea nuovo cliente</Button>
				</div>
			</div>
		</div>
	);
}
