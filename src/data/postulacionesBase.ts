// La ESTRUCTURA de las postulaciones de "Trabaja con nosotros" (Marcos, 09-10-2026): grupos, cargos y preguntas por
// su id, y el VALOR de cada opción. Es lo que valida public/api/postulacion.php (vía /api/cargos.json) y lo que llega en
// el correo: por eso queda en el código. Los TEXTOS (nombres, bajadas, preguntas y etiquetas de las opciones) se editan
// desde la Bóveda: src/content/sitio/cargos.json, con el esquema que src/esquemas/sitio.ts arma a partir de esto.
//
// Agregar o quitar un cargo, una pregunta o una opción se hace aquí (y en cargos.json); la Bóveda solo cambia textos.
// En obra todos los oficios llevan la pregunta compartida «¿Ha tenido personas a cargo?» (A_CARGO).

export interface PreguntaBase {
	id: string;
	/** valores de las opciones, en orden (lo que se envía y valida el PHP) */
	valores: string[];
	varias?: boolean;
}

export interface CargoBase {
	id: string;
	/** nombre de hoy, para el título del campo en la Bóveda (el que se ve sale del JSON) */
	etiqueta: string;
	/** preguntas propias del cargo (las de En obra van después de A_CARGO) */
	preguntas: PreguntaBase[];
}

export interface GrupoBase {
	id: 'en-obra' | 'profesionales';
	etiqueta: string;
	cvObligatorio: boolean;
	/** los cargos del grupo llevan una descripción corta (texto) */
	conTexto: boolean;
	/** los cargos del grupo llevan además la pregunta compartida A_CARGO, primero */
	conACargo: boolean;
	cargos: CargoBase[];
}

const SI_NO = ['si', 'no'];

export const A_CARGO: PreguntaBase = { id: 'a-cargo', valores: ['no', 'hasta-5', '6-15', 'mas-15'] };

export const estructura: GrupoBase[] = [
	{
		id: 'en-obra',
		etiqueta: 'En obra',
		cvObligatorio: false,
		conTexto: false,
		conACargo: true,
		cargos: [
			{ id: 'capataz', etiqueta: 'Capataz', preguntas: [] },
			{ id: 'carpintero', etiqueta: 'Carpintero', preguntas: [] },
			{ id: 'albanil', etiqueta: 'Albañil', preguntas: [] },
			{ id: 'enfierrador', etiqueta: 'Enfierrador', preguntas: [] },
			{ id: 'soldador', etiqueta: 'Soldador', preguntas: [{ id: 'certificacion', valores: SI_NO }] },
			{ id: 'electricista', etiqueta: 'Electricista', preguntas: [{ id: 'licencia-sec', valores: ['a', 'b', 'c', 'd', 'no'] }] },
			{ id: 'jornal', etiqueta: 'Jornal', preguntas: [] },
		],
	},
	{
		id: 'profesionales',
		etiqueta: 'Profesionales y oficina técnica',
		cvObligatorio: true,
		conTexto: true,
		conACargo: false,
		cargos: [
			{
				id: 'jefe-de-obra',
				etiqueta: 'Jefe de obra',
				preguntas: [
					{ id: 'titulo', valores: ['constructor-civil', 'ingeniero-constructor', 'arquitecto', 'otro'] },
					{ id: 'anios-dirigiendo', valores: ['menos-2', '2-5', 'mas-5'] },
				],
			},
			{ id: 'prevencionista', etiqueta: 'Prevencionista de riesgos', preguntas: [{ id: 'titulo', valores: ['tecnico', 'ingeniero', 'otro'] }] },
			{ id: 'arquitecto', etiqueta: 'Arquitecto', preguntas: [{ id: 'obras', valores: SI_NO }] },
			{ id: 'administrativo', etiqueta: 'Administrativo', preguntas: [{ id: 'constructora', valores: SI_NO }] },
		],
	},
];
