import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@repo/ui";
import { z } from "zod";
import { LoginForm } from "./-components/LoginForm";

const loginSearchSchema = z.object({
	redirect: z.string().optional(),
	reason: z.enum(["expired"]).optional()
});

export const Route = createFileRoute("/login/")({
	validateSearch: loginSearchSchema,
	component: LoginPage
});

function LoginPage() {
	return (
		<main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
			{/* Left — bold immersive brand canvas (hidden < lg) */}
			<aside
				className="relative order-2 hidden overflow-hidden lg:order-1 lg:block"
				style={{ background: "var(--primary)" }}
			>
				{/* blueprint grid */}
				<div
					aria-hidden
					className="absolute inset-0 opacity-[0.07]"
					style={{
						backgroundImage:
							"linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
						backgroundSize: "60px 60px"
					}}
				/>
				{/* copper glow accent */}
				<div
					aria-hidden
					className="absolute -left-24 top-1/3 size-105 rounded-full opacity-[0.18] blur-3xl"
					style={{ background: "var(--accent)" }}
				/>

				<div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
					<Link to="/" aria-label="Harbor, home" className="w-fit">
						<Logo />
					</Link>

					{/* Center: headline + layered portal preview */}
					<div className="relative max-w-115">
						<h2 className="mt-4 text-3xl font-semibold leading-[1.15] tracking-[-0.01em] text-white">
							Tutti i tuoi progetti ti aspettano in ordine.
						</h2>

						{/* Layered honest portal snapshot (not a fake full screenshot) */}
						<div className="relative mt-12">
							<div
								aria-hidden
								className="absolute -right-3 -top-3 h-full w-full rounded-xl border"
								style={{
									borderColor: "rgba(255,255,255,0.14)",
									background: "rgba(255,255,255,0.04)"
								}}
							/>
							<div className="relative glass-brand rounded-xl p-5">
								<div className="flex items-center justify-between">
									<span className="text-[13px] font-medium text-white/90">
										Restyling sito · Fenwick &amp; Rade
									</span>
									{/* <StatusBadge status="review" /> */}
								</div>
								<div className="mt-4 h-px w-full bg-white/12" />
								<dl className="mt-4 grid grid-cols-3 gap-4">
									{[
										["Deliverable", "12"],
										["Da approvare", "3"],
										["File", "48"]
									].map(([k, v]) => (
										<div key={k}>
											<dt className="text-[11px] uppercase tracking-wide text-white/55">{k}</dt>
											<dd className="tnum mt-1 text-[22px] font-semibold text-white">{v}</dd>
										</div>
									))}
								</dl>
							</div>

							{/* floating approval chip */}
							{/* <Float className="absolute -right-5 -bottom-5" delay={0.4} distance={7}>
								<div className="flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-lg">
									<span
										className="grid size-5 place-items-center rounded-full"
										style={{ background: "var(--success-bg)", color: "var(--success-text)" }}
									>
										<SealCheck size={12} weight="fill" />
									</span>
									<span className="text-[12px] font-medium text-text-primary">
										Homepage approvata
									</span>
								</div>
							</Float> */}
						</div>

						{/* mini testimonial */}
						<figure className="mt-16 border-l-2 pl-5" style={{ borderColor: "var(--accent)" }}>
							{/* <Quotes size={20} weight="fill" style={{ color: "var(--accent)" }} /> */}
							<blockquote className="mt-2 text-[14.5px] leading-relaxed text-white/85">
								Prima passavo il lunedì a mettere insieme i pezzi. Ora apro Harbor e so già a che
								punto siamo.
							</blockquote>
							<figcaption className="mt-3 flex items-center gap-2.5">
								<img
									src="https://picsum.photos/seed/harbor-giada/80/80"
									alt=""
									width={30}
									height={30}
									className="size-7.5 rounded-full object-cover"
									loading="lazy"
								/>
								<span className="text-[12.5px] text-white/70">
									Giada Ferretti · Fenwick &amp; Rade
								</span>
							</figcaption>
						</figure>
					</div>

					<p className="text-2sm text-white/50">
						© 2026 Harbor. Fatto per chi lavora con i clienti ogni giorno.
					</p>
				</div>
			</aside>

			{/* Right — form */}
			<div className="order-1 flex flex-col px-6 py-8 sm:px-10 lg:order-2 lg:px-14">
				<header className="flex items-center justify-between">
					{/* logo shown here only on mobile (left panel hidden) */}
					<Link to="/" aria-label="Harbor, home" className="lg:invisible">
						{/* <Logo /> */}
					</Link>
					{/* <ThemeToggle /> */}
				</header>

				<div className="mx-auto flex w-full max-w-100 flex-1 flex-col justify-center py-12">
					<div className="mb-8">
						<h1 className="text-3xl font-semibold tracking-[-0.01em] text-text-primary">
							Accedi
						</h1>
						<p className="mt-2 text-sm leading-relaxed text-text-secondary">
							Bentornato. Riprendi da dove tu e i tuoi clienti eravate rimasti.
						</p>
					</div>

					<LoginForm />

					<p className="mt-8 text-[13px] text-text-secondary">
						Non hai ancora un account?
						<br />
						<Link to="/" className="font-medium text-accent underline-offset-2 hover:underline">
							Contatta il team di Harbor per iniziare.
						</Link>
					</p>
				</div>

				<footer className="flex items-center gap-2 text-2sm text-text-muted">
					{/* <ShieldCheck size={15} />s */}
					Connessione cifrata. Vedono i tuoi progetti solo le persone che inviti.
				</footer>
			</div>
		</main>
	);
}
