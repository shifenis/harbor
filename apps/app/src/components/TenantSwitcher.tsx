import { Dropdown } from "#/components/Dropdown";
import { getOrganizationsQuery } from "#/lib/queries/organizations";
import { useSideBar } from "#/lib/queries/providers/sidebar-provider";
import { useTenant } from "#/lib/queries/providers/tenant-provider";
import { cn } from "@repo/ui";
import { useQuery } from "@tanstack/react-query";
import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";

export const TenantSwitcher = () => {
	const { currentTenant, setTenant, isResolving } = useTenant();
	const { isCollapsed } = useSideBar();
	const [isOpen, setOpen] = useState(false);

	// La lista completa serve solo per popolare il menu: la carichiamo alla prima
	// apertura del dropdown, non al mount. Se una route l'ha già messa in cache
	// (es. /clients) la open è istantanea e lo skeleton non compare.
	const { data: organizations, isPending } = useQuery({
		...getOrganizationsQuery(),
		enabled: isOpen
	});

	if (isResolving) {
		return <TenantSwitcherSkeleton isCollapsed={isCollapsed} />;
	}

	if (!currentTenant) {
		return null;
	}

	// Con una sola Organization non c'è niente da scegliere: mostriamo un'etichetta
	// statica invece di un menu con una riga sola. Finché la lista non è stata
	// caricata assumiamo che ci siano alternative e teniamo il trigger cliccabile.
	if (organizations && organizations.length <= 1) {
		return (
			<span
				className={cn(
					"flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-text-secondary",
					isCollapsed && "justify-center px-0"
				)}
				// Collassato resta visibile solo il badge: il nome va comunque esposto.
				title={isCollapsed ? currentTenant.name : undefined}
			>
				<TenantBadge name={currentTenant.name} />
				<CollapsibleLabel isCollapsed={isCollapsed}>{currentTenant.name}</CollapsibleLabel>
			</span>
		);
	}

	return (
		<Dropdown.Root open={isOpen} onOpenChange={setOpen}>
			<Dropdown.Trigger asChild>
				<button
					type="button"
					aria-label={`Cambia cliente, attuale: ${currentTenant.name}`}
					title={isCollapsed ? currentTenant.name : undefined}
					className={cn(
						"group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2",
						"text-sm font-medium text-text-secondary transition-colors",
						"outline-ring hover:bg-surface-2 hover:text-primary",
						"focus-visible:outline-2 focus-visible:outline-offset-2",
						"data-[state=open]:bg-surface-2 data-[state=open]:text-primary",
						isCollapsed && "justify-center px-0"
					)}
				>
					<TenantBadge name={currentTenant.name} />
					<CollapsibleLabel isCollapsed={isCollapsed}>{currentTenant.name}</CollapsibleLabel>
					{!isCollapsed && (
						<ChevronsUpDown className="size-4 shrink-0 text-foreground-muted" />
					)}
				</button>
			</Dropdown.Trigger>

			{/* Lo switcher sta in fondo alla sidebar: da collassato il menu ha spazio
			    solo a destra, da espanso si apre verso l'alto sopra il trigger. */}
			<Dropdown.Popover
				side={isCollapsed ? "right" : "top"}
				align={isCollapsed ? "end" : "start"}
			>
				<Dropdown.SectionHeader>Clienti</Dropdown.SectionHeader>
				{isPending ? (
					<TenantListSkeleton />
				) : (
					<Dropdown.RadioGroup
						value={currentTenant.slug}
						onValueChange={(slug) => {
							const next = organizations?.find((organization) => organization.slug === slug);
							if (next) setTenant({ slug: next.slug, name: next.name });
						}}
					>
						{organizations?.map((organization) => (
							<Dropdown.Item
								key={organization.slug}
								value={organization.slug}
								label={organization.name}
								selectionIndicator="radio"
							/>
						))}
					</Dropdown.RadioGroup>
				)}
			</Dropdown.Popover>
		</Dropdown.Root>
	);
};

/**
 * Testo che scompare quando la sidebar è collassata. Non viene smontato ma
 * ridotto a larghezza zero, come le voci di `SidebarItem`, così la chiusura
 * della sidebar resta una transizione continua invece di uno scatto.
 */
const CollapsibleLabel = ({
	isCollapsed,
	children
}: {
	isCollapsed: boolean;
	children: React.ReactNode;
}) => (
	<span
		className={cn(
			"grow truncate text-left whitespace-nowrap transition-opacity duration-150",
			isCollapsed ? "w-0 grow-0 overflow-hidden opacity-0" : "opacity-100 delay-150"
		)}
	>
		{children}
	</span>
);

const TenantBadge = ({ name }: { name: string }) => {
	const initial = name.trim().charAt(0).toUpperCase() || "?";
	return (
		<span
			aria-hidden="true"
			className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/10 text-2sm font-semibold text-primary"
		>
			{initial}
		</span>
	);
};

const TenantSwitcherSkeleton = ({ isCollapsed }: { isCollapsed: boolean }) => (
	<div
		className={cn(
			"flex w-full items-center gap-3 px-3 py-2",
			isCollapsed && "justify-center px-0"
		)}
		aria-hidden="true"
	>
		<span className="size-6 shrink-0 animate-pulse rounded-md bg-muted" />
		{!isCollapsed && <span className="h-4 grow animate-pulse rounded bg-muted" />}
	</div>
);

const TenantListSkeleton = () => (
	<div className="flex flex-col gap-0.5 p-1" aria-label="Caricamento clienti" aria-busy="true">
		{[0, 1, 2].map((row) => (
			<div key={row} className="flex items-center gap-2 px-1.5 py-2">
				<span className="size-4 shrink-0 animate-pulse rounded-full bg-muted" />
				<span className={cn("h-3.5 animate-pulse rounded bg-muted", row === 1 ? "w-32" : "w-24")} />
			</div>
		))}
	</div>
);
