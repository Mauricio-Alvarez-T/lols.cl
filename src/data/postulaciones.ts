// Postulaciones de "Trabaja con nosotros" (Marcos, 09-10-2026): dos grupos, "En obra" y
// "Profesionales y oficina técnica". Al elegir uno se ven sus cargos; al apretar "Postular"
// aparece un formulario corto con los datos de la persona, sus años de experiencia y una o dos
// preguntas simples de ESE cargo (no es lo mismo un arquitecto que un carpintero). Así las
// postulaciones llegan separadas por cargo.
//
// En obra van los oficios sin especialidad (carpintero, albañil…); el CV es opcional, porque
// muchos maestros no tienen. En profesionales el CV es obligatorio.
//
// Los cargos son los que nombró Marcos; las PREGUNTAS DE CADA CARGO SON DE EJEMPLO hasta que
// las revise la jefatura (se muestran marcadas hasta que en la Bóveda se marque «revisadas»). El
// servidor valida las respuestas con estos mismos datos (src/pages/api/cargos.json.ts →
// /api/cargos.json → public/api/postulacion.php).
//
// Estructura (ids y valores) en src/data/postulacionesBase.ts; textos en src/content/sitio/cargos.json
// (editables desde la Bóveda). Este archivo los junta y mantiene la API de siempre.
import { A_CARGO, estructura, type PreguntaBase } from './postulacionesBase';
import { cargar } from './sitio';

/** [valor que se envía, texto que se ve] */
export type Opcion = [valor: string, texto: string];

export interface Pregunta {
	id: string;
	texto: string;
	opciones: Opcion[];
	/** true = puede marcar varias (opcional); si no, una sola y es obligatoria */
	varias?: boolean;
}

export interface Cargo {
	/** también es el enlace del cargo: /trabaja-con-nosotros/#<id> */
	id: string;
	nombre: string;
	texto?: string;
	preguntas: Pregunta[];
}

export interface Grupo {
	id: 'en-obra' | 'profesionales';
	nombre: string;
	bajada: string;
	cvObligatorio: boolean;
	cargos: Cargo[];
}

/** Pregunta de todos los cargos */
export const aniosExperiencia: Opcion[] = [
	['menos-1', 'Menos de 1 año'],
	['1-3', '1 a 3 años'],
	['3-5', '3 a 5 años'],
	['5-10', '5 a 10 años'],
	['mas-10', 'Más de 10 años'],
];

// Preguntas simples, una o dos por cargo (Marcos, 09-10-2026: "más tranqui", como título y años
// dirigiendo obras para el jefe de obra). En obra todos preguntan si ha tenido gente a cargo.
const textos = cargar('cargos');
/** false mientras la jefatura no revise las preguntas de ejemplo (el formulario las muestra marcadas). */
export const preguntasRevisadas = textos.revisadas;

const pregunta = (b: PreguntaBase, t: { texto: string; opciones: Record<string, string> }): Pregunta => ({
	id: b.id,
	texto: t.texto,
	opciones: b.valores.map((v): Opcion => [v, t.opciones[v]]),
	...(b.varias ? { varias: true } : {}),
});

export const grupos: Grupo[] = estructura.map((g) => ({
	id: g.id,
	nombre: textos.grupos[g.id].nombre,
	bajada: textos.grupos[g.id].bajada,
	cvObligatorio: g.cvObligatorio,
	cargos: g.cargos.map((c): Cargo => {
		const t = textos.cargos[c.id] as { nombre: string; texto?: string; preguntas?: Record<string, { texto: string; opciones: Record<string, string> }> };
		return {
			id: c.id,
			nombre: t.nombre,
			...(t.texto !== undefined ? { texto: t.texto } : {}),
			preguntas: [...(g.conACargo ? [pregunta(A_CARGO, textos.aCargo)] : []), ...c.preguntas.map((p) => pregunta(p, t.preguntas![p.id]))],
		};
	}),
}));

/** nombre del campo de una pregunta en el formulario */
export const campoPregunta = (cargo: Cargo, p: Pregunta) => `p-${cargo.id}-${p.id}${p.varias ? '[]' : ''}`;
