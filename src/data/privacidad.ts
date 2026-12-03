// Política de privacidad (src/content/sitio/privacidad.json, bloque 6; docs/editor-visual.md § Documentos). Texto legal:
// todo el documento es de administración en la Bóveda. `{empresa}` en un párrafo es la razón social de `empresa`.
import { cargar } from './sitio';
import { empresa } from './empresa';

export const privacidad = cargar('privacidad');
export const DOC_PRIVACIDAD = 'privacidad';

/** El párrafo como se lee en el sitio: `{empresa}` → razón social (el esquema no deja otras llaves). */
export const conEmpresa = (parrafo: string) => parrafo.replaceAll('{empresa}', empresa.razonSocial);
