import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getOrganizationQuery, getOrganizationsQuery } from "../organizations";
import { ACTIVE_TENANT_COOKIE, reconcileActiveTenant, type ActiveTenant } from "./tenant";

export { ACTIVE_TENANT_COOKIE, parseActiveTenantCookie, type ActiveTenant } from "./tenant";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/**
 * Prefisso convenzionale delle query key legate a una singola Organization.
 * Ogni risorsa tenant-scoped deve costruire la propria key con
 * `tenantQueryKey(slug, ...)`, così che il cambio tenant possa scartare in
 * blocco la cache del tenant precedente senza toccare le query globali.
 */
export const TENANT_SCOPED_KEY = "tenant";

export function tenantQueryKey(slug: string, ...rest: ReadonlyArray<unknown>) {
	return [TENANT_SCOPED_KEY, slug, ...rest] as const;
}

function writeActiveTenantCookie(tenant: ActiveTenant | null) {
	if (typeof document === "undefined") return;
	if (!tenant) {
		document.cookie = `${ACTIVE_TENANT_COOKIE}=; path=/; max-age=0; samesite=lax`;
		return;
	}
	const value = encodeURIComponent(JSON.stringify(tenant));
	document.cookie = `${ACTIVE_TENANT_COOKIE}=${value}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
}

type TenantProviderState = {
	/** Organization attiva, oppure `null` se l'utente non ne ha nessuna o non è ancora risolta. */
	currentTenant: ActiveTenant | null;
	setTenant: (tenant: ActiveTenant) => void;
	/** `true` mentre stiamo scoprendo il tenant iniziale perché il cookie era assente o invalido. */
	isResolving: boolean;
};

const TenantContext = createContext<TenantProviderState | undefined>(undefined);

export const TenantProvider = ({
	initialTenant = null,
	children
}: {
	initialTenant?: ActiveTenant | null;
	children: React.ReactNode;
}) => {
	const queryClient = useQueryClient();
	const [currentTenant, setCurrentTenant] = useState<ActiveTenant | null>(initialTenant);

	const needsBootstrap = currentTenant === null;

	// Un solo osservatore della lista, sempre sottoscritto. `enabled` controlla se
	// può FETCHARE, non se riceve aggiornamenti: con lo snapshot da cookie non
	// parte nessuna richiesta, ma restiamo comunque notificati quando qualcun
	// altro scrive in questa cache — è così che l'eliminazione di un'Organization
	// (che aggiorna la lista in modo ottimistico) raggiunge il tenant attivo.
	const organizations = useQuery({
		...getOrganizationsQuery(),
		enabled: needsBootstrap
	});

	// Validazione ottimistica dello snapshot: senza di essa un cookie stale
	// resterebbe invisibile finché qualcuno non carica la lista completa.
	// Si spegne appena l'utente cambia tenant esplicitamente.
	const isPristineSnapshot = initialTenant !== null && currentTenant?.slug === initialTenant.slug;
	const validation = useQuery({
		...getOrganizationQuery(initialTenant?.slug ?? ""),
		enabled: isPristineSnapshot,
		retry: false
	});

	// La cache tenant-scoped appartiene a una sola Organization: va scartata a
	// ogni cambio, qualunque ne sia la causa (scelta esplicita, tenant eliminato,
	// snapshot invalidato dal backend).
	const discardTenantScopedCache = useCallback(() => {
		queryClient.removeQueries({
			predicate: (query) => query.queryKey[0] === TENANT_SCOPED_KEY
		});
	}, [queryClient]);

	const applyTenant = useCallback(
		(next: ActiveTenant | null) => {
			setCurrentTenant((prev) => {
				if (prev?.slug === next?.slug && prev?.name === next?.name) return prev;
				if (prev?.slug !== next?.slug) discardTenantScopedCache();
				return next;
			});
			writeActiveTenantCookie(next);
		},
		[discardTenantScopedCache]
	);

	// Fonte di verità per il tenant attivo: la lista, non appena è nota.
	// Copre bootstrap, rinomina ed eliminazione con la stessa regola.
	const known = organizations.data;
	useEffect(() => {
		const next = reconcileActiveTenant(currentTenant, known);
		if (next === undefined) return;
		applyTenant(next);
	}, [currentTenant, known, applyTenant]);

	// Se la lista non è mai stata caricata, la validazione singola è l'unico
	// segnale che lo snapshot da cookie è marcio (Organization eliminata da un
	// altro dispositivo, accesso revocato, cookie di un altro account).
	const validationFailed = validation.isError;
	useEffect(() => {
		if (!validationFailed) return;
		applyTenant(null);
	}, [validationFailed, applyTenant]);

	// Conferma dello snapshot: allineiamo il nome se nel frattempo è cambiato.
	const validated = validation.data;
	useEffect(() => {
		if (!validated) return;
		setCurrentTenant((prev) => {
			if (!prev || prev.slug !== validated.slug || prev.name === validated.name) return prev;
			const fresh: ActiveTenant = { slug: validated.slug, name: validated.name };
			writeActiveTenantCookie(fresh);
			return fresh;
		});
	}, [validated]);

	const setTenant = useCallback((tenant: ActiveTenant) => applyTenant(tenant), [applyTenant]);

	// Il bootstrap è concluso quando la lista è arrivata, anche se vuota: in quel
	// caso l'utente è in Onboarding State e non c'è nessun tenant da mostrare.
	const hasResolvedList = known !== undefined;

	return (
		<TenantContext.Provider
			value={{
				currentTenant,
				setTenant,
				isResolving: needsBootstrap && !hasResolvedList && organizations.isPending
			}}
		>
			{children}
		</TenantContext.Provider>
	);
};

export const useTenant = () => {
	const context = useContext(TenantContext);
	if (!context) {
		throw new Error("useTenant must be used within a TenantProvider");
	}
	return context;
};
