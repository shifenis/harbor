import { forwardRef, useId } from "react";
import { cn } from "tailwind-variants";

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
	label: string;
	hint?: string;
	error?: string;
};

// Label above, hint below, error below. Never placeholder-as-label.
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
	{ label, hint, error, id, className, ...props },
	ref
) {
	const auto = useId();
	const inputId = id ?? auto;
	const hintId = `${inputId}-hint`;
	const errId = `${inputId}-err`;



	return (
		<div className="grid gap-2">
			<label htmlFor={inputId} className="text-base font-medium text-foreground">
				{label}
			</label>
			<input
				ref={ref}
				id={inputId}
				aria-invalid={error ? true : undefined}
				aria-describedby={cn(hint && hintId, error && errId) || undefined}
				className={cn(
					"h-11 rounded-lg border bg-white px-3.5 text text-foreground",
					"placeholder:text-muted-foreground",
					"transition-colors duration-150",
					"focus:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 text-sm placeholder:text-sm",
					error ? "border-error" : "border-stone-300 hover:border-stone-400",
					className
				)}
				{...props}
			/>
			{hint && !error && (
				<p id={hintId} className="text-sm text-text-muted">
					{hint}
				</p>
			)}
			{error && (
				<p id={errId} className="text-sm font-medium text-error">
					{error}
				</p>
			)}
		</div>
	);
});
