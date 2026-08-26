import { Toaster as SonnerToaster, type ToasterProps } from "sonner";

export type AppToasterProps = Omit<ToasterProps, "position" | "closeButton" | "duration"> & {
	theme?: ToasterProps["theme"];
};

export function Toaster({ theme = "light", ...rest }: AppToasterProps) {
	return (
		<SonnerToaster
			theme={theme}
			position="bottom-right"
			closeButton
			duration={4000}
			toastOptions={{
				classNames: {
					toast:
						"bg-card text-foreground border border-border rounded-md shadow-sm",
					title: "text-foreground",
					description: "text-muted-foreground",
					actionButton: "bg-primary text-primary-foreground",
					cancelButton: "bg-muted text-muted-foreground",
					closeButton: "bg-card text-muted-foreground border border-border"
				}
			}}
			{...rest}
		/>
	);
}

export { toast } from "sonner";
export type { ToasterProps } from "sonner";
