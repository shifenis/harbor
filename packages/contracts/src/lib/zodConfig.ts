import * as z from "zod";

/**
  - Global Zod configuration for custom error messages and localization.
  - For Future: to be change on runtime, edit this file and re-run the app.
 */
export function zodConfig() {
	z.config({
		localeError: z.locales.it().localeError,
		customError: (error) => {
			switch (error.code) {
				case "invalid_format":
					return error.format === "email" ? "Email non valida" : undefined;
				case "too_small":
					return `Il campo deve contenere almeno ${error.minimum} caratteri`;
				default:
					return undefined;
			}
		}
	});
}
