import * as z from "zod";

export const zodConfig = () =>
	z.config({
		customError: (error) => {
      console.log(error);
			switch (error.code) {
				case "invalid_format":
					return error.format === "email" ? "Email non valida" : error.message;
        case 'too_small':
          return `Il campo deve contenere almeno ${error.minimum} caratteri`;
			}
		}
	});
