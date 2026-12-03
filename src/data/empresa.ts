// Datos de la empresa. Los valores viven en src/content/sitio/empresa.json y se editan desde la
// Bóveda (Etapa B del editor visual; esquema en src/esquemas/sitio.ts). Este archivo mantiene la
// forma de siempre para el resto del sitio. Fuente de cada dato: docs/brief.md § 4.
//   - Dirección, teléfono, correo, RUT y razón social: Marcos (octubre de 2026). Oficina en Rodolfo
//     Philippi 36 desde el 19-10-2026; teléfono nuevo desde el 19-11-2026, solo WhatsApp.
//   - Horario y correo (también recibe las postulaciones): don Luis, 08-10-2026.
//   - Mutual: hoy no se muestra (Seguridad salió el 20-10-2026); queda para cuando se vuelva a pedir.
import type { NombrePictograma } from './pictogramas';
import { cargar } from './sitio';

const doc = cargar('empresa');

export const empresa = {
	razonSocial: doc.razonSocial,
	rut: doc.rut,
	lema: doc.lema,
	directrices: doc.directrices,
	direccion: { valor: doc.direccion },
	// Con `soloWhatsapp` el sitio no ofrece «Llamar» y lo dice junto al número. Mientras `pendiente`
	// tenga texto, el pie muestra el marcador y el build de producción (lols.cl) falla.
	telefono: { valor: doc.telefono, soloWhatsapp: doc.soloWhatsapp, pendiente: null as string | null },
	correo: { valor: doc.correo },
	horario: doc.horario,
	mutual: doc.mutual,
	// Número de WhatsApp (formato 56XXXXXXXXX): el mismo del teléfono (19-11-2026), sin «+» ni espacios.
	whatsapp: doc.telefono.replace(/\D/g, '') as string | null,
};

// Año de fundación (reunión con don Luis, 2026). Los años de trayectoria se calculan al
// construir el sitio, así que se actualizan solos cada año con el siguiente deploy.
export const fundacion = doc.fundacion;
export const aniosTrayectoria = new Date().getFullYear() - fundacion;

// Equipamiento propio. Cuatro categorías salen del inventario de la Bóveda LOLS (categorías
// ANDAMIOS, ALZAPRIMAS, MOLDAJES y MAQUINARIA; ítems del catálogo de marzo de 2026). Vehículos
// y seguridad vienen de la reunión con don Luis. El camión con pluma está en el inventario
// (ítem 115, camión Hyundai con pluma hidráulica).
// Sin cantidades y sin repetir en cada ítem el nombre de la categoría (don Luis, 08-10-2026).
// Un ítem con `revisar` se muestra marcado hasta que se confirme que es equipo propio.
// `tipos`: variantes con foto de ejemplo (src/data/referencia.ts, mismas claves).
export interface CategoriaEquipo {
	clave: string;
	titulo: string;
	pictograma: NombrePictograma;
	tipos?: { clave: string; nombre: string; texto: string }[];
	items: (string | { texto: string; revisar: string })[];
}

export const equipamiento: CategoriaEquipo[] = [
	{
		clave: 'alzaprimas',
		titulo: 'Alzaprimas y vigas',
		pictograma: 'alzaprima',
		items: ['Cerradas de 1,9 a 3,5 m', 'Telescópicas de hasta 6,6 m', 'Vigas de 3 a 4 m', 'Vigas PERI'],
	},
	{
		clave: 'moldajes',
		titulo: 'Moldajes',
		pictograma: 'moldaje',
		items: ['Paneles fenólicos de 10 × 60 a 60 × 150 cm', 'Esquineros y ángulos', 'Alineadores de 3 y 6 m', 'Separadores de muro, pernos y tuercas', 'Cabezales, trípodes y escuadras de muro'],
	},
	{
		clave: 'andamios',
		titulo: 'Andamios',
		pictograma: 'andamio',
		// Sin "tipo europeo" (Marcos, 08-10-2026): los tipos que se usan en Chile y que calzan con las
		// piezas del inventario de la Bóveda.
		tipos: [
			{ clave: 'multidireccional', nombre: 'Multidireccional', texto: 'Verticales, horizontales y diagonales para armar en altura alrededor de la obra.' },
			{ clave: 'saliente', nombre: 'Saliente', texto: 'Apoyado en ménsulas, para trabajar en el borde de losas y fachadas.' },
			{ clave: 'movil', nombre: 'Móvil', texto: 'Torre sobre ruedas que se traslada por la obra, para interiores y terminaciones.' },
		],
		items: ['Patas regulables', 'Bandejas, tablones y escaleras', 'Malla de seguridad'],
	},
	{
		clave: 'maquinaria',
		titulo: 'Maquinaria',
		pictograma: 'maquinaria',
		items: ['Grúa horquilla de 5 t', 'Bombas de hormigón y hormigoneras', 'Elevadores de 4 a 12 m', 'Mini retroexcavadora', 'Cortadora y dobladora de fierro', 'Placa compactadora y soldadora', 'Contenedores de oficina, baño y bodega para la faena'],
	},
	{
		clave: 'vehiculos',
		titulo: 'Vehículos',
		pictograma: 'vehiculo',
		items: ['Camión con pluma', 'Camiones', 'Camionetas'],
	},
	{
		clave: 'seguridad',
		titulo: 'Seguridad',
		pictograma: 'seguridad',
		items: ['Elementos de protección personal (EPP)', 'Equipos de seguridad para faena'],
	},
];

export const telefonoHref = (t: string) => 'tel:' + t.replace(/[^\d+]/g, '');

// Tarjeta de contacto (vCard) para «Guardar en mis contactos» del pie (Marcos, 11-11-2026). Va
// dentro del enlace (data:) y no como archivo .vcf: el deploy solo publica extensiones conocidas
// (scripts/cpanel-deploy.sh, ESTATICOS) y sumar una pide tocar el script fijado del servidor.
export const contactoVcardHref = () => {
	const [calle, ciudad = ''] = empresa.direccion.valor.split(', ');
	const tarjeta = [
		'BEGIN:VCARD',
		'VERSION:3.0',
		'FN:LOLS Ingeniería',
		`ORG:${empresa.razonSocial}`,
		`TEL;TYPE=${empresa.telefono.soloWhatsapp ? 'CELL' : 'WORK,VOICE'}:${empresa.telefono.valor.replace(/[^\d+]/g, '')}`,
		...(empresa.telefono.soloWhatsapp ? ['NOTE:Solo WhatsApp (no recibe llamadas)'] : []),
		`EMAIL;TYPE=WORK:${empresa.correo.valor}`,
		`ADR;TYPE=WORK:;;${calle};${ciudad};;;Chile`,
		'URL:https://lols.cl',
		'END:VCARD',
	].join('\r\n');
	return 'data:text/vcard;charset=utf-8,' + encodeURIComponent(tarjeta + '\r\n');
};

export const whatsappHref = (mensaje = 'Hola, quisiera cotizar un proyecto con LOLS Ingeniería.') =>
	`https://wa.me/${empresa.whatsapp ?? ''}?text=${encodeURIComponent(mensaje)}`;

// Textos institucionales del sitio de 2018 (brief § 4).
export const valores = [
	{ titulo: 'Esfuerzo', texto: null },
	{ titulo: 'Creatividad', texto: null },
	{ titulo: 'Responsabilidad', texto: null },
];

export interface Servicio {
	slug: string;
	nombre: string;
	icono: 'construccion' | 'montaje' | 'mantencion' | 'electricidad' | 'datos' | 'muebles';
	// null hasta tener el texto real (en el sitio de 2018 ningún servicio tenía descripción).
	problema: string | null; // qué problema del cliente resuelve (patrón Arup)
	resumen: string | null;
}

// Servicios vigentes (don Luis, 08-10-2026): salen Mantención, Voz y datos y Muebles. El problema y el resumen se
// editan desde la Bóveda (src/content/sitio/servicios.json); vacío = pendiente (el sitio muestra el ejemplo marcado).
const docServicios = cargar('servicios');
const textosServicio = (slug: keyof typeof docServicios) => ({
	problema: docServicios[slug].problema || null,
	resumen: docServicios[slug].resumen || null,
});
export const servicios: Servicio[] = [
	{ slug: 'construccion', nombre: 'Construcción', icono: 'construccion', ...textosServicio('construccion') },
	{ slug: 'montaje-industrial', nombre: 'Montaje industrial', icono: 'montaje', ...textosServicio('montaje-industrial') },
	{ slug: 'electricidad', nombre: 'Electricidad', icono: 'electricidad', ...textosServicio('electricidad') },
];

export const servicioPorSlug = (slug: string) => servicios.find((s) => s.slug === slug)!;

// Servicios agrupados por lo que el cliente necesita, no por especialidad (patrón Ramboll).
// La agrupación es una propuesta de diseño: se muestra marcada para que don Luis la confirme.
export const necesidades = [
	{ titulo: 'Construir', servicios: ['construccion'] },
	{ titulo: 'Instalar', servicios: ['montaje-industrial', 'electricidad'] },
];
export const necesidadesRevisar = 'agrupación propuesta; confirmar';

// Menú principal: las 4 secciones que tienen casi todos los sitios del rubro
// (docs/investigacion-secciones.md). Seguridad se sacó el 20-10-2026: don Luis no quiere detallarla
// por ahora (la página está en el historial de git si se vuelve a pedir).
// Trabaja con nosotros también va arriba (Marcos, 19-10-2026): LOLS busca gente seguido y desde
// el pie casi no se encontraba. Antes de Contacto, para que Contacto y Cotizar queden juntos.
export const navegacion = [
	{ href: '/proyectos/', texto: 'Proyectos' },
	{ href: '/servicios/', texto: 'Servicios' },
	{ href: '/empresa/', texto: 'Empresa' },
	{ href: '/trabaja-con-nosotros/', texto: 'Trabaja con nosotros' },
	{ href: '/contacto/', texto: 'Contacto' },
];
// Sin Proveedores (Marcos, 08-10-2026): una sección de compras puede hacer pensar que LOLS vende.
