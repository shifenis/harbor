import { useMatches } from "@tanstack/react-router";

export const useCurrentSectionTitle = (): string | null =>
	useMatches({
		select: (matches) => {
			for (let i = matches.length - 1; i >= 0; i--) {
				const sectionTitle = matches[i]?.staticData.sectionTitle;
				if (sectionTitle) return sectionTitle;
			}

			return null;
		}
	});
