import { InfoIcon } from "@animateicons/react/lucide";
import { Button } from "@repo/ui";
import { useState } from "react";
import { CreateOrganization } from "./CreateOrganization";

/**
 * Stato vuoto della lista clienti. Non è un 404: la collezione esiste ed è
 * legittimamente vuota, quindi vive dentro il componente di rotta e reagisce
 * alla cache di React Query — creare il primo cliente lo fa sparire senza reload.
 */
export function EmptyClients() {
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
