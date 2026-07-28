import { useTheme } from "#/lib/queries/providers/theme-provider";
import { Button } from "@repo/ui";

export const ThemeSwitcher = () => {
	const { resolvedTheme, setTheme } = useTheme();
	const isDark = resolvedTheme === "dark";

	const toggleTheme = () => {
		setTheme(isDark ? "light" : "dark");
	};

	return (
		<Button color="link" onClick={toggleTheme} aria-label="Toggle theme">
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				width="24"
				height="24"
				style={{
					transform: isDark ? "rotate(40deg)" : "rotate(90deg)",
					transition: "transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)"
				}}
			>
				{/* Maschera per scavare la luna calante */}
				<mask id="moon-mask">
					<rect x="0" y="0" width="100%" height="100%" fill="white" />
					<circle
						cx={isDark ? "18" : "25"}
						cy={isDark ? "6" : "2"}
						r="6"
						fill="black"
						style={{ transition: "cx 0.4s ease, cy 0.4s ease" }}
					/>
				</mask>

				{/* Cerchio centrale (Sole / Corpo della Luna) */}
				<circle
					cx="12"
					cy="12"
					r={isDark ? "8" : "5"}
					fill="currentColor"
					mask="url(#moon-mask)"
					style={{ transition: "r 0.4s ease, fill 0.4s ease" }}
				/>

				{/* Raggi del sole */}
				<g
					stroke={isDark ? "transparent" : "currentColor"}
					strokeWidth="2"
					strokeLinecap="round"
					style={{
						opacity: isDark ? 0 : 1,
						transform: isDark ? "scale(0.5)" : "scale(1)",
						transformOrigin: "center",
						transition: "opacity 0.3s ease, transform 0.4s ease, stroke 0.4s ease"
					}}
				>
					<line x1="12" y1="1" x2="12" y2="3" />
					<line x1="12" y1="21" x2="12" y2="23" />
					<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
					<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
					<line x1="1" y1="12" x2="3" y2="12" />
					<line x1="21" y1="12" x2="23" y2="12" />
					<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
					<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
				</g>
			</svg>
		</Button>
	);
};
