import { type MeResponse } from "@repo/contracts";
import { AUTH_COOKIE_NAME } from "@repo/contracts/lib";
import { frontendEnv } from "@repo/env/client";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

export function readSessionToken(): string | null {
	const header = getRequestHeader("cookie");
	if (!header) return null;
	for (const part of header.split(/;\s*/)) {
		const eq = part.indexOf("=");
		if (eq === -1) continue;
		if (part.slice(0, eq) === AUTH_COOKIE_NAME) return part.slice(eq + 1);
	}
	return null;
}

/** Estrae il claim `exp` (secondi epoch) dal payload di un JWT, senza verificare la firma. */
function readJwtExp(token: string): number | null {
	const parts = token.split(".");
	if (parts.length !== 3) return null;
	try {
		const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8")) as {
			exp?: number;
		};
		return typeof payload.exp === "number" ? payload.exp : null;
	} catch {
		return null;
	}
}

export type SessionState = "valid" | "expired" | "none";

/**
 * Legge il cookie di sessione (httpOnly) lato server e ne classifica lo stato.
 * Il cookie ha `maxAge` più lungo della scadenza del JWT, così un token scaduto
 * raggiunge comunque il server e possiamo distinguere "expired" da "none".
 */
export const getSessionState = createServerFn().handler((): SessionState => {
	const token = readSessionToken();
	if (!token) return "none";
	const exp = readJwtExp(token);
	if (exp === null) return "expired";
	return exp * 1000 > Date.now() ? "valid" : "expired";
});

/**
 * Recupera i dati dell'utente corrente da `/auth/me` lato server, inoltrando
 * il cookie httpOnly al backend. Necessario perché il prefetch in `beforeLoad`
 * gira anche in SSR, dove un fetch relativo non avrebbe un host valido.
 */
export const getMe = createServerFn().handler(async (): Promise<MeResponse> => {
	const token = readSessionToken();
	if (!token) throw new Error("Unauthorized");

	return await fetch(`${frontendEnv.CLIENT_SERVER_URL}/auth/me`, {
		headers: {
			cookie: `${AUTH_COOKIE_NAME}=${token}`
		}
	}).then((res) => {
		return res.json();
	});
});
