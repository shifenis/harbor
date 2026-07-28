import { ScriptOnce } from "@tanstack/react-router";
import { createContext, useEffect, useState, useContext } from "react";

type Theme = "dark" | "light" | "system";

type ThemeProviderState = {
	theme: Theme;
	resolvedTheme: "dark" | "light";
	setTheme: (theme: Theme) => void;
};

const ThemeProviderContext = createContext<ThemeProviderState | undefined>(undefined);

const VALID_THEMES: Theme[] = ["light", "dark", "system"];

const isTheme = (value: string | null): value is Theme => {
	return value !== null && VALID_THEMES.includes(value as Theme);
};

const getResolvedTheme = (theme: Theme) => {
	if (theme !== "system") return theme;
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const applyTheme = (theme: Theme) => {
	const resolvedTheme = getResolvedTheme(theme);
	const root = window.document.documentElement;
	root.setAttribute("data-theme", resolvedTheme);
};

const createThemeScript = (storageKey: string, defaultTheme: Theme) => `
	(function() {
		const stored = localStorage.getItem('${storageKey}');
		const theme = ['light', 'dark', 'system'].includes(stored) ? stored : '${defaultTheme}';
		const resolvedTheme = theme === 'system'
			? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
			: theme;

		document.documentElement.setAttribute('data-theme', resolvedTheme);
	})()
`;

export function ThemeProvider({
	children,
	defaultTheme = "system",
	storageKey = "ui-theme"
}: {
	children: React.ReactNode;
	defaultTheme?: Theme;
	storageKey?: string;
}) {
	const [theme, setThemeState] = useState<Theme>(defaultTheme);
	const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">(
		defaultTheme === "dark" ? "dark" : "light"
	);

	useEffect(() => {
		const stored = localStorage.getItem(storageKey);
		if (isTheme(stored) && stored !== theme) setThemeState(stored);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [storageKey]);

	useEffect(() => {
		const nextResolved = getResolvedTheme(theme);
		setResolvedTheme(nextResolved);
		applyTheme(theme);

		if (theme !== "system") return;

		const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
		const onSystemThemeChange = () => {
			setResolvedTheme(getResolvedTheme("system"));
			applyTheme("system");
		};
		mediaQuery.addEventListener("change", onSystemThemeChange);

		return () => {
			mediaQuery.removeEventListener("change", onSystemThemeChange);
		};
	}, [theme]);

	const setTheme = (theme: Theme) => {
		localStorage.setItem(storageKey, theme);
		setThemeState(theme);
	};

	return (
		<ThemeProviderContext.Provider value={{ theme, resolvedTheme, setTheme }}>
			<ScriptOnce key={`theme-provider-script-${storageKey}`}>{createThemeScript(storageKey, defaultTheme)}</ScriptOnce>
			{children}
		</ThemeProviderContext.Provider>
	);
}

export const useTheme = () => {
	const context = useContext(ThemeProviderContext);
	if (context === undefined) throw new Error("useTheme must be used within a ThemeProvider");
	return context;
};
