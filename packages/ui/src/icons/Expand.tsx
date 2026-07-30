import React, { useState } from "react";
import { cn } from "../lib";

export const Expand = (iconProps: React.SVGProps<SVGSVGElement>) => {
	const [isHovered, setIsHovered] = useState(false);

	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="24"
			height="24"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className={cn("arrow", iconProps.className)}
			style={{ cursor: "pointer", overflow: "visible" }}
			onMouseEnter={() => setIsHovered(true)}
			onMouseLeave={() => setIsHovered(false)}
			{...iconProps}
		>
			<style>
				{`
				@keyframes push {
					0% { transform: translateX(0); }
					30% { transform: translateX(3px); }
					60% { transform: translateX(0); }
					100% { transform: translateX(0); }
				}
				
				@keyframes widen {
					0% { transform: scaleY(1); }
					30% { transform: scaleY(1.25); }
					60% { transform: scaleY(1); }
					100% { transform: scaleY(1); }
				}
				`}
			</style>
			{/* rettangolo invisibile che allarga l'area cliccabile senza generare bordi */}
			<rect x="0" y="0" width="24" height="24" fill="transparent" stroke="none" />
			<path d="M3 5v14" />
			<g style={isHovered ? { animation: "push 1.2s ease-in-out infinite" } : undefined}>
				<path d="M21 12H7" />
				<path
					style={
						isHovered
							? { animation: "widen 1.2s ease-in-out infinite", transformOrigin: "21px 12px" }
							: undefined
					}
					d="m15 18 6-6-6-6"
				/>
			</g>
		</svg>
	);
};
