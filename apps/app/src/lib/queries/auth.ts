import type { SignInEmailInput, SignInEmailResponse } from "@repo/contracts";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { getMe } from "#/server/session";

export function meQuery() {
	return queryOptions({
		queryKey: ["me"],
		queryFn: () => getMe(),
		staleTime: 5 * 60_000
	});
}

export async function auth(body: SignInEmailInput): Promise<SignInEmailResponse> {
	const response = await fetch("/auth/sign-in/email", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		credentials: "include",
		body: JSON.stringify(body)
	});

	if (!response.ok) {
		let message = "Credenziali non valide";
		try {
			const error = await response.json();
			if (error?.message) message = error.message;
		} catch {
			// risposta senza body JSON: mantieni il messaggio di default
		}
		throw new Error(message);
	}

	return response.json();
}

export async function logout(): Promise<void> {
	const response = await fetch("/auth/logout", {
		method: "POST",
		credentials: "include"
	});

	if (!response.ok) {
		throw new Error("Logout fallito");
	}
}

export function useLogout() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	return useMutation({
		mutationFn: logout,
		mutationKey: ["logout"],
		onSuccess: async () => {
			queryClient.removeQueries({ queryKey: meQuery().queryKey });
			await queryClient.invalidateQueries({ queryKey: meQuery().queryKey });
			await navigate({ to: "/login", replace: true });
		}
	});
}
