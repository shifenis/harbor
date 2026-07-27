import * as React from "react";
type IconProps = React.SVGProps<SVGSVGElement> & {
	size?: number;
};

export const AnchorIcon = (props: IconProps) => (
	<svg
		width={props.size ?? 15}
		height={props.size ?? 15}
		viewBox="0 0 16 16"
		fill="none"
		{...props}
	>
		<circle cx="8" cy="3" r="1.9" stroke="currentColor" strokeWidth="1.3" />
		<path
			d="M8 5v8M4.5 8H11.5M4 10.5a4 4 0 0 0 8 0"
			stroke="currentColor"
			strokeWidth="1.3"
			strokeLinecap="round"
		/>
	</svg>
);
