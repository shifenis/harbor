import * as RadixDialog from "@radix-ui/react-dialog";
import React from "react";
import { tv, type VariantProps } from "tailwind-variants";

const dialog = tv({
	base:
		"fixed inset-0 z-50 m-auto h-fit max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] overflow-y-auto p-6 shadow-xl outline-none " +
		"will-change-[transform,opacity] motion-reduce:animate-none",
	variants: {
		type: {
			modal:
				"max-w-md rounded-lg border border-border bg-card text-card-foreground " +
				"data-[state=open]:animate-dialog-enter data-[state=closed]:animate-dialog-exit"
		}
	},
	defaultVariants: {
		type: "modal"
	}
});

type DialogCardProps = VariantProps<typeof dialog> & {
	children: React.ReactNode;
};

const DialogCard = React.forwardRef<HTMLDivElement, DialogCardProps>(({ children, type }, ref) => {
	return (
		<RadixDialog.Content ref={ref} className={dialog({ type })}>
			{children}
		</RadixDialog.Content>
	);
});

DialogCard.displayName = "DialogCard";

const Overlay = () => {
	return (
		<RadixDialog.Overlay className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] will-change-[opacity] data-[state=open]:animate-overlay-enter data-[state=closed]:animate-overlay-exit motion-reduce:animate-none" />
	);
};

const Title = ({ children }: { children: React.ReactNode }) => {
	return (
		<RadixDialog.Title className="text-lg font-semibold text-foreground">
			{children}
		</RadixDialog.Title>
	);
};

const Close = ({ children, asChild }: { children: React.ReactNode; asChild?: boolean }) => {
	return (
		<RadixDialog.Close asChild={asChild} className="absolute top-3 right-3 ">
			{children}
		</RadixDialog.Close>
	);
};

export const Dialog = {
	Root: RadixDialog.Root,
	Close: Close,
	Title: Title,
	Portal: RadixDialog.Portal,
	Content: DialogCard,
	Overlay: Overlay,
	Trigger: RadixDialog.Trigger
};
