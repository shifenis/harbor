import { createContext, useContext, useState } from "react";

type SideBarProviderProps = {
	isCollapsed: boolean;
	toggle: () => void;
};

const SideBarContext = createContext<SideBarProviderProps | undefined>(undefined);
const STORAGE_KEY = "sidebar-collapsed";

export const SideBarProvider = ({ children }: { children: React.ReactNode }) => {
	const [isCollapsed, setIsCollapsed] = useState(localStorage.getItem(STORAGE_KEY) === "true");

	const toggle = () => {
    console.log("toggle sidebar");
		setIsCollapsed((prev) => {
			const newValue = !prev;
			localStorage.setItem(STORAGE_KEY, newValue.toString());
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
