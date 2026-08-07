import { forwardRef, useId, useState } from "react";
import { cn } from "../lib/cn";
import { EyeClosedIcon, EyeIcon } from "@animateicons/react/lucide";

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
	const [isPasswordVisible, setIsPasswordVisible] = useState(
		props.type === "password" ? false : true
	);
	const auto = useId();
	const inputId = id ?? auto;
	const hintId = `${inputId}-hint`;
	const errId = `${inputId}-err`;

	return (
		<div className="grid gap-2">
			<label htmlFor={inputId} className="text-base font-medium text-foreground">
				{label}
			</label>
			<div className="flex flex-row relative items-center gap-2">
				<input
					ref={ref}
					id={inputId}
					aria-invalid={error ? true : undefined}
					aria-describedby={cn(hint && hintId, error && errId) || undefined}
					className={cn(
						"h-11 rounded-lg border bg-white px-3.5 text text-foreground flex-1 w-full",
						"placeholder:text-muted-foreground",
						"transition-colors duration-150",
						"focus:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 text-sm placeholder:text-sm",
						error ? "border-error" : "border-stone-300 hover:border-stone-400",
						className
					)}
					{...props}
					type={isPasswordVisible ? "text" : props.type}
				/>
				{props.type === "password" &&
					(isPasswordVisible ? (
						<EyeClosedIcon
							className="ml-2 h-5 w-5 cursor-pointer text-muted-foreground absolute right-3"
							onClick={() => setIsPasswordVisible(false)}
						/>
					) : (
						<EyeIcon
							className="ml-2 h-5 w-5 cursor-pointer text-muted-foreground absolute right-3"
							onClick={() => setIsPasswordVisible(true)}
						/>
					))}
			</div>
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
