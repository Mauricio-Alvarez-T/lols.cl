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
import { A_CARGO, estructura, type PreguntaBase } from '../data/postulacionesBase.ts';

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

// ─── Bloque 2: servicios, textos comunes y páginas ───
// Un texto que todavía no está decidido queda VACÍO (''): el sitio muestra el ejemplo de src/data/ejemplos.ts con el
// marcador [PENDIENTE] y el build de lols.cl falla hasta completarlo (igual que antes, pero ahora se completa desde la
// Bóveda). Sin `minLength`: en la Bóveda, vacío no es «falta», es «pendiente».
const LINEA_O_VACIO = /^(?:|\S(?:[^\n\r]*\S)?)$/;
const AYUDA_PENDIENTE = 'Vacío: el sitio muestra un ejemplo marcado [PENDIENTE] y no puede salir a lols.cl.';
const pendiente = (max: number, titulo: string, ayuda?: string) =>
	z
		.string()
		.max(max)
		.regex(LINEA_O_VACIO)
		.meta({ title: titulo, description: ayuda ? `${ayuda} ${AYUDA_PENDIENTE}` : AYUDA_PENDIENTE, 'x-formato': 'linea' });

// Los tres servicios vigentes (don Luis, 08-10-2026), por su slug: el mismo de src/data/empresa.ts y del formulario PHP
// (scripts/verificar-contenido.mjs revisa que calcen). El nombre y el ícono quedan en el código.
const servicio = (nombre: string) =>
	z
		.strictObject({
			problema: pendiente(120, `Titular de ${nombre}`, 'El problema del cliente que este servicio resuelve.'),
			resumen: pendiente(220, `Resumen de ${nombre}`, 'Cómo lo resuelve LOLS, en dos líneas.'),
		})
		.meta({ title: nombre });

export const esquemaServicios = z
	.strictObject({
		construccion: servicio('Construcción'),
		'montaje-industrial': servicio('Montaje industrial'),
		electricidad: servicio('Electricidad'),
	})
	.meta({ title: 'Servicios' });

const paso = (n: number) =>
	z
		.strictObject({ titulo: pendiente(60, `Paso ${n}`), texto: pendiente(200, `Detalle del paso ${n}`) })
		.meta({ title: `Paso ${n} de «Cómo trabajamos»` });

export const esquemaComun = z
	.strictObject({
		contacto: texto(60, 'Título de la franja de contacto', 'Va al final de casi todas las páginas, junto a «Solicitar cotización».'),
		proceso: z.tuple([paso(1), paso(2), paso(3), paso(4)]).meta({ title: 'Cómo trabajamos (Cotizar)' }),
	})
	.meta({ title: 'Textos comunes' });

const motivo = (n: number) =>
	z
		.strictObject({ titulo: pendiente(60, `Beneficio ${n}`), texto: pendiente(200, `Detalle del beneficio ${n}`) })
		.meta({ title: `Beneficio ${n} (Trabaja con nosotros)` });

export const esquemaPaginas = z
	.strictObject({
		proyectos: z
			.strictObject({ titulo: texto(80, 'Título de Proyectos'), bajada: pendiente(200, 'Bajada de Proyectos', 'Una frase sobre el portafolio.') })
			.meta({ title: 'Página Proyectos' }),
		servicios: z
			.strictObject({ titulo: texto(80, 'Título de Servicios'), bajada: pendiente(200, 'Bajada de Servicios', 'Una frase que presente los servicios.') })
			.meta({ title: 'Página Servicios' }),
		contacto: z.strictObject({ titulo: texto(80, 'Título de Contacto') }).meta({ title: 'Página Contacto' }),
		cotizar: z
			.strictObject({ titulo: texto(80, 'Título de Cotizar'), bajada: texto(300, 'Bajada de Cotizar') })
			.meta({ title: 'Página Cotizar' }),
		trabaja: z
			.strictObject({
				titulo: texto(80, 'Título de Trabaja con nosotros', 'Con un punto verde al final (no lo escribas).'),
				bajada: pendiente(200, 'Bajada de Trabaja con nosotros', 'Una frase para postulantes.'),
				motivos: z.tuple([motivo(1), motivo(2)]).meta({ title: 'Lo que ofrecemos' }),
			})
			.meta({ title: 'Página Trabaja con nosotros' }),
		error404: z
			.strictObject({ titulo: texto(80, 'Título de la página de error'), bajada: texto(160, 'Bajada de la página de error') })
			.meta({ title: 'Página de error (404)' }),
	})
	.meta({ title: 'Páginas' });

// ─── Bloque 4: equipamiento ───
// Las 6 categorías por su clave (el pictograma y las fotos siguen en el código: src/data/empresa.ts y referencia.ts).
// Cada una con su lista de ítems: la primera LISTA de largo variable del contrato (`items` + minItems/maxItems); en la
// Bóveda se agregan, quitan y ordenan en el panel, y cada ítem se puede escribir en el lugar.
const itemsEquipo = (titulo: string) =>
	z
		.array(texto(80, 'Ítem'))
		.min(1)
		.max(15)
		.meta({ title: `Qué incluye: ${titulo}`, description: 'Sin cantidades y sin repetir el nombre de la categoría.' });
const categoria = (titulo: string) =>
	z.strictObject({ titulo: texto(40, `Nombre de la categoría (${titulo})`), items: itemsEquipo(titulo) }).meta({ title: titulo });
const tipoAndamio = (n: number) =>
	z
		.strictObject({ nombre: texto(40, `Tipo ${n}`), texto: texto(160, `Detalle del tipo ${n}`) })
		.meta({ title: `Tipo de andamio ${n}` });

export const esquemaEquipamiento = z
	.strictObject({
		titulo: texto(60, 'Título de la sección', 'En la página Empresa.'),
		categorias: z
			.strictObject({
				alzaprimas: categoria('Alzaprimas y vigas'),
				moldajes: categoria('Moldajes'),
				andamios: z
					.strictObject({
						titulo: texto(40, 'Nombre de la categoría (Andamios)'),
						items: itemsEquipo('Andamios'),
						tipos: z.tuple([tipoAndamio(1), tipoAndamio(2), tipoAndamio(3)]).meta({ title: 'Tipos de andamio (con foto)' }),
					})
					.meta({ title: 'Andamios' }),
				maquinaria: categoria('Maquinaria'),
				vehiculos: categoria('Vehículos'),
				seguridad: categoria('Seguridad'),
			})
			.meta({ title: 'Categorías' }),
	})
	.meta({ title: 'Equipamiento' });

// ─── Bloque 5: cargos de "Trabaja con nosotros" ───
// La estructura (ids y valores, que valida el PHP) sale de src/data/postulacionesBase.ts; aquí solo los TEXTOS. El
// esquema se arma desde esa estructura: un cargo, pregunta u opción nueva se agrega allá y aparece aquí sola.
const opcionesDe = (p: PreguntaBase, titulo: string) =>
	z.strictObject(Object.fromEntries(p.valores.map((v) => [v, texto(60, `Opción «${v}»`)]))).meta({ title: `Opciones: ${titulo}` });
const preguntaDe = (p: PreguntaBase, titulo: string) =>
	z.strictObject({ texto: texto(120, `Pregunta: ${titulo}`), opciones: opcionesDe(p, titulo) }).meta({ title: titulo });

export const esquemaCargos = z
	.strictObject({
		revisadas: z.boolean().meta({
			title: 'Preguntas revisadas por la jefatura',
			description: 'Marcada: el formulario deja de mostrar el aviso [PENDIENTE] de las preguntas de ejemplo.',
		}),
		grupos: z
			.strictObject(
				Object.fromEntries(
					estructura.map((g) => [
						g.id,
						z.strictObject({ nombre: texto(60, `Nombre del grupo «${g.etiqueta}»`), bajada: texto(200, `Bajada del grupo «${g.etiqueta}»`) }).meta({ title: `Grupo «${g.etiqueta}»` }),
					]),
				),
			)
			.meta({ title: 'Grupos' }),
		aCargo: preguntaDe(A_CARGO, 'personas a cargo (todos los oficios de En obra)'),
		cargos: z
			.strictObject(
				Object.fromEntries(
					estructura.flatMap((g) =>
						g.cargos.map((c) => [
							c.id,
							z
								.strictObject({
									nombre: texto(60, `Nombre del cargo «${c.etiqueta}»`),
									...(g.conTexto ? { texto: texto(160, `Descripción de «${c.etiqueta}»`) } : {}),
									...(c.preguntas.length
										? { preguntas: z.strictObject(Object.fromEntries(c.preguntas.map((p) => [p.id, preguntaDe(p, `${c.etiqueta} · ${p.id}`)]))).meta({ title: `Preguntas de «${c.etiqueta}»` }) }
										: {}),
								})
								.meta({ title: `Cargo «${c.etiqueta}»` }),
						]),
					),
				),
			)
			.meta({ title: 'Cargos' }),
	})
	.meta({ title: 'Cargos (Trabaja con nosotros)' });

// ─── Bloque 3a: fotos y banners ───
// Cada foto es un «medio»: la Bóveda la recibe, la limpia (sin datos de la cámara), pide las dos llaves de las portadas
// de obras («no se reconoce a nadie» + aprobación de quien publica) y la publica como
// public/sitio/fotos/<archivo>-<800|1600>.webp. Aquí solo queda a qué archivo apunta cada lugar: la Bóveda escribe
// este documento sola (nadie escribe `archivo` a mano). `archivo` vacío = todavía no hay foto real: el sitio muestra
// la imagen referencial marcada (src/data/referencia.ts). `x-ancho-min` es el ancho mínimo que la Bóveda exige al subir.
const ARCHIVO_MEDIO = /^$|^[a-z0-9]+(?:-[a-z0-9]+)*\.[0-9a-f]{8}$/;
const medio = (titulo: string, anchoMin: 800 | 1600, ayuda: string) =>
	z
		.strictObject({
			archivo: z.string().regex(ARCHIVO_MEDIO).meta({ title: 'Archivo publicado' }),
			alt: z.string().max(200).meta({ title: 'Qué se ve en la foto' }),
			ancho: z.int().min(0).max(4000).meta({ title: 'Ancho (px)' }),
			alto: z.int().min(0).max(4000).meta({ title: 'Alto (px)' }),
		})
		.meta({ title: titulo, description: ayuda, 'x-formato': 'medio', 'x-ancho-min': anchoMin });
const banner = (pagina: string) => medio(`Banner de ${pagina}`, 1600, `La foto ancha de arriba de ${pagina}. Al menos 1600 px de ancho.`);
const fotoServicio = (nombre: string) =>
	medio(nombre, 1600, 'Va en el mosaico de servicios (Inicio y Servicios) y arriba de la página del servicio. Al menos 1600 px de ancho.');
const fotoEquipo = (nombre: string, donde: string) => medio(nombre, 800, `${donde} Al menos 800 px de ancho.`);

export const esquemaFotos = z
	.strictObject({
		banners: z
			.strictObject({
				servicios: banner('la página Servicios'),
				proyectos: banner('la página Proyectos'),
				cotizar: banner('la página Cotizar'),
				contacto: banner('la página Contacto'),
				privacidad: banner('la página Privacidad'),
				error: banner('la página «no encontrada» (error 404)'),
			})
			.meta({ title: 'Banners de las páginas' }),
		servicios: z
			.strictObject({
				construccion: fotoServicio('Construcción'),
				'montaje-industrial': fotoServicio('Montaje industrial'),
				electricidad: fotoServicio('Electricidad'),
			})
			.meta({ title: 'Fotos de los servicios' }),
		equipamiento: z
			.strictObject({
				alzaprimas: fotoEquipo('Alzaprimas y vigas', 'Foto de la categoría en el mosaico de Equipamiento (página Empresa).'),
				moldajes: fotoEquipo('Moldajes', 'Foto de la categoría en el mosaico de Equipamiento (página Empresa).'),
				andamios: fotoEquipo('Andamios', 'Foto de la categoría en el mosaico de Equipamiento (página Empresa).'),
				maquinaria: fotoEquipo('Maquinaria', 'Foto de la categoría en el mosaico de Equipamiento (página Empresa).'),
				vehiculos: fotoEquipo('Vehículos', 'Foto de la categoría en el mosaico de Equipamiento (página Empresa).'),
				seguridad: fotoEquipo('Seguridad', 'Foto de la categoría en el mosaico de Equipamiento (página Empresa).'),
			})
			.meta({ title: 'Fotos del equipamiento' }),
		andamios: z
			.strictObject({
				multidireccional: fotoEquipo('Andamio tipo 1', 'Foto del primer tipo de andamio, en el detalle de Andamios.'),
				saliente: fotoEquipo('Andamio tipo 2', 'Foto del segundo tipo de andamio, en el detalle de Andamios.'),
				movil: fotoEquipo('Andamio tipo 3', 'Foto del tercer tipo de andamio, en el detalle de Andamios.'),
			})
			.meta({ title: 'Fotos de los tipos de andamio' }),
	})
	.meta({ title: 'Fotos y banners' });

export type Medio = z.infer<ReturnType<typeof medio>>;

// ─── Bloque 6: videos del sitio ───
// Los tres videos de fondo (portada, Empresa, Trabaja con nosotros). Misma forma que una foto: la Bóveda recibe un MP4
// H.264, le saca el audio y los datos del teléfono sin recomprimirlo, y publica public/sitio/videos/<archivo>.mp4 más su
// portada (un cuadro del video) como <archivo>-<800|1600>.webp. `ancho`/`alto` son los del video (como se ve).
// `archivo` vacío = el video de stock referencial (src/data/referencia.ts), que no puede salir a lols.cl.
const video = (titulo: string, ayuda: string) =>
	z
		.strictObject({
			archivo: z.string().regex(ARCHIVO_MEDIO).meta({ title: 'Archivo publicado' }),
			alt: z.string().max(200).meta({ title: 'Qué se ve en el video' }),
			ancho: z.int().min(0).max(4000).meta({ title: 'Ancho (px)' }),
			alto: z.int().min(0).max(4000).meta({ title: 'Alto (px)' }),
		})
		.meta({ title: titulo, description: ayuda, 'x-formato': 'video', 'x-ancho-min': 1280 });
const AYUDA_VIDEO = 'MP4 de 2 a 60 segundos, de al menos 1280 px de ancho y hasta 5 MB, sin sonido (la Bóveda le saca el audio).';
export const esquemaVideos = z
	.strictObject({
		portada: video('Video de la portada', `El fondo de la primera pantalla de Inicio. ${AYUDA_VIDEO}`),
		empresa: video('Video de Empresa', `El fondo de arriba de la página Empresa. ${AYUDA_VIDEO}`),
		trabaja: video('Video de Trabaja con nosotros', `El fondo de arriba de Trabaja con nosotros. ${AYUDA_VIDEO}`),
	})
	.meta({ title: 'Videos del sitio' });
export type MedioVideo = z.infer<ReturnType<typeof video>>;

// ─── Bloque 6: política de privacidad ───
// Todo el documento es de administración (es texto legal). Las secciones son una LISTA DE OBJETOS (título + párrafos):
// se agregan, quitan y ordenan en la Bóveda. Cada párrafo es una línea; `{empresa}` se reemplaza por la razón social del
// documento `empresa` (así no se copia el dato legal en dos lugares). Mientras `revisada` sea false, la página va marcada
// [PENDIENTE] y el build de lols.cl falla: la publica en el dominio real recién quien vea lo legal.
const PARRAFO = /^(?:[^\s{}]|\{empresa\})(?:(?:[^\n\r{}]|\{empresa\})*(?:[^\s{}]|\{empresa\}))?$/;
const parrafo = z
	.string()
	.min(1)
	.max(1500)
	.regex(PARRAFO)
	.meta({ title: 'Párrafo', 'x-formato': 'linea' });
const seccionPrivacidad = z
	.strictObject({
		titulo: texto(100, 'Título de la sección'),
		parrafos: z
			.array(parrafo)
			.min(1)
			.max(8)
			.meta({ title: 'Párrafos', description: 'Escribe {empresa} donde va la razón social: el sitio pone la de «Datos de la empresa».' }),
	})
	.meta({ title: 'Sección' });

export const esquemaPrivacidad = z
	.strictObject({
		revisada: admin(
			z.boolean().meta({
				title: 'Texto revisado por quien ve lo legal',
				description: 'Marcada: la página deja de mostrarse como borrador [PENDIENTE] y puede salir a lols.cl.',
			}),
		),
		secciones: admin(z.array(seccionPrivacidad).min(1).max(20).meta({ title: 'Secciones' })),
	})
	.meta({ title: 'Política de privacidad' });

export type Privacidad = z.infer<typeof esquemaPrivacidad>;

/** Todos los documentos editables, por clave (= nombre del archivo en src/content/sitio/). */
export const documentos = {
	empresa: esquemaEmpresa,
	inicio: esquemaInicio,
	servicios: esquemaServicios,
	comun: esquemaComun,
	paginas: esquemaPaginas,
	equipamiento: esquemaEquipamiento,
	cargos: esquemaCargos,
	fotos: esquemaFotos,
	privacidad: esquemaPrivacidad,
	videos: esquemaVideos,
} as const;

export type ClaveDocumento = keyof typeof documentos;
