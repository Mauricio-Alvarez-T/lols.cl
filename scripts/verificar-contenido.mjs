// Documentos editables del sitio (src/content/sitio/*.json; docs/editor-visual.md § Documentos). Revisa:
//   - que haya exactamente un JSON por documento de src/esquemas/sitio.ts (ni de más ni de menos);
//   - que cada uno cumpla su esquema y esté en forma canónica: JSON.stringify(x, null, 2) + '\n', LF,
//     que es como lo escribe la Bóveda (así publicar sin cambios no reescribe nada);
//   - que src/esquemas/sitio.schema.json (la copia que lee la Bóveda) sea la que sale del esquema.
//
//   node scripts/verificar-contenido.mjs              (deploy: sale con 1 si algo falla)
//   node scripts/verificar-contenido.mjs --escribir   (regenera sitio.schema.json después de cambiar el esquema)
//
// Node 24 carga el .ts directamente (quita los tipos); no hace falta compilar.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { z } from 'astro/zod';
import { documentos } from '../src/esquemas/sitio.ts';

const DIR = 'src/content/sitio';
const SCHEMA = 'src/esquemas/sitio.schema.json';
const canonico = (x) => JSON.stringify(x, null, 2) + '\n';
const errores = [];

// Versión del contrato con la Bóveda: súbela solo si un cambio deja de ser compatible con lo que la
// Bóveda ya sabe validar (una palabra clave nueva del JSON Schema, un `x-*` nuevo).
const generado = {
	version: 1,
	documentos: Object.fromEntries(
		Object.entries(documentos).map(([clave, esquema]) => {
			const s = z.toJSONSchema(esquema);
			delete s.$schema;
			return [clave, s];
		}),
	),
};

const archivos = readdirSync(DIR).filter((f) => f !== '.gitkeep');
const claves = Object.keys(documentos);
for (const f of archivos) {
	const clave = f.replace(/\.json$/, '');
	if (!f.endsWith('.json') || !claves.includes(clave)) errores.push(`${DIR}/${f}: no es un documento de src/esquemas/sitio.ts`);
}
for (const clave of claves) {
	const ruta = `${DIR}/${clave}.json`;
	let texto;
	try {
		texto = readFileSync(ruta, 'utf8');
	} catch {
		errores.push(`${ruta}: falta`);
		continue;
	}
	let datos;
	try {
		datos = JSON.parse(texto);
	} catch (e) {
		errores.push(`${ruta}: JSON roto (${e.message})`);
		continue;
	}
	const r = documentos[clave].safeParse(datos);
	if (!r.success) for (const i of r.error.issues) errores.push(`${ruta}: ${i.path.join('.') || '(raíz)'}: ${i.message}`);
	if (texto !== canonico(datos)) errores.push(`${ruta}: no está en forma canónica (JSON.stringify(x, null, 2) + salto de línea, LF)`);
}

// Los servicios del documento son los de src/data/empresa.ts (y del formulario PHP), en el mismo orden.
const slugsCodigo = [...readFileSync('src/data/empresa.ts', 'utf8').matchAll(/\{ slug: '([a-z0-9-]+)', nombre:/g)].map((m) => m[1]);
const slugsDoc = Object.keys(z.toJSONSchema(documentos.servicios).properties ?? {});
if (JSON.stringify(slugsCodigo) !== JSON.stringify(slugsDoc)) {
	errores.push(`servicios: el esquema trae ${slugsDoc.join(', ')} y src/data/empresa.ts ${slugsCodigo.join(', ')}`);
}

if (process.argv.includes('--escribir')) {
	writeFileSync(SCHEMA, canonico(generado));
	console.log(`verificar-contenido: ${SCHEMA} regenerado`);
} else {
	let commiteado = '';
	try {
		commiteado = readFileSync(SCHEMA, 'utf8').replaceAll('\r\n', '\n');
	} catch {}
	if (commiteado !== canonico(generado)) errores.push(`${SCHEMA}: no coincide con src/esquemas/sitio.ts (node scripts/verificar-contenido.mjs --escribir)`);
}

if (errores.length) {
	for (const e of errores) console.error('verificar-contenido: ' + e);
	process.exit(1);
}
console.log(`verificar-contenido: ${claves.length} documento(s) OK`);
