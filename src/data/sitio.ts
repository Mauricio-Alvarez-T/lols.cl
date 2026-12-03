// Carga los documentos editables del sitio (src/content/sitio/<clave>.json) y los valida contra su
// esquema (src/esquemas/sitio.ts) al construir: un JSON que no cumple hace fallar el build y el sitio
// anterior sigue arriba, igual que con las obras. Los escribe la Bóveda (docs/editor-visual.md § Documentos).
import { documentos, type ClaveDocumento } from '../esquemas/sitio';
import empresaJson from '../content/sitio/empresa.json';
import inicioJson from '../content/sitio/inicio.json';
import serviciosJson from '../content/sitio/servicios.json';
import comunJson from '../content/sitio/comun.json';
import paginasJson from '../content/sitio/paginas.json';
import equipamientoJson from '../content/sitio/equipamiento.json';
import cargosJson from '../content/sitio/cargos.json';
import fotosJson from '../content/sitio/fotos.json';
import privacidadJson from '../content/sitio/privacidad.json';
import videosJson from '../content/sitio/videos.json';

const crudos: Record<ClaveDocumento, unknown> = {
	empresa: empresaJson,
	inicio: inicioJson,
	servicios: serviciosJson,
	comun: comunJson,
	paginas: paginasJson,
	equipamiento: equipamientoJson,
	cargos: cargosJson,
	fotos: fotosJson,
	privacidad: privacidadJson,
	videos: videosJson,
};

/** Parte una línea en lo de antes, lo resaltado y lo de después (sin resalte si no aparece tal cual). */
export function partirResalte(texto: string, resalte: string) {
	const i = texto.indexOf(resalte);
	return i < 0 ? { antes: texto, resalte: '', despues: '' } : { antes: texto.slice(0, i), resalte, despues: texto.slice(i + resalte.length) };
}

export function cargar<K extends ClaveDocumento>(clave: K) {
	const r = documentos[clave].safeParse(crudos[clave]);
	if (!r.success) {
		const detalle = r.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`).join('; ');
		throw new Error(`src/content/sitio/${clave}.json no cumple su esquema: ${detalle}`);
	}
	return r.data;
}
