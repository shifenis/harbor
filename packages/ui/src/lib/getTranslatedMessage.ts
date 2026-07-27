const ZOD_I18N_MESSAGES: Record<string, string> = {
	"Invalid email": "Inserisci un indirizzo email valido",
	Required: "Questo campo è obbligatorio"
};

export function getTranslatedErrorMessage(error: unknown): string {
	if (typeof error === "string") {
		return ZOD_I18N_MESSAGES[error] ?? error;
	}

	if (
		typeof error === "object" &&
		error !== null &&
		"message" in error &&
		typeof error.message === "string"
	) {
		return ZOD_I18N_MESSAGES[error.message] ?? error.message;
	}

	return "Valore non valido";
}
