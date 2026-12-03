// Videos del sitio que se suben desde la Bóveda (src/content/sitio/videos.json, bloque 6; docs/editor-visual.md § Videos).
// Mientras `archivo` está vacío el sitio muestra el video de stock referencial (src/data/referencia.ts), con su
// etiqueta, y el build de lols.cl falla. La Bóveda publica public/sitio/videos/<archivo>.mp4 (H.264 sin audio, ≤ 5 MB)
// y su portada <archivo>-<800|1600>.webp (scripts/verificar-contenido.mjs revisa que estén).
import { cargar } from './sitio';
import { videos as referenciales } from './referencia';

export const videosSitio = cargar('videos');
export const DOC_VIDEOS = 'videos';

type Lugar = keyof typeof videosSitio;

/** Lo que VideoFondo necesita, venga el video de la Bóveda o del stock referencial. */
export interface VideoParaFondo {
	alt: string;
	poster: string;
	posterSrcset?: string;
	src720: string;
	src360: string;
	referencial: boolean;
	/** su lugar en videos.json (puntero JSON), para el editor visual */
	marca: string;
}

const url = (archivo: string, sufijo: string) => `/sitio/videos/${archivo}${sufijo}`;

export function videoDe(lugar: Lugar): VideoParaFondo {
	const m = videosSitio[lugar];
	const marca = `/${lugar}`;
	if (!m.archivo) {
		const r = referenciales[lugar];
		return { alt: r.alt, poster: r.poster, src720: r.src720, src360: r.src360, referencial: true, marca };
	}
	// La portada mide lo que el video (no se agranda): su "-1600" puede medir 1280. Descriptores con el ancho real.
	const chico = Math.min(800, m.ancho);
	const posterSrcset = m.ancho > 800 ? `${url(m.archivo, '-800.webp')} ${chico}w, ${url(m.archivo, '-1600.webp')} ${Math.min(1600, m.ancho)}w` : undefined;
	const mp4 = url(m.archivo, '.mp4');
	return { alt: m.alt, poster: url(m.archivo, m.ancho > 800 ? '-1600.webp' : '-800.webp'), posterSrcset, src720: mp4, src360: mp4, referencial: false, marca };
}
