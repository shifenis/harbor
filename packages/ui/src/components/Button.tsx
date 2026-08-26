import { useLayoutEffect, useEffect, useRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";
import { useMinimumLoading } from "../lib/useMinimumLoading";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const STEEP = "cubic-bezier(0.85,0,0.15,1)";
const MORPH_MS = 300;

const button = tv({
	base:
		"relative inline-flex items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-lg" +
		" " +
		"font-medium [will-change:scale] transition-all ease-in duration-150" +
		" " +
		"motion-reduce:transition-none" +
		" " +
		"[&>svg]:size-4.5" +
		" " +
		"has-[>svg:only-child]:aspect-square has-[>svg:only-child]:p-0! has-[>svg:only-child]:rounded-full has-[>svg:only-child]:shrink-0" +
		" " +
		"active:scale-95 disabled:pointer-events-none disabled:opacity-60 disabled:text-muted select-none",
	variants: {
		color: {
			primary:
				"btn-surface [--button-color:var(--color-primary)] bg-primary text-primary-foreground hover:bg-primary-hover " +
				"disabled:border disabled:border-strong disabled:shadow-none",
			secondary:
				"btn-surface [--button-color:var(--color-secondary)] bg-secondary text-secondary-foreground hover:brightness-110",
			ghost: "text-secondary hover:bg-muted hover:text-primary px-1! disabled:hover:bg-transparent",
			destructive:
				"btn-surface [--button-color:var(--color-error)] bg-error text-error-foreground hover:brightness-105",
			link: "text-primary hover:text-primary-hover disabled:text-muted px-0! pointer-events-auto disabled:pointer-events-none cursor-pointer",
			warning:
				"btn-surface [--button-color:var(--color-warning)] bg-warning text-warning-foreground hover:brightness-105"
		},
		size: {
			sm: "h-9 px-3.5 text-2sm",
			md: "h-11 px-5 text-sm",
			lg: "h-12 px-6 text-base"
		}
	},
	defaultVariants: {
		size: "md",
		color: "primary"
	}
});
export type ButtonVariants = VariantProps<typeof button>;

export interface ButtonProps
	extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color">, ButtonVariants {
	children?: ReactNode;
	className?: string;
	loading?: boolean;
	/**
	 * Minium time in ms to show the loading state, useful to avoid flickering on fast requests. The button will stay in loading state for at least this time, even if the request finishes
	 * even if the request finishes quickly, maintaining a smooth transition. Default 500ms.
	 */
	minLoadingMs?: number;
}

export const Button = ({
	color,
	size,
	className,
	children,
	loading = false,
	minLoadingMs = 500,
	disabled,
	...props
}: ButtonProps) => {
	const isLoading = useMinimumLoading(loading, minLoadingMs);
	const ref = useRef<HTMLButtonElement>(null);
	const animRef = useRef<Animation | null>(null);
	const mounted = useRef(false);
	const prevIsLoading = useRef(isLoading);

	useIsoLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;

		const measureFull = () => {
			const s = el.style;
			const w = s.width;
			const ml = s.marginLeft;
			const mr = s.marginRight;
			s.width = "auto";
			s.marginLeft = "0";
			s.marginRight = "0";
			const width = el.offsetWidth;
			s.width = w;
			s.marginLeft = ml;
			s.marginRight = mr;
			return width;
		};

		if (!mounted.current) {
			mounted.current = true;
			return;
		}

		if (prevIsLoading.current === isLoading) return;
		prevIsLoading.current = isLoading;
		el.classList.add("mx-auto");

		const current = el.getBoundingClientRect().width;
		animRef.current?.cancel();

		const full = measureFull();
		const square = el.offsetHeight;
		const to = isLoading ? square : full;

		if (typeof el.animate !== "function") {
			// Fallback senza WAAPI: applica lo stato finale, niente animazione.
			el.style.width = isLoading ? `${square}px` : "";
			return;
		}

		el.style.width = `${to}px`;
		const anim = el.animate([{ width: `${current}px` }, { width: `${to}px` }], {
			duration: MORPH_MS,
			easing: STEEP,
			fill: "backwards"
		});
		animRef.current = anim;
		anim.onfinish = () => {
			if (!isLoading) el.style.width = "";
			animRef.current = null;
		};

		return () => {
			anim.onfinish = null;
		};
	}, [isLoading, children, size]);

	return (
		<button
			ref={ref}
			className={
				button({ color, size, className }) + (isLoading ? " rounded-lg! animate-spin" : "")
			}
			style={{
				transitionTimingFunction: STEEP,
				animationDuration: "1.3s",
				animationDelay: isLoading ? "0.3s" : "0s"
			}}
			disabled={disabled || isLoading}
			aria-busy={isLoading}
			data-loading={isLoading || undefined}
			{...props}
		>
			<span
				className={
					"inline-flex items-center gap-2 transition-[opacity,transform] duration-150 " +
					"motion-reduce:transition-none " +
					(isLoading ? "scale-75 opacity-0" : "scale-100 opacity-100")
				}
				aria-hidden={isLoading}
			>
				{children}
			</span>
		</button>
	);
};
