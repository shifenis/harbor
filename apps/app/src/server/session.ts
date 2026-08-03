import type { MeResponse } from "@repo/contracts";
import { AUTH_COOKIE_NAME } from "@repo/contracts/lib";
import { frontendEnv } from "@repo/env/client";
import { createServerFn } from "@tanstack/react-start";
import { parseTokenFromCookie } from "./utils.server";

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

const getToken = async () => {
	const { getRequestHeader } = await import("@tanstack/react-start/server");
	const token = parseTokenFromCookie(getRequestHeader("cookie"));
	if (!token) throw new Error("Unauthorized", { cause: { status: 401 } });
	return token;
};

export const getSessionState = createServerFn().handler(async (): Promise<SessionState> => {
	const { getRequestHeader } = await import("@tanstack/react-start/server");
	const token = parseTokenFromCookie(getRequestHeader("cookie"));
	if (!token) return "none";
	const exp = readJwtExp(token);
	if (exp === null) return "expired";
	return exp * 1000 > Date.now() ? "valid" : "expired";
});

export const getMe = createServerFn().handler(async (): Promise<MeResponse> => {
	const token = await getToken();

	return fetch(`${frontendEnv.CLIENT_SERVER_URL}/auth/me`, {
		headers: { cookie: `${AUTH_COOKIE_NAME}=${token}` }
	}).then((res) => res.json());
});

export const logout = createServerFn().handler(async (): Promise<void> => {
	const token = await getToken();
	await fetch(`${frontendEnv.CLIENT_SERVER_URL}/auth/logout`, {
		method: "POST",
		headers: { cookie: `${AUTH_COOKIE_NAME}=${token}` }
	});
});

export const isConsulee = createServerFn().handler(async (): Promise<boolean> => {
	const me = await getMe();
	return me.type === "consulee";
});
