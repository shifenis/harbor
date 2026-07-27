import { Button, Field } from "@repo/ui";
import { useForm } from "@tanstack/react-form";
import { signInEmailSchema } from "@repo/contracts";
import { getFieldError } from "@repo/ui";

export const LoginForm = () => {
	const form = useForm({
		defaultValues: {
			email: "",
			password: ""
		},
		validators: {
			onChange: signInEmailSchema
		},
		onSubmit: async ({ value }) => {
			console.log(value);
		}
	});

	return (
		<form
			className="grid gap-5"
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<form.Field name="email">
				{({ state, handleBlur, handleChange }) => {
					console.log(state.meta.errors);
					return (
						<Field
							label="Email"
							type="email"
							placeholder="email@email.com"
							autoComplete="work email"
							error={state.meta.isValid ? undefined : getFieldError(state.meta.errors)}
							value={state.value}
							onBlur={handleBlur}
							onChange={(e) => handleChange(e.target.value)}
						/>
					);
				}}
			</form.Field>
			<form.Field name="password">
				{({ state, handleBlur, handleChange }) => (
					<Field
						label="Password"
						type="password"
						autoComplete="current-password"
						placeholder="Super secure password"
            error={getFieldError(state.meta.errors)}
						value={state.value}
						onBlur={handleBlur}
						onChange={(e) => handleChange(e.target.value)}
					/>
				)}
			</form.Field>
			<Button type="submit" color="primary">
				Login
			</Button>
		</form>
	);
};
