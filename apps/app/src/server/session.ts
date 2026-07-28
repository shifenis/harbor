import type { MeResponse } from "@repo/contracts";
import { AUTH_COOKIE_NAME } from "@repo/contracts/lib";
import { frontendEnv } from "@repo/env/client";
import { createServerFn } from "@tanstack/react-start";

function parseTokenFromCookie(cookieHeader: string | undefined): string | null {
	if (!cookieHeader) return null;
	for (const part of cookieHeader.split(/;\s*/)) {
		const eq = part.indexOf("=");
		if (eq === -1) continue;
		if (part.slice(0, eq) === AUTH_COOKIE_NAME) return part.slice(eq + 1);
	}
	return null;
}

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

export const getSessionState = createServerFn().handler(async (): Promise<SessionState> => {
	const { getRequestHeader } = await import("@tanstack/react-start/server");
	const token = parseTokenFromCookie(getRequestHeader("cookie"));
	if (!token) return "none";
	const exp = readJwtExp(token);
	if (exp === null) return "expired";
	return exp * 1000 > Date.now() ? "valid" : "expired";
});

export const getMe = createServerFn().handler(async (): Promise<MeResponse> => {
	const { getRequestHeader } = await import("@tanstack/react-start/server");
	const token = parseTokenFromCookie(getRequestHeader("cookie"));
	if (!token) throw new Error("Unauthorized");

	return fetch(`${frontendEnv.CLIENT_SERVER_URL}/auth/me`, {
		headers: { cookie: `${AUTH_COOKIE_NAME}=${token}` }
	}).then((res) => res.json());
});
