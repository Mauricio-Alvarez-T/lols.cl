// Fotos reales que se suben desde la Bóveda (src/content/sitio/fotos.json, bloque 3a; docs/editor-visual.md § Fotos).
// Cada lugar con foto apunta a un «medio»; mientras `archivo` está vacío el sitio muestra la imagen referencial
// marcada (src/data/referencia.ts). Los archivos los publica la Bóveda en public/sitio/fotos/<archivo>-<800|1600>.webp
// (scripts/verificar-contenido.mjs revisa que estén).
import { cargar } from './sitio';
import type { Medio } from '../esquemas/sitio';

export type { Medio };
export const fotos = cargar('fotos');

/** El atributo para marcar el lugar de una foto en el editor visual (data-ed-doc + data-ed-derivado). */
export const DOC_FOTOS = 'fotos';

const url = (m: Medio, ancho: 800 | 1600) => `/sitio/fotos/${m.archivo}-${ancho}.webp`;

/**
 * src y srcset de una foto publicada. `ancho` es el de la versión de 1600 (una foto de 800 a 1600 px no se agranda:
 * su "-1600" mide lo que mide), así que los descriptores salen del ancho real.
 */
export function imagenDe(m: Medio) {
	const chico = Math.min(800, m.ancho);
	const srcset = m.ancho > 800 ? `${url(m, 800)} ${chico}w, ${url(m, 1600)} ${m.ancho}w` : `${url(m, 800)} ${chico}w`;
	return { src: url(m, m.ancho > 800 ? 1600 : 800), srcset, alt: m.alt, width: m.ancho, height: m.alto };
}
