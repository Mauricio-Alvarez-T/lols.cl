// Carga los documentos editables del sitio (src/content/sitio/<clave>.json) y los valida contra su
// esquema (src/esquemas/sitio.ts) al construir: un JSON que no cumple hace fallar el build y el sitio
// anterior sigue arriba, igual que con las obras. Los escribe la Bóveda (docs/editor-visual.md § Documentos).
import { documentos, type ClaveDocumento } from '../esquemas/sitio';
import empresaJson from '../content/sitio/empresa.json';

const crudos: Record<ClaveDocumento, unknown> = {
	empresa: empresaJson,
};

export function cargar<K extends ClaveDocumento>(clave: K) {
	const r = documentos[clave].safeParse(crudos[clave]);
	if (!r.success) {
		const detalle = r.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`).join('; ');
		throw new Error(`src/content/sitio/${clave}.json no cumple su esquema: ${detalle}`);
	}
	return r.data;
}
