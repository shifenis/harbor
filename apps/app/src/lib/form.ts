import { revalidateLogic, useForm } from "@tanstack/react-form";

/**
 * Wrapper attorno a `useForm` con validazione "submit-then-change" condivisa:
 * prima del primo submit non valida (mode: "submit"), dopo il submit valida
 * in realtime su ogni change (modeAfterSubmission: "change").
 *
 * I validatori vanno passati come `onDynamic` (non `onChange`/`onSubmit`):
 * `revalidateLogic` instrada tutto sul validatore dinamico.
 *
 * `validationLogic` resta sovrascrivibile per casi particolari.
 *
 * La firma `typeof useForm` preserva l'inferenza dei generics al call-site.
 */
export const useAppForm: typeof useForm = (options) => {
	return useForm({
		validationLogic: revalidateLogic({
			mode: "submit",
			modeAfterSubmission: "change"
		}),
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		...(options as any)
	});
};
