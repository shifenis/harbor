import type { ButtonHTMLAttributes, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";

const button = tv({
	base:
		"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg" +
		" " +
		"font-medium transition-[background-color,transform,border-color,color] duration-150" +
		" " +
		"active:translate-y-px disabled:pointer-events-none disabled:opacity-60 disabled:text-muted select-none",
	variants: {
		color: {
			primary:
				"bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm " +
				"disabled:border disabled:border-strong disabled:shadow-none",
			secondary: "border border-strong bg-secondary text-secondary-foreground hover:bg-muted",
			ghost: "text-secondary hover:bg-muted hover:text-primary " + "disabled:hover:bg-transparent",
			destructive: "bg-error text-white hover:brightness-95 shadow-sm"
		},
		size: {
			sm: "h-9 px-3.5 text-[13px]",
			md: "h-11 px-5 text-[14px]",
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
}

export const Button = ({ color, size, className, children, ...props }: ButtonProps) => {
	return (
		<button className={button({ color, size, className })} {...props}>
			{children}
		</button>
	);
};
