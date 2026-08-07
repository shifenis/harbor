import { useAppForm } from "#/lib/form";
import { auth } from "#/lib/queries/auth";
import { signInEmailSchema } from "@repo/contracts";
import { Button, Field, getFieldError } from "@repo/ui";
import { useMutation } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { MoveRight } from "lucide-react";
import { useState } from "react";

const loginRoute = getRouteApi("/login/");

export const LoginForm = () => {
	const { reason } = loginRoute.useSearch();
	const [submitError, setSubmitError] = useState<string | null>(null);
  const navigate = useNavigate();

	const { mutate: login, isPending } = useMutation({
		mutationFn: auth,
		mutationKey: ["auth"],
		onSuccess: () => {
			setSubmitError(null);
      navigate({
        to: "/",
        replace: true
      });
		},
		onError: (error) => {
			const message = error instanceof Error ? error.message : "Errore nell'autenticazione";
			setSubmitError(message);
		}
	});

	const form = useAppForm({
		defaultValues: {
			email: "",
			password: ""
		},
		validators: {
			onDynamic: signInEmailSchema
		},
		onSubmit: async ({ value }) => {
			setSubmitError(null);
			login(value);
		}
	});

	return (
		<form
			className="grid gap-5"
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				void form.handleSubmit();
			}}
		>
			{reason === "expired" && (
				<div className="rounded-md bg-amber-50 p-4 text-sm text-amber-800">
					La tua sessione è scaduta. Effettua di nuovo l'accesso per continuare.
				</div>
			)}

			<form.Field name="email">
				{({ state, handleBlur, handleChange }) => (
					<Field
						label="Email"
						placeholder="email@email.com"
						autoComplete="email"
						error={getFieldError(state.meta.errors)}
						value={state.value}
						onBlur={handleBlur}
						onChange={(e) => handleChange(e.target.value)}
					/>
				)}
			</form.Field>

			<form.Field name="password">
				{({ state, handleBlur, handleChange }) => (
					<Field
						label="Password"
            type="password"
						placeholder="Super secure password"
						error={getFieldError(state.meta.errors)}
						value={state.value}
						onBlur={handleBlur}
						onChange={(e) => handleChange(e.target.value)}
					/>
				)}
			</form.Field>

			{submitError && (
				<div className="rounded-md bg-red-50 p-4 text-sm text-red-800">{submitError}</div>
			)}

			<Button
				type="submit"
				color="primary"
				loading={isPending}
				className="w-full"
				minLoadingMs={800}
			>
				Accedi al portale
				<MoveRight className="size-4" />
			</Button>
		</form>
	);
};
