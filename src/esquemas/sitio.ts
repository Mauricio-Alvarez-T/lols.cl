// Textos del sitio que se editan desde la Bóveda (Etapa B del editor visual): un documento JSON por
// clave en src/content/sitio/<clave>.json. Este archivo es el contrato: la Bóveda valida contra la
// copia JSON Schema commiteada (src/esquemas/sitio.schema.json, generada desde aquí con
// `node scripts/verificar-contenido.mjs --escribir`; el deploy falla si no coincide).
//
// Reglas para quien agregue campos (docs/editor-visual.md § Documentos):
//   - z.strictObject siempre: un campo de más hace fallar el build.
//   - Cada texto con `texto(max)`: sin espacios al borde, sin saltos de línea, con largo máximo. El
//     JSON Schema no sabe de trim, así que la regla viaja como `x-formato: "linea"` y la Bóveda la aplica.
//   - `x-permiso: "administrar"`: solo quien tiene sitio_web.administrar en la Bóveda lo cambia
//     (datos legales y de contacto).
//   - `title` es la etiqueta del campo en el panel de la Bóveda; `description`, la ayuda.
//   - Lo que no es texto del sitio (navegación, pie, opciones de cotizar, íconos, PHP) queda en el código.
import { z } from 'astro/zod';

const LINEA = /^\S(?:[^\n\r]*\S)?$/;

/** Texto de una línea, sin espacios al borde. */
const texto = (max: number, titulo: string, ayuda?: string) =>
	z
		.string()
		.min(1)
		.max(max)
		.regex(LINEA)
		.meta({ title: titulo, ...(ayuda ? { description: ayuda } : {}), 'x-formato': 'linea' });

const admin = <T extends z.ZodType>(s: T) => s.meta({ ...(s.meta() ?? {}), 'x-permiso': 'administrar' });

export const esquemaEmpresa = z
	.strictObject({
		razonSocial: admin(texto(120, 'Razón social')),
		rut: admin(
			z
				.string()
				.regex(/^\d{1,2}\.\d{3}\.\d{3}-[\dK]$/)
				.meta({ title: 'RUT', description: 'Con puntos y guion, por ejemplo 77.085.560-8.', 'x-formato': 'linea' }),
		),
		fundacion: admin(z.int().min(1900).max(2100).meta({ title: 'Año de fundación' })),
		lema: texto(80, 'Lema', 'Va grande en la portada, con un punto verde al final (no lo escribas).'),
		directrices: texto(160, 'Directrices', 'Título de la página Empresa. Termina en punto.'),
		direccion: admin(texto(120, 'Dirección de la oficina', 'Calle y número, comuna. Sale en el pie, en Contacto y en el mapa.')),
		telefono: admin(
			z
				.string()
				.regex(/^\+56 \d(?: \d{4}){2}$/)
				.meta({ title: 'Teléfono', description: 'Formato +56 9 1234 5678. Es también el número de WhatsApp.', 'x-formato': 'linea' }),
		),
		soloWhatsapp: admin(z.boolean().meta({ title: 'Solo WhatsApp', description: 'Si el número no recibe llamadas: el sitio no ofrece «Llamar».' })),
		correo: admin(
			z
				.string()
				.max(120)
				.regex(/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/)
				.meta({ title: 'Correo', description: 'También recibe las postulaciones.', 'x-formato': 'linea' }),
		),
		horario: texto(80, 'Horario de atención', 'Por ejemplo «Lunes a viernes, de 9:00 a 17:00».'),
		mutual: texto(80, 'Mutualidad', 'Hoy no se muestra en el sitio.'),
	})
	.meta({ title: 'Datos de la empresa' });

export type Empresa = z.infer<typeof esquemaEmpresa>;

// Línea del manifiesto: el texto completo y, dentro de él, la parte que va en verde. Si `resalte` no
// aparece tal cual en `texto`, la línea sale sin verde (no es error: así se puede cambiar uno sin el otro).
const lineaManifiesto = (n: number) =>
	z
		.strictObject({
			texto: texto(90, `Línea ${n}`),
			resalte: texto(40, `En verde (línea ${n})`, 'Una parte del texto de la línea, escrita igual.'),
		})
		.meta({ title: `Línea ${n} del manifiesto` });

const MARCAS_CIFRA = ['', '+'] as const;
const cifra = (n: number) =>
	z
		.strictObject({
			valor: z.int().min(0).max(100000).meta({ title: `Número ${n}` }),
			prefijo: z.enum(MARCAS_CIFRA).meta({ title: 'Signo antes', description: '«+» antes del número, o nada.' }),
			sufijo: z.enum(MARCAS_CIFRA).meta({ title: 'Signo después', description: '«+» después del número, o nada.' }),
			etiqueta: texto(60, `Texto bajo el número ${n}`),
		})
		.meta({ title: `Cifra ${n}` });

export const esquemaInicio = z
	.strictObject({
		ubicacion: texto(40, 'Ubicación', 'Abajo del video de la portada, junto a «Ver proyectos».'),
		manifiesto: z.tuple([lineaManifiesto(1), lineaManifiesto(2), lineaManifiesto(3)]).meta({ title: 'Qué hacemos (tres líneas grandes)' }),
		cifras: z.tuple([cifra(1), cifra(2), cifra(3)]).meta({ title: 'Cifras (franja oscura)' }),
		titulos: z
			.strictObject({
				enObra: texto(40, 'Título «En obra ahora»'),
				confianza: texto(40, 'Título «Han confiado en nosotros»'),
				proximos: texto(40, 'Título «Próximos proyectos»'),
				servicios: texto(40, 'Título «Servicios»'),
			})
			.meta({ title: 'Títulos de las secciones' }),
	})
	.meta({ title: 'Portada' });

export type Inicio = z.infer<typeof esquemaInicio>;

/** Todos los documentos editables, por clave (= nombre del archivo en src/content/sitio/). */
export const documentos = {
	empresa: esquemaEmpresa,
	inicio: esquemaInicio,
} as const;

export type ClaveDocumento = keyof typeof documentos;
