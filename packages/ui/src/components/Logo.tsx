import { tv, type VariantProps } from "tailwind-variants";
import { AnchorIcon } from "../icons";

const logo = tv({
	slots: {
		root: "inline-flex items-center gap-2.5",
		icon: "grid place-items-center rounded-[7px] p-1.5",
		text: "text-[17px] font-semibold tracking-[-0.01em]"
	},
	variants: {
		variant: {
			light: {
				icon: "bg-white/12",
				text: "text-white"
			},
			dark: {
				icon: "bg-primary",
				text: "text-black"
			}
		}
	},
	defaultVariants: {
		variant: "light"
	}
});

export type LogoVariants = VariantProps<typeof logo>;
export interface LogoProps extends LogoVariants {
  showText?: boolean;
}

export const Logo = ({ variant, showText = true }: LogoProps) => {
	const { root, icon, text } = logo({ variant });

	return (
		<span className={root()}>
			<span className={icon()}>
				<AnchorIcon className="size-5 text-white" />
			</span>
			{showText && <span className={text()}>Harbor</span>}
		</span>
	);
};
