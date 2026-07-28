import { AUTH_COOKIE_NAME } from "@repo/contracts/lib";
import { frontendEnv } from "@repo/env/client";

export function parseTokenFromCookie(cookieHeader: string | undefined): string | null {
	if (!cookieHeader) return null;
	for (const part of cookieHeader.split(/;\s*/)) {
		const eq = part.indexOf("=");
		if (eq === -1) continue;
		if (part.slice(0, eq) === AUTH_COOKIE_NAME) return part.slice(eq + 1);
	}
	return null;
}

/**
 * Fetch autenticato verso il backend. Server-only: legge il token dal cookie
 * della richiesta e lo inoltra. Da chiamare SOLO dentro l'handler di una
 * server fn top-level (vedi lib/queries/organizations.ts).
 */
export async function authFetch<T>(path: string): Promise<T> {
	const { getRequestHeader } = await import("@tanstack/react-start/server");
	const token = parseTokenFromCookie(getRequestHeader("cookie"));
	if (!token) throw new Error("Unauthorized");
	const res = await fetch(`${frontendEnv.CLIENT_SERVER_URL}${path}`, {
		headers: { cookie: `${AUTH_COOKIE_NAME}=${token}` }
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return res.json() as Promise<T>;
}
