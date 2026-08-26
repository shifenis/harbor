import { Dialog } from "#/components/Dialog";
import { useAppForm } from "#/lib/form";
import { useCreateOrganization } from "#/lib/queries/organizations";
import { XIcon, type XIconHandle } from "@animateicons/react/lucide";
import { Button, Field, cn, getFieldError } from "@repo/ui";
import { useStore } from "@tanstack/react-form";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";

type CreateOrganizationProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

const OPEN_ANIMATION_DELAY_MS = 200;

const formSchema = z.object({
	name: z.string().trim().min(2, "Minimo 2 caratteri"),
	slug: z
		.string()
		.trim()
		.refine(
			(v) => v === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v),
			{ message: "Solo lettere minuscole, numeri e trattini (es. acme-spa)" }
		)
		.refine((v) => v === "" || v.length >= 2, { message: "Minimo 2 caratteri" })
});

export function CreateOrganization({ open, onOpenChange }: CreateOrganizationProps) {
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [confirmingClose, setConfirmingClose] = useState(false);
	const { mutateAsync, isPending, reset: resetMutation } = useCreateOrganization();

	const form = useAppForm({
		defaultValues: {
			name: "",
			slug: ""
		},
		validators: {
			onDynamic: formSchema
		},
		onSubmit: async ({ value }) => {
			setSubmitError(null);
			try {
				await mutateAsync({
					name: value.name,
					slug: value.slug?.trim() ? value.slug.trim() : undefined
				});
				onOpenChange(false);
			} catch (error) {
				setSubmitError(
					error instanceof Error ? error.message : "Errore durante la creazione del cliente"
				);
			}
		}
	});

	const values = useStore(form.store, (s) => s.values);
	const isDirty = values.name.trim().length > 0 || values.slug.trim().length > 0;

	useEffect(() => {
		if (open) return;
		form.reset();
		resetMutation();
		setSubmitError(null);
		setConfirmingClose(false);
	}, [open, form, resetMutation]);

	const handleOpenChange = (next: boolean) => {
		if (next) {
			onOpenChange(true);
			return;
		}
		if (isPending) return;
		if (confirmingClose) {
			setConfirmingClose(false);
			onOpenChange(false);
			return;
		}
		if (isDirty) {
			setConfirmingClose(true);
			return;
		}
		onOpenChange(false);
	};

	const forceClose = () => {
		setConfirmingClose(false);
		onOpenChange(false);
	};

	return (
		<Dialog.Root open={open} onOpenChange={handleOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay />
				<Dialog.Content>
					<Dialog.Title>Crea nuovo cliente</Dialog.Title>
					<AnimatedCloseButton
						open={open}
						className="absolute top-3 right-3"
						onClick={() => handleOpenChange(false)}
					/>

					{confirmingClose ? (
						<div className="grid gap-4 mt-4">
							<p className="text-sm text-foreground">
								Ci sono modifiche non salvate. Chiudere comunque?
							</p>
							<div className="flex flex-row justify-end gap-2">
								<Button type="button" color="ghost" onClick={() => setConfirmingClose(false)}>
									Continua modifica
								</Button>
								<Button type="button" color="destructive" onClick={forceClose}>
									Chiudi comunque
								</Button>
							</div>
						</div>
					) : (
						<form
							className="grid gap-5 mt-4"
							onSubmit={(e) => {
								e.preventDefault();
								e.stopPropagation();
								void form.handleSubmit();
							}}
						>
							{submitError && (
								<div className="rounded-md bg-red-50 p-3 text-sm text-red-800">{submitError}</div>
							)}

							<form.Field name="name">
								{({ state, handleBlur, handleChange }) => (
									<Field
										label="Nome cliente"
										placeholder="Acme S.p.A."
										autoComplete="off"
										error={getFieldError(state.meta.errors)}
										value={state.value}
										onBlur={handleBlur}
										onChange={(e) => handleChange(e.target.value)}
									/>
								)}
							</form.Field>

							<form.Field name="slug">
								{({ state, handleBlur, handleChange }) => (
									<Field
										label="Slug"
										placeholder="acme-spa"
										hint="Opzionale — se vuoto, generato dal nome."
										autoComplete="off"
										error={getFieldError(state.meta.errors)}
										value={state.value ?? ""}
										onBlur={handleBlur}
										onChange={(e) => handleChange(e.target.value)}
									/>
								)}
							</form.Field>

							<div className="flex flex-row justify-end">
								<Button type="submit" color="primary" loading={isPending}>
									Crea cliente
								</Button>
							</div>
						</form>
					)}
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

type AnimatedCloseButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
	open: boolean;
};

function AnimatedCloseButton({ open, className, ...props }: AnimatedCloseButtonProps) {
	const iconRef = useRef<XIconHandle | null>(null);
	const mountedRef = useRef(true);
	const [revealed, setRevealed] = useState(false);

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	useEffect(() => {
		if (!open) {
			setRevealed(false);
			return;
		}
		let cancelled = false;
		const timer = window.setTimeout(() => {
			if (cancelled || !mountedRef.current) return;
			setRevealed(true);
			try {
				iconRef.current?.startAnimation();
			} catch {
				// motion controls not ready — icon will still fade in via `revealed`.
			}
		}, OPEN_ANIMATION_DELAY_MS);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [open]);

	return (
		<button
			type="button"
			aria-label="Chiudi"
			className={cn(
				"grid size-8 place-items-center rounded-md text-muted-foreground",
				"cursor-pointer transition-colors duration-100 hover:bg-muted hover:text-foreground",
				"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
				className
			)}
			{...props}
		>
			<XIcon
				ref={iconRef}
				size={20}
				className={cn("transition-opacity duration-150", revealed ? "opacity-100" : "opacity-0")}
			/>
		</button>
	);
}
