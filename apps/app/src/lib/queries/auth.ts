import type { SignInEmailInput, SignInEmailResponse } from "@repo/contracts";
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { getMe, logout } from "#/server/session";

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

export function logoutMutation() {
  return mutationOptions({
    mutationFn: logout
    onSuccess: async () => {
    }
  });
}
