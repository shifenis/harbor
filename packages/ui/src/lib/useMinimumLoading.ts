import { useEffect, useRef, useState } from "react";

/**
 * Mantiene lo stato di loading attivo per almeno `minDurationMs` dal momento
 * in cui è iniziato, anche se la sorgente (es. una chiamata HTTP) si risolve
 * prima. Evita il "flash" fastidioso dello spinner sulle risposte rapide e
 * rende la transizione sempre fluida.
 *
 * @param active   stato reale (es. `isPending` di una mutation)
 * @param minDurationMs durata minima visibile dello spinner (default 500ms)
 * @returns stato di loading "smussato" da usare in UI
 */
export function useMinimumLoading(active: boolean, minDurationMs = 500): boolean {
	const [visible, setVisible] = useState(active);
	const startedAt = useRef<number | null>(null);

	useEffect(() => {
		if (active) {
			startedAt.current = Date.now();
			setVisible(true);
			return;
		}

		// active === false: spegni solo dopo aver rispettato la durata minima.
		if (startedAt.current === null) {
			setVisible(false);
			return;
		}

		const elapsed = Date.now() - startedAt.current;
		const remaining = Math.max(0, minDurationMs - elapsed);

		if (remaining === 0) {
			startedAt.current = null;
			setVisible(false);
			return;
		}

		const timer = setTimeout(() => {
			startedAt.current = null;
			setVisible(false);
		}, remaining);

		return () => clearTimeout(timer);
	}, [active, minDurationMs]);

	return visible;
}
