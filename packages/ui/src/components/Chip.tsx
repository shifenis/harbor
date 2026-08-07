import { tv, type VariantProps } from "tailwind-variants";

const chip = tv({
	base: "inline-flex items-center gap-x-1.5 py-1.5 px-3 rounded-full text-xs font-medium",
	variants: {
		color: {
			primary: "bg-primary text-primary-foreground",
			secondary: "bg-secondary text-secondary-foreground",
			destructive: "bg-destructive text-destructive-foreground",
			outline: "border border-primary bg-background text-foreground"
		}
	},
	defaultVariants: { color: "primary" }
});
export type ChipVariants = VariantProps<typeof chip>;
type ChipProps = ChipVariants & { children?: React.ReactNode; className?: string };

export const Chip = (props: ChipProps) => {
	const { color, children, className } = props;
	return <div className={chip({ color, className })}>{children}</div>;
};
