import { meQuery } from "#/lib/queries/auth";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";

type ImageProfileProps = {
	onImageClicked?: () => void;
};

export const ImageProfile = ({ onImageClicked }: ImageProfileProps) => {
	const { data: me } = useSuspenseQuery(meQuery());

	const image = me?.image;
	const name = me?.name ?? "";
	const isClickable = typeof onImageClicked === "function";

	if (!isClickable) {
		return <ImageVisualizer image={image} name={name} />;
	}

	return (
		<button
			type="button"
			onClick={onImageClicked}
			aria-label={name ? `Modifica immagine profilo di ${name}` : "Modifica immagine profilo"}
			className="group relative inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
		>
			<ImageVisualizer image={image} name={name} />

			<span
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
			>
				<span className="flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm">
					<Pencil className="size-4" />
				</span>
			</span>
		</button>
	);
};

type ImageVisualizerProps = {
	image?: string | null;
	name: string;
};

const ImageVisualizer = ({ image, name }: ImageVisualizerProps) => {
	const initials = obtainInitials(name);

	if (image) {
		return (
			<img
				src={image}
				alt={name ? `Immagine profilo di ${name}` : "Immagine profilo"}
				className="size-10 rounded-full object-cover ring-2 ring-default"
			/>
		);
	}

	return (
		<div className="inline-flex size-10 items-center justify-center overflow-hidden rounded-full bg-neutral-200 ring-2 ring-muted-foreground">
			<span className="text-body font-medium">{initials}</span>
		</div>
	);
};

const obtainInitials = (name: string) => {
	if (!name.trim()) return "";

	return name
		.trim()
		.split(/\s+/)
		.map((part) => part[0] ?? "")
		.join("")
		.slice(0, 2)
		.toUpperCase();
};
