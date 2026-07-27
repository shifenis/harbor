import { AnchorIcon } from "../icons";

export const Logo = () => (
	<span className="inline-flex items-center gap-2.5">
		<span className="grid place-items-center rounded-[7px] bg-white/12 text-white p-1.5">
			<AnchorIcon className="size-5 text-white" />
		</span>

		<span className="text-[17px] font-semibold tracking-[-0.01em] text-white">Harbor</span>
	</span>
);
