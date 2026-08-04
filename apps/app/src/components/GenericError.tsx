import { TriangleAlertIcon, type TriangleAlertIconHandle } from "@animateicons/react/lucide";
import { Button, cn } from "@repo/ui";
import { useCanGoBack, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

type ForbiddenProps = {
	children?: React.ReactNode;
	goBackUrl?: string;
	errorCode: number;
	title?: string;
	icon?: React.ReactNode;
	className?: string;
};
const timeout = 3000; // 3 second delay before animating the icon
export function GenericError({
	children,
	goBackUrl,
	errorCode,
	title,
	icon,
	className
}: ForbiddenProps) {
	const router = useRouter();
	const canGoBack = useCanGoBack();
	const iconRef = useRef<TriangleAlertIconHandle>(null);

	useEffect(() => {
		const timeoutId = setInterval(() => {
			if (iconRef.current) {
				iconRef.current.startAnimation();
			}
		}, timeout);

		return () => clearInterval(timeoutId);
	}, []);

	return (
		<div
			className={cn("flex h-full w-full flex-col antialiased overflow-y-hidden", className)}
		>
			<div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-24">
				<div className="max-w-2xl">
					<div className="text-[8rem] font-black leading-none tracking-tighter text-primary sm:text-[12rem] select-none">
						{errorCode}
					</div>

					<div className="flex flex-row items-center gap-8 sm:gap- 8">
						{icon ?? (
							<TriangleAlertIcon className="text-primary" size={42} ref={iconRef} duration={0.8} />
						)}
						<div className="mt-4 border-l-4 border-primary pl-6 sm:pl-8">
							<h1 className="text-2xl font-bold tracking-tight text-muted-foreground sm:text-4xl uppercase">
								{title ?? "OOPS..."}
							</h1>

							<div className="mt-4 max-w-xl text-base leading-relaxed text-foreground">
								{children ??
									"Sembra che tu abbia trovato una pagina che non esiste o non hai accesso a questa risorsa."}
							</div>
						</div>
					</div>

					<div className="mt-10 flex flex-col gap-3 sm:flex-row">
						<Button
							onClick={(e) => {
								e.preventDefault();
								if (canGoBack) {
									router.history.back();
									return;
								}
								router.navigate({ to: goBackUrl ?? "/" });
							}}
						>
							{canGoBack ? "Torna indietro" : "Vai alla Panoramica"}
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
