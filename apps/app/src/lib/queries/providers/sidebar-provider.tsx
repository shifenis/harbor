import { createContext, useContext, useState } from "react";

type SideBarProviderProps = {
	isCollapsed: boolean;
	toggle: () => void;
};

const SideBarContext = createContext<SideBarProviderProps | undefined>(undefined);
export const SIDEBAR_COOKIE = "sidebar-collapsed";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export const SideBarProvider = ({
	initialCollapsed = false,
	children
}: {
	initialCollapsed?: boolean;
	children: React.ReactNode;
}) => {
	const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);

	const toggle = () => {
		setIsCollapsed((prev) => {
			const newValue = !prev;
			if (typeof document !== "undefined") {
				document.cookie = `${SIDEBAR_COOKIE}=${newValue}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
			}
			return newValue;
		});
	};

	return (
		<SideBarContext.Provider value={{ isCollapsed, toggle }}>{children}</SideBarContext.Provider>
	);
};

export const useSideBar = () => {
	const context = useContext(SideBarContext);
	if (!context) {
		throw new Error("useSideBar must be used within a SideBarProvider");
	}
	return context;
};
