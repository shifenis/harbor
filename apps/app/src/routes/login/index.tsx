import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const loginSearchSchema = z.object({
	redirect: z.string().optional()
});

export const Route = createFileRoute("/login/")({
	validateSearch: loginSearchSchema,
	component: LoginPage
});

function LoginPage() {
	return (
		<section className="island-shell rounded-2xl p-6 sm:p-8">
			<p className="island-kicker mb-2">Login</p>
			<h1 className="display-title mb-3 text-3xl font-bold text-[var(--sea-ink)] sm:text-4xl">
				Sign in to your account
			</h1>
			<p className="demo-muted m-0 max-w-2xl text-sm">
				This is a public route. You can sign in with your credentials.
			</p>
		</section>
	);
}
