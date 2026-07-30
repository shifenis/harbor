import { tv, type VariantProps } from "tailwind-variants";
import { AnchorIcon } from "../icons";

const logo = tv({
	slots: {
		root: "inline-flex items-center gap-2.5",
		icon: "grid place-items-center rounded-[7px] p-1.5",
		text: "whitespace-nowrap text-[17px] font-semibold tracking-[-0.01em] transition-opacity duration-150"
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
		},
		showText: {
			true: { text: "opacity-100 delay-150" },
			false: { text: "w-0 overflow-hidden opacity-0" }
		}
	},
	defaultVariants: {
		variant: "light",
		showText: true
	}
});

export type LogoVariants = VariantProps<typeof logo>;
export interface LogoProps extends LogoVariants {
  showText?: boolean;
}

export const Logo = ({ variant, showText = true }: LogoProps) => {
	const { root, icon, text } = logo({ variant, showText });

	return (
		<span className={root()}>
			<span className={icon()}>
				<AnchorIcon className="size-5 text-white" />
			</span>
			<span className={text()}>Harbor</span>
		</span>
	);
};
