import { z } from "zod";

/**
 * Snapshot minimo dell'Organization attiva, persistito in cookie.
 * Contiene anche il `name` (non solo lo `slug`) perché lo switcher deve poter
 * renderizzare l'etichetta al primo paint senza nessuna chiamata di rete.
 * È una cache di visualizzazione: la fonte di verità resta il backend, che
 * riallinea lo snapshot appena la lista delle Organization è nota.
 */
export const activeTenantSchema = z.object({
	slug: z.string().min(1),
	name: z.string().min(1)
});

export type ActiveTenant = z.infer<typeof activeTenantSchema>;

export const ACTIVE_TENANT_COOKIE = "harbor-active-tenant";

/** Legge lo snapshot dal cookie header. Utilizzabile sia sul server sia sul client. */
export function parseActiveTenantCookie(cookieHeader: string | undefined): ActiveTenant | null {
	if (!cookieHeader) return null;
	for (const part of cookieHeader.split(/;\s*/)) {
		const eq = part.indexOf("=");
		if (eq === -1) continue;
		if (part.slice(0, eq) !== ACTIVE_TENANT_COOKIE) continue;
		try {
			const parsed: unknown = JSON.parse(decodeURIComponent(part.slice(eq + 1)));
			const result = activeTenantSchema.safeParse(parsed);
			return result.success ? result.data : null;
		} catch {
			return null;
		}
	}
	return null;
}

type TenantCandidate = { slug: string; name: string };

/**
 * Decide quale Organization deve essere attiva, date quella corrente e la lista
 * nota. Restituisce `undefined` quando non c'è niente da cambiare, così il
 * chiamante può evitare un render inutile.
 *
 * `known` è `undefined` finché la lista non è mai stata caricata: in quel caso
 * non sappiamo nulla e lo snapshot corrente va lasciato intatto. È questo che
 * permette di renderizzare il tenant dal cookie senza nessuna chiamata di rete.
 */
export function reconcileActiveTenant(
	current: ActiveTenant | null,
	known: ReadonlyArray<TenantCandidate> | undefined
): ActiveTenant | null | undefined {
	if (!known) return undefined;

	const match = current ? known.find((candidate) => candidate.slug === current.slug) : undefined;

	if (match && current) {
		// Ancora presente: riallineiamo il nome se è stato rinominato altrove.
		return match.name === current.name ? undefined : { slug: match.slug, name: match.name };
	}

	// Il tenant attivo non esiste più (eliminato, o accesso revocato), oppure non
	// ne avevamo ancora uno: ripieghiamo sul primo disponibile. Se la lista è
	// vuota l'utente è in Onboarding State e non c'è nessun tenant attivo.
	const fallback = known[0];
	if (!fallback) return current === null ? undefined : null;
	if (current && current.slug === fallback.slug && current.name === fallback.name) {
		return undefined;
	}
	return { slug: fallback.slug, name: fallback.name };
}
