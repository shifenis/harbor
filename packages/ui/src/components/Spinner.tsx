import type { SVGProps } from "react";

/**
 * Spinner circolare che eredita colore (`currentColor`) e dimensione (`1em`,
 * scala col font-size del contenitore). Usato dentro Button per lo stato loading.
 */
export const Spinner = ({ className, ...props }: SVGProps<SVGSVGElement>) => {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			role="status"
			aria-label="Caricamento"
			className={["size-[1.25em] animate-spin motion-reduce:animate-none", className]
				.filter(Boolean)
				.join(" ")}
			{...props}
		>
			<circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
			<path
				d="M21 12a9 9 0 0 0-9-9"
				stroke="currentColor"
				strokeWidth="2.5"
				strokeLinecap="round"
			/>
		</svg>
	);
};
