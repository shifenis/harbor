import { createContext, useContext, useEffect, useState } from "react";

type SideBarProviderProps = {
	isCollapsed: boolean;
	toggle: () => void;
};

const SideBarContext = createContext<SideBarProviderProps | undefined>(undefined);
const STORAGE_KEY = "sidebar-collapsed";

export const SideBarProvider = ({ children }: { children: React.ReactNode }) => {
	const [isCollapsed, setIsCollapsed] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined") return;
		setIsCollapsed(window.localStorage.getItem(STORAGE_KEY) === "true");
	}, []);

	const toggle = () => {
		setIsCollapsed((prev) => {
			const newValue = !prev;
			if (typeof window !== "undefined") {
				window.localStorage.setItem(STORAGE_KEY, newValue.toString());
			}
			return newValue;
		});
	};

	return (
		<SideBarContext.Provider value={{ isCollapsed: isCollapsed, toggle }}>
			{children}
		</SideBarContext.Provider>
	);
};

export const useSideBar = () => {
	const context = useContext(SideBarContext);
	if (!context) {
		throw new Error("useSideBar must be used within a SideBarProvider");
	}
	return context;
};
