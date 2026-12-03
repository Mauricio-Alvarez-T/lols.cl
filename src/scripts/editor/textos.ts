// Etapa B del editor visual: los TEXTOS del sitio (documentos de src/content/sitio/, docs/editor-visual.md § 4bis).
// Funciones puras sobre el DOM, como aplicar.ts: el puente las usa y tests/editor.test.ts las prueba contra el HTML
// del build. Texto siempre con textContent (nada de innerHTML: verificar-editor.mjs lo revisa).
//
//   · `data-ed-doc` + `data-ed-campo`: el textContent ES el valor; se escribe en el lugar.
//   · `data-ed-doc` + `data-ed-derivado`: el valor transformado; se rearma aquí (si se sabe cómo) y se cambia en el
//     panel de la Bóveda.

export type Doc = Record<string, unknown>;
export type Textos = Record<string, Doc>;

const partes = (puntero: string) => puntero.slice(1).split('/').map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));

export function leerPuntero(valor: unknown, puntero: string): unknown {
	let v: unknown = valor;
	for (const p of partes(puntero)) {
		if (v === null || typeof v !== 'object' || !Object.prototype.hasOwnProperty.call(v, p)) return undefined;
		v = (v as Record<string, unknown>)[p];
	}
	return v;
}

export function escribirPuntero(valor: Doc, puntero: string, nuevo: unknown): Doc {
	const raiz = structuredClone(valor ?? {}) as Record<string, unknown>;
	const ps = partes(puntero);
	let v = raiz;
	ps.slice(0, -1).forEach((p, i) => {
		if (v[p] === null || typeof v[p] !== 'object') v[p] = /^\d+$/.test(ps[i + 1]) ? [] : {};
		v = v[p] as Record<string, unknown>;
	});
	v[ps[ps.length - 1]] = nuevo;
	return raiz;
}

/** Los elementos que muestran un campo de un documento (en el lugar o derivados). */
export const marcasDe = (raiz: ParentNode, doc: string, puntero: string, atributo: 'data-ed-campo' | 'data-ed-derivado' = 'data-ed-campo') =>
	[...raiz.querySelectorAll<HTMLElement>(`[data-ed-doc="${doc}"][${atributo}]`)].filter((e) => e.getAttribute(atributo) === puntero);

/** Línea del manifiesto: lo de antes, la parte en verde y lo de después (sin verde si no aparece tal cual). */
export function partirResalte(texto: string, resalte: string) {
	const i = resalte ? texto.indexOf(resalte) : -1;
	return i < 0 ? { antes: texto, resalte: '', despues: '' } : { antes: texto.slice(0, i), resalte, despues: texto.slice(i + resalte.length) };
}

/** Rearma un derivado con su valor; false si no se sabe hacerlo (queda como está hasta publicar). */
export function ponerDerivado(el: HTMLElement, doc: string, puntero: string, datos: Doc, plantillaResalte: Element | null): boolean {
	const v = leerPuntero(datos, puntero);
	// Una LISTA de textos (bloque 4: ítems del equipamiento): un <li> por ítem, clonando uno del build (conserva sus
	// atributos y estilos) y con su marca data-ed-campo por índice, para escribirlo en el lugar.
	if ((el.tagName === 'UL' || el.tagName === 'OL') && Array.isArray(v) && v.every((x) => typeof x === 'string')) {
		const molde = el.querySelector(':scope > li');
		if (!molde) return false;
		const actuales = [...el.querySelectorAll<HTMLElement>(':scope > li')];
		v.forEach((texto, i) => {
			let li = actuales[i];
			if (!li) {
				li = molde.cloneNode(false) as HTMLElement;
				li.removeAttribute('contenteditable');
				el.append(li);
			}
			li.setAttribute('data-ed-doc', doc);
			li.setAttribute('data-ed-campo', `${puntero}/${i}`);
			if (li.textContent !== texto) li.textContent = texto;
		});
		for (const sobra of actuales.slice(v.length)) sobra.remove();
		return true;
	}
	// Bloque 6: las secciones de la política de privacidad (lista de objetos). Un <h2> por sección (título, en el lugar) y
	// un <p> por párrafo (derivado: `{empresa}` → la razón social que el build dejó en data-ed-empresa), clonando los del
	// build. Lo que ya está se reusa tal cual: el título que se está escribiendo no se mueve ni pierde el foco.
	if (doc === 'privacidad' && puntero === '/secciones' && Array.isArray(v)) return ponerSecciones(el, doc, v);
	if (doc === 'privacidad' && /^\/secciones\/\d+\/parrafos\/\d+$/.test(puntero) && typeof v === 'string') {
		const t = conEmpresa(v, el.closest('[data-ed-empresa]'));
		if (el.textContent !== t) el.textContent = t;
		return true;
	}
	if (doc === 'inicio' && /^\/manifiesto\/\d+$/.test(puntero) && v && typeof v === 'object') {
		const { texto, resalte } = v as { texto?: unknown; resalte?: unknown };
		if (typeof texto !== 'string') return false;
		const p = partirResalte(texto, typeof resalte === 'string' ? resalte : '');
		const hijos: Node[] = [document.createTextNode(p.antes)];
		if (p.resalte && plantillaResalte) {
			const r = plantillaResalte.cloneNode(false) as Element;
			r.textContent = p.resalte;
			hijos.push(r);
		} else if (p.resalte) hijos.push(document.createTextNode(p.resalte));
		hijos.push(document.createTextNode(p.despues));
		el.replaceChildren(...hijos);
		return true;
	}
	if (doc === 'inicio' && /^\/cifras\/\d+\/valor$/.test(puntero)) {
		const cifra = leerPuntero(datos, puntero.replace(/\/valor$/, '')) as { valor?: unknown; prefijo?: unknown; sufijo?: unknown } | undefined;
		if (!cifra || typeof cifra.valor !== 'number') return false;
		const pre = typeof cifra.prefijo === 'string' ? cifra.prefijo : '';
		const suf = typeof cifra.sufijo === 'string' ? cifra.sufijo : '';
		el.textContent = `${pre}${cifra.valor}${suf}`;
		el.setAttribute('data-contar', String(cifra.valor));
		el.setAttribute('data-prefijo', pre);
		el.setAttribute('data-sufijo', suf);
		const lector = el.previousElementSibling;
		if (lector?.classList.contains('sr-only')) lector.textContent = el.textContent;
		return true;
	}
	if (doc === 'empresa' && puntero === '/directrices' && typeof v === 'string') {
		el.textContent = v.replace(/\.$/, '');
		return true;
	}
	if (doc === 'empresa' && puntero === '/horario' && typeof v === 'string') {
		el.textContent = v.charAt(0).toLowerCase() + v.slice(1);
		return true;
	}
	if (doc === 'empresa' && puntero === '/fundacion' && typeof v === 'number') {
		el.textContent = String(v);
		return true;
	}
	if (doc === 'empresa' && puntero === '/soloWhatsapp' && typeof v === 'boolean') {
		el.hidden = !v;
		return true;
	}
	return false;
}

const conEmpresa = (texto: string, cont: Element | null) => texto.replaceAll('{empresa}', cont?.getAttribute('data-ed-empresa') ?? '{empresa}');

function ponerSecciones(el: HTMLElement, doc: string, secciones: unknown[]): boolean {
	const moldeH = el.querySelector(':scope > h2');
	const moldeP = el.querySelector(':scope > p');
	if (!moldeH || !moldeP) return false;
	const actuales = [...el.children] as HTMLElement[];
	const previos = new Map(actuales.map((e) => [`${e.tagName}|${e.getAttribute('data-ed-campo') ?? e.getAttribute('data-ed-derivado')}`, e]));
	const nodo = (molde: Element, atributo: 'data-ed-campo' | 'data-ed-derivado', p: string, texto: string) => {
		let e = previos.get(`${molde.tagName}|${p}`);
		if (!e) {
			e = molde.cloneNode(false) as HTMLElement;
			e.removeAttribute('contenteditable');
			e.setAttribute('data-ed-doc', doc);
			e.setAttribute(atributo, p);
		}
		if (e.textContent !== texto) e.textContent = texto;
		return e;
	};
	const nuevos: HTMLElement[] = [];
	secciones.forEach((sec, i) => {
		const { titulo, parrafos } = (sec ?? {}) as { titulo?: unknown; parrafos?: unknown };
		nuevos.push(nodo(moldeH, 'data-ed-campo', `/secciones/${i}/titulo`, typeof titulo === 'string' ? titulo : ''));
		(Array.isArray(parrafos) ? parrafos : []).forEach((par, j) =>
			nuevos.push(nodo(moldeP, 'data-ed-derivado', `/secciones/${i}/parrafos/${j}`, conEmpresa(typeof par === 'string' ? par : '', el))),
		);
	});
	if (nuevos.length !== actuales.length || nuevos.some((e, k) => e !== actuales[k])) el.replaceChildren(...nuevos);
	return true;
}

/**
 * Aplica los textos del borrador a la página: cada campo en el lugar (menos el que se está escribiendo) y los
 * derivados que se saben rearmar. Solo toca documentos que vienen en `textos` y valores de texto.
 */
export function aplicarTextos(raiz: Document, textos: Textos, editando: Element | null = null) {
	const plantilla = raiz.querySelector('.manifiesto-texto .resalte');
	for (const el of raiz.querySelectorAll<HTMLElement>('[data-ed-doc][data-ed-campo]')) {
		const doc = el.getAttribute('data-ed-doc')!;
		if (!Object.prototype.hasOwnProperty.call(textos, doc) || el === editando) continue;
		const v = leerPuntero(textos[doc], el.getAttribute('data-ed-campo')!);
		const texto = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : null;
		if (texto !== null && el.textContent !== texto) el.textContent = texto;
		el.toggleAttribute('data-ed-vacio', texto === '');
		// Un texto pendiente (bloque 2: vacío = [PENDIENTE] en el sitio) queda como hueco para tocarlo y escribir.
		if (texto === '' && !el.hasAttribute('data-ed-hueco')) el.setAttribute('data-ed-hueco', '+ Pendiente: escribir aquí');
	}
	for (const el of raiz.querySelectorAll<HTMLElement>('[data-ed-doc][data-ed-derivado]')) {
		const doc = el.getAttribute('data-ed-doc')!;
		if (Object.prototype.hasOwnProperty.call(textos, doc)) ponerDerivado(el, doc, el.getAttribute('data-ed-derivado')!, textos[doc], plantilla);
	}
}
