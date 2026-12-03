# Editor visual: contrato entre el sitio y la Bóveda

La Bóveda (app interna de LOLS) muestra este sitio **real** dentro de un `<iframe>` y deja editar las obras ahí
mismo: se toca un título y se escribe, se cambia una foto, se ordenan las tarjetas. Lo que se edita es un
**borrador** de la Bóveda; el sitio no cambia hasta que alguien pulsa «Publicar cambios» y la Bóveda sube los JSON de
`src/content/obras/` (ver `docs/contenido-obras.md`).

Para que eso funcione, el sitio aporta dos cosas, y este documento es su contrato:

1. **Marcas `data-ed-*` en el HTML**, que dicen qué parte de la página es qué campo de qué obra. Se emiten siempre
   (los visitantes no las ven ni las usan).
2. **El puente** (`src/scripts/editor/puente.ts`): un script que se carga **solo** si la página está dentro de un
   iframe **y** la URL trae `?editor`. Habla con la Bóveda por `postMessage` y aplica el borrador a la página.

> Si cambias el marcado de `CarruselObras`, `FichaObra`, `TarjetaProyecto`, `TarjetaContratada` o las listas de
> `index.astro` / `proyectos/index.astro`, **mantén las marcas**. `scripts/verificar-editor.mjs` (en el deploy) falla
> si una obra real queda sin ellas.

## 1. Marcas

| Atributo | Dónde | Valor |
|---|---|---|
| `data-ed-lista` | contenedor de una lista de obras | nombre de la regla (§2) |
| `data-ed-vista` | el mismo contenedor | `carrusel` · `contratada` · `tarjeta` |
| `data-ed-item` | **cada** parte que pertenece a una obra: el texto del carrusel (`article.texto`), su foto (`li.foto`), la ficha (`.ficha-obra`), la tarjeta (`article.tarjeta`, el `li` de «En proyecto»), la portada de `/proyectos/<slug>/` | `obras/<slug>` |
| `data-ed-campo` | elemento cuyo `textContent` es **exactamente** el valor de un campo de texto | puntero JSON: `/nombre`, `/titular`, `/comuna`, `/direccion`, `/inicio`, `/desafio`, `/solucion`, `/resultado` |
| `data-ed-derivado` | elemento que muestra un campo **formateado** (no se escribe en el lugar; se cambia en el panel de la Bóveda) | `/superficieM2` («6.220 m²»), `/tipo`, `/estado`, `/anio`, `/servicios`, `/mandante`, y `/inicio` en la lista «En proyecto» («Inicio previsto: Marzo 2027» / «En etapa de proyecto»; en la ficha, inicio es un campo) |
| `data-ed-picto` | el `<svg>` del pictograma del tipo de obra | `/tipo` |
| `data-ed-foto` | el `.marco` de la foto principal (carrusel, tarjetas, portada de la página de la obra) | `/fotos/0` |
| `data-ed-fila` | cada fila del recuadro de datos de la ficha y cada paso del relato | `tipo`, `mandante`, `comuna`, `direccion`, `superficie`, `anio`, `inicio`, `servicios`, `estado`, `desafio`, `solucion`, `resultado` |
| `data-ed-linea` | línea compuesta de varios campos, que es **un solo texto** y el puente rearma entera con el formateador del build (`src/data/vistaObra.ts`) | `resumen` (carrusel: «Comuna · 6.220 m² · 2024», `lineaResumen`) · `contratada` («En proyecto»: «Tipo · Comuna · 6.220 m²», `lineaContratada`) |
| `data-ed-parte` | (reservado, hoy sin uso) trozo opcional de una línea con su separador. El puente lo sabe ocultar y clonar del molde, pero las líneas actuales usan `data-ed-linea`: partir el texto en `<span>` cambia en Chrome el dibujo de algunos glifos (subpíxeles), y el sitio no debe verse distinto por las marcas | nombre del campo |
| `data-ed-cuenta` | el número de obras de un estado (índice de `/proyectos/`) | `en-curso` · `contratado` · `terminado` |

Reglas:
- Un mismo campo puede aparecer varias veces en la página (carrusel, ficha, tarjeta): el puente los actualiza todos.
- Las marcas no cambian lo que se ve: ningún estilo depende de ellas.
- «Han confiado en nosotros» y las muestras (`ejemplo`) **no** llevan `data-ed-item` (no son obras de la Bóveda).
- La comuna y la superficie del carrusel y de «En proyecto» están dentro de su línea (`data-ed-linea`): se escriben
  en la ficha o en el panel, no en esa línea.
- El titular de la ficha no tiene fila: el elemento con `data-ed-campo="/titular"` es lo que se oculta o se clona.
- Atributos que pone **solo el puente** (no van en el HTML del build): `data-ed-vacio` (fila o campo vacío:
  oculto para el visitante, con hueco «+ Dirección» en modo editar), `data-ed-hueco` (texto de ese hueco),
  `data-ed-quitada` (obra oculta por el borrador), `data-ed-dibujo` (pictograma redibujado) y, desde A2,
  `data-ed-clon` (diapositiva, ficha o tarjeta clonada del molde), `data-ed-nueva` (obra nueva sin guardar) y
  `data-ed-mini` (miniatura del modo «Ordenar»). También son solo del puente las clases `ed-*` (`ed-editar`,
  `ed-ordenando`, `ed-ui`, `ed-insignia`…).
- `scripts/huella-dist.mjs` compara dos builds sin las marcas: sirve para comprobar que un cambio en estos
  componentes no cambia lo que ve el visitante.

## 2. Listas (`src/data/selecciones.ts`)

Cada lista editable tiene una regla con nombre que dice qué obras muestra y en qué orden; la usan la página (al
compilar) y el puente (para saber dónde poner una obra nueva o que cambió de estado).

| Regla | Página | Vista | Obras |
|---|---|---|---|
| `portada-en-obra` | `/` | carrusel | las 3 primeras `en-curso` |
| `portada-proximos` | `/` | carrusel | todas las `contratado` |
| `proyectos-en-curso` | `/proyectos/` | carrusel | todas las `en-curso` |
| `proyectos-contratados` | `/proyectos/` | contratada | todas las `contratado` |
| `proyectos-terminados` | `/proyectos/` | carrusel | `terminado`, por año (más nueva primero), en el mismo año primero las con foto propia |

El orden base es el de `src/data/proyectos.ts`: estado, `orden`, nombre (es) y slug.

## 3. Moldes (`/editor/moldes/`)

Cada vista va en un contenedor `data-ed-molde`: `carrusel` (un `CarruselObras` con la obra terminada: texto,
foto y ficha), `ficha-1` y `ficha-3` (`FichaObra` de la página y del panel del carrusel, una terminada y una en
construcción: entre las dos tienen todas las filas, también año e inicio), `contratada` (`TarjetaContratada`) y
`tarjeta` (`TarjetaProyecto`). La obra de muestra tiene dos fotos (la segunda arma la galería, para que el relato
clonado quede antes de ella). Usa el layout del sitio (`Base`, con `interna`: `noindex` también en producción) para
que agregarla no cambie cómo se agrupan los estilos de las demás páginas.

Página interna (`noindex`, `Disallow` en `robots.txt`) que dibuja cada vista una vez con una obra de muestra
**completa** (slug reservado `molde`: todos los campos llenos). El puente la lee con `fetch` + `DOMParser` (documento
inerte: no corre scripts) y clona de ahí lo que falta: una fila de datos que la obra no tenía, el titular, una
tarjeta o una diapositiva nueva. Nunca construye HTML desde lo que llega por mensaje.

## 4. Protocolo de mensajes (versión 1)

Todo mensaje es un objeto `{ p: 'lols-editor', v: 1, tipo, ... }`. Se ignora cualquier otro.

### Saludo
1. El puente, al cargar, envía `hola` a `window.parent` con `postMessage(msg, origen)` **una vez por cada origen
   permitido** (el navegador descarta la copia cuyo origen no es el del padre):
   - `https://boveda.lols.cl`, `https://test.boveda.lols.cl`;
   - y solo si el sitio mismo corre en `localhost`/`127.0.0.1` (desarrollo): `http://localhost:<cualquier puerto>`.
     Como `postMessage` necesita el origen exacto, en desarrollo el `hola` va al origen del padre que dan
     `location.ancestorOrigins[0]` o `document.referrer`, si es `http://localhost:<puerto>`.

   ```ts
   { tipo: 'hola', ruta: '/proyectos/', build: 'b22d9a5…' | null,
     listas: [{ regla: 'proyectos-en-curso', vista: 'carrusel', items: ['maipu-40', …] }, …],
     limites: { nombre: 160, titular: 240, … } }
   ```
2. La Bóveda lo acepta solo si `e.origin` es el origen del sitio y `e.source === iframe.contentWindow`. Responde con
   `iniciar` y le pasa un puerto de un `MessageChannel`:
   `iframe.contentWindow.postMessage({ p, v: 1, tipo: 'iniciar', modo: 'editar' }, origenSitio, [canal.port2])`.
3. El puente acepta **el primer** `iniciar` cuyo `e.origin` esté en la lista, con `e.source === window.parent` y un
   puerto. Desde ahí habla **solo** por ese puerto y deja de escuchar `window`.
4. Si la Bóveda no recibe `hola` en 4 s, muestra «Esta página no se puede editar».

### Bóveda → puente
| tipo | datos | qué hace el puente |
|---|---|---|
| `borrador` | `obras: [{ json: <obra con la forma de src/content/obras/*.json>, meta: { incluir: boolean, nueva: boolean } }]` | reemplaza el estado completo: rellena cada `data-ed-item` con su JSON (texto y derivados con los formateadores del sitio), agrega lo que falta desde los moldes, oculta lo que ya no corresponde (A2: obras nuevas, quitadas, cambio de estado, orden) y dispara `lols:refrescar` en los carruseles |
| `campo` | `item: 'obras/<slug>'`, `campo: '/nombre'`, `valor` | actualiza ese campo en todas sus apariciones |
| `modo` | `modo: 'editar' \| 'mirar'` | `mirar` = como visitante: sin contornos ni huecos «+ campo» |
| `mostrar` | `item` | lleva esa obra a la vista (carrusel `lols:ir`) |
| `foto` | `item`, `bytes: ArrayBuffer` (transferido) | revisa la firma WEBP/JPEG y ≤5 MB, crea el `blob:` en el origen del sitio y lo pone en `data-ed-foto` (sin `srcset` ni `sizes`, y oculta la etiqueta «Imagen referencial»); revoca el `blob:` anterior de esa obra |

### Puente → Bóveda
| tipo | datos | cuándo |
|---|---|---|
| `hola` | ver arriba | al cargar |
| `seleccion` | `item`, `campo \| null` | al entrar a un campo (clic o Tab) o tocar una obra: `campo` es el puntero del campo o derivado tocado, `/fotos/0` para la foto y `null` para el resto de la tarjeta |
| `cambio` | `item`, `campo`, `valor` | al escribir en el lugar (150 ms después de la última tecla: `valor` tal cual; al salir del campo: recortado, o `null` si quedó vacío) |
| `navegar` | `ruta` (`pathname` + `#hash`) | al tocar un enlace interno a otra página: el puente lo frena y la Bóveda recarga el iframe en esa ruta (con `?editor`). Un `#` de la misma página sigue normal; un enlace externo no se abre en el iframe |
| `atajo` | `accion: 'deshacer' \| 'rehacer' \| 'guardar'` | Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z o Ctrl/Cmd+Y, Ctrl/Cmd+S dentro del iframe |

Detalles de la versión 1 (etapa A0):
- `borrador`: un campo con tipo o largo inválido se descarta (no se muestra) y el resto se aplica; un mensaje mal
  formado entero se ignora. Las fotos del borrador no cambian la foto de una obra que ya está en la página (eso
  es el mensaje `foto`); desde A2 `fotos` y `referencia` se leen solo para ordenar las terminadas (foto propia
  primero) y para la foto de lo que se clona del molde, y solo si son del propio sitio (`fotos[].src` y `srcset`
  en `/proyectos/<slug>/…`; `referencia`, una clave de `referenciasDeObra`); si no, se descartan como cualquier
  campo inválido. Un `campo` nunca trae `fotos` ni `referencia`. Una obra que está en la página y no viene en el
  borrador se oculta como `incluir: false`.
- Al escribir en el lugar, el puente copia lo escrito a las otras apariciones del mismo campo (carrusel, ficha,
  tarjeta) sin esperar a la Bóveda, que no lo devuelve como `campo`. Un `borrador` posterior manda: es el estado
  que la Bóveda aceptó. El campo que se está escribiendo nunca se toca.
- `mostrar` despacha `lols:ir` (`detail: { slug, ficha: true }`) en el carrusel que tiene la obra; si no está en
  un carrusel, la lleva a la vista.
- `src/scripts/carrusel.ts` atiende `lols:refrescar` (se rearma con las diapositivas cuyo texto no está `hidden`,
  en el orden del DOM, y sigue en la misma obra aunque haya cambiado de lugar) y `lols:ir`. El puente dispara `lols:refrescar` después de cada `borrador` o `campo`.
- Las cuentas del índice de `/proyectos/` (`data-ed-cuenta`) pasan a ser las del borrador.
- En modo `mirar` los enlaces internos igual se frenan con `navegar` (el iframe no puede perder `?editor`).

Un `cambio` es solo una **propuesta**: la Bóveda la valida (campo permitido, largo, obra existente) antes de tocar el
borrador, y nada se guarda hasta «Guardar».

### Etapa A2: estructura (sigue siendo la versión 1; solo se agregan cosas)

**El `borrador` es la verdad sobre qué obras hay, dónde y en qué orden.** Al aplicarlo, el puente rearma cada lista
de la página (`data-ed-lista`) con la regla de `src/data/selecciones.ts` sobre las obras del borrador con
`meta.incluir === true` (más las `meta.nueva`, que se muestran aunque todavía no estén incluidas, para verlas
mientras se escriben), usando `json.estado`, `json.orden`, `json.anio`, nombre y slug como en el build:
- una obra que la lista ya tiene se **reutiliza** (mismos nodos) y se mueve a su posición;
- una que falta se **clona del molde** de esa vista (`/editor/moldes/`) y se rellena con su JSON;
- una que ya no corresponde (cambió de estado, se quitó, o dejó de estar entre las 3 de la portada) se **oculta**
  (`hidden` + `data-ed-quitada`); una obra creada por el puente que ya no viene en el borrador se **elimina**;
- las diapositivas y las fichas del panel del carrusel se reordenan igual y se dispara `lols:refrescar`;
- las cuentas `data-ed-cuenta` se recalculan (cuentan también las obras nuevas que se ven).

Cómo lo hace (`rearmarListas` en `src/scripts/editor/aplicar.ts`): cada lista son uno o más carriles paralelos (el
carrusel: `.textos`, `.pista` y las `.fichas` de su panel; «En proyecto»: la `<ul>`), y en cada uno la obra ocupa un
elemento. Lo que falta se clona del molde (`carrusel` o `contratada`) con `data-ed-clon` y se rellena con el JSON
completo (lo que no trae, vacío): sin la galería del molde, con su `data-ficha`, el `aria-controls` de su panel y
la foto de `fotoPrincipal` (la del JSON o «render/foto por recibir»). Los carriles se reordenan igual (primero las
de la lista, después las ocultas). Un `campo` de `/estado`, `/orden` o `/anio` también rearma las listas.

Límite: solo se rearman las listas que **están** en la página. Si el build no dibujó una (la portada sin
contratadas no tiene «Próximos proyectos»; sin obras reales en construcción, el carrusel es de muestras y no
lleva `data-ed-lista`), una obra nueva de esa lista no se ve en esa página hasta publicar.

**Obras nuevas sin guardar:** la Bóveda les da un slug provisorio `~n1`, `~n2`… (no puede ser un slug real: el `~`
no pasa el esquema). Llevan `meta.nueva: true` y el puente les pone `data-ed-nueva` (insignia «Borrador · fuera del
sitio» en modo editar). Al guardar, la Bóveda manda un `borrador` nuevo con el slug definitivo: el puente elimina el
`~n1` y crea el definitivo. El `~` no va en ids ni en el hash: la ficha de `~n1` es `obra--n1` (un slug real nunca
lleva `--`), y su título enlaza a `#obra--n1` (no tiene página). `campo`, `mostrar` y `foto` aceptan
`obras/~n1` como `item` (`~n` y un número).

**Una obra con `meta.incluir === false`** que no es nueva no aparece en ninguna lista (la Bóveda la muestra en su
bandeja «Fuera del sitio»).

**Mensajes nuevos, puente → Bóveda:**

| tipo | datos | cuándo |
|---|---|---|
| `nueva` | `lista` (regla) | al tocar la tarjeta «+ Nueva obra» que el puente agrega al final de cada lista en modo editar. La Bóveda crea la obra provisoria con el estado de esa lista (`portada-en-obra`/`proyectos-en-curso` → `en-curso`; `portada-proximos`/`proyectos-contratados` → `contratado`; `proyectos-terminados` → `terminado`) y manda el `borrador` + `mostrar` |
| `mover` | `lista`, `item`, `indice` (posición final, 0 = primera, entre las visibles de esa lista) | al soltar una obra arrastrada dentro de su lista (grilla «En proyecto»: arrastrar la tarjeta, con pulsación larga en pantallas táctiles; carruseles: en el modo «Ordenar», ver abajo). Es una propuesta: la Bóveda recalcula `orden`, valida (las terminadas solo se ordenan dentro del mismo año) y manda el `borrador` |

**Modo «Ordenar» en los carruseles:** en modo editar el puente agrega un botón «Ordenar» en el encabezado de cada
carrusel editable; al tocarlo, el carrusel se muestra como una tira de miniaturas (clase `ed-ordenando`) que se
arrastran; «Listo» vuelve al carrusel normal. Fuera del editor no existe. En los carruseles «+ Nueva obra» es un
botón en ese mismo encabezado (junto a «Ordenar»); en la grilla «En proyecto», una tarjeta punteada al final.
Arrastrar: con el mouse, al moverlo más de 5 px; en pantallas táctiles, pulsación larga (350 ms) y después se
arrastra (la página se desplaza sola cerca del borde). Una barra verde marca dónde caería; soltar donde estaba no
envía nada. Tocar una miniatura (sin arrastrar) envía `seleccion`. Todo esto está en
`src/scripts/editor/controles.ts`; en modo `mirar` no se ve ni responde.

**Fotos de obras nuevas:** hasta que llegue un `foto`, la obra nueva muestra el recuadro «render/foto por recibir»
del molde (`fotoPrincipal`). Un `foto` ya recibido se vuelve a poner en lo que se clone después (otra lista).

## 4bis. Documentos (Etapa B: textos del sitio)

Además de las obras, la Bóveda edita **documentos**: un JSON por clave en `src/content/sitio/<clave>.json`.

- **Contrato:** `src/esquemas/sitio.ts` (un `z.strictObject` por documento). La Bóveda valida contra la copia
  JSON Schema `src/esquemas/sitio.schema.json`; después de cambiar el esquema, regenerarla con
  `node scripts/verificar-contenido.mjs --escribir` y commitear las dos cosas juntas.
- **En el esquema:** `title` (etiqueta en el panel), `description` (ayuda), `x-formato: "linea"` (una línea, sin
  espacios al borde: el JSON Schema no expresa el trim), `x-permiso: "administrar"` (solo quien tiene
  `sitio_web.administrar` lo cambia: datos legales y de contacto).
- **Carga:** `src/data/sitio.ts` (`cargar(clave)`) valida al construir; un JSON que no cumple hace fallar el build.
  `src/data/empresa.ts` sigue exportando lo mismo de siempre, leído del documento.
- **Forma canónica:** `JSON.stringify(x, null, 2) + "
"`, LF. No editar estos JSON a mano: los escribe la Bóveda.
  Si hay que cambiarlos a mano, la Bóveda lo detecta al publicar y pide «Resincronizar».
- **Queda en el código:** navegación, pie, opciones de cotizar, íconos, `public/api/**`, `.htaccess`, scripts.

Marcas (siempre emitidas, como las de obras):

| Atributo | Valor |
|---|---|
| `data-ed-doc` | clave del documento (`empresa`, `inicio`, `servicios`, `comun`, `paginas`, `equipamiento`, `cargos`, `fotos`, `privacidad`, `videos`) |
| `data-ed-campo` | puntero JSON del campo; el `textContent` del elemento es **exactamente** el valor |
| `data-ed-derivado` | el elemento muestra el campo **transformado** (sin el punto final, en minúscula, un número): se cambia en el panel |

Un elemento con `data-ed-doc` **no** está dentro de un `data-ed-item`: el puente de la versión 1 lo ignora (no es
una obra), así que agregar marcas de documentos no cambia nada para una Bóveda que aún no los conoce. Si la marca
cae sobre un `<span>` que ya existía, anidar uno nuevo adentro (`scripts/huella-dist.mjs` quita los `<span>` que
solo llevan marcas). Los títulos de `CarruselObras` se marcan con la prop `edTitulo`; como el título ya no es fijo,
los ids internos salen de `id` o de `clave`, nunca del texto.

| Documento | Campos | Dónde se ven |
|---|---|---|
| `empresa` | `razonSocial`, `rut`, `fundacion`, `direccion`, `telefono`, `soloWhatsapp`, `correo` (solo administrar); `lema`, `directrices`, `horario`, `mutual` | pie (todas las páginas), Contacto, portada (lema), Empresa (directrices), Trabaja con nosotros (correo) |
| `inicio` | `ubicacion`; `manifiesto` (3 líneas: `texto` + `resalte`, la parte en verde; derivado); `cifras` (3: `valor` derivado, `prefijo`/`sufijo` «+» o nada, `etiqueta`); `titulos` (`enObra`, `confianza`, `proximos`, `servicios`) | portada |
| `servicios` | por slug (`construccion`, `montaje-industrial`, `electricidad`): `problema`, `resumen` | ficha del servicio (portada y Servicios) y su página |
| `comun` | `contacto` (título de la franja de contacto cuando la página no trae uno propio); `proceso` (4 pasos: `titulo`, `texto`) | franja de contacto; «Qué pasa después» en Cotizar |
| `paginas` | `proyectos`, `servicios` (`titulo`, `bajada`); `contacto` (`titulo`); `cotizar` (`titulo`, `bajada`); `trabaja` (`titulo`, `bajada`, `motivos` ×2); `error404` (`titulo`, `bajada`) | encabezado de cada página |
| `equipamiento` | `titulo`; `categorias.<clave>` (`alzaprimas`, `moldajes`, `andamios`, `maquinaria`, `vehiculos`, `seguridad`): `titulo`, `items` (lista de 1 a 15 textos); `andamios.tipos` (3: `nombre`, `texto`) | página Empresa |
| `cargos` | `revisadas` (sí/no: quita el [PENDIENTE] de las preguntas de ejemplo); `grupos.<id>` (`nombre`, `bajada`); `aCargo` (pregunta compartida de En obra: `texto`, `opciones.<valor>`); `cargos.<id>` (`nombre`, `texto` en profesionales, `preguntas.<id>` con `texto` y `opciones.<valor>`) | Trabaja con nosotros; también `/api/cargos.json` (lo que valida el PHP) |

| `privacidad` | todo solo administrar: `revisada` (sí/no: quita el [PENDIENTE] de la página y la deja salir a lols.cl); `secciones` (lista de 1 a 20 objetos: `titulo`, `parrafos` = lista de 1 a 8 textos de hasta 1.500 caracteres) | Política de privacidad |
| `videos` | `portada`, `empresa`, `trabaja`: medios de video (`x-formato: "video"`, `x-ancho-min: 1280`), los escribe la Bóveda al publicar un video aprobado | Videos de fondo (Inicio, Empresa, Trabaja con nosotros) |

**Privacidad** (bloque 6): es texto legal, así que el documento entero lleva `x-permiso: "administrar"` y mientras
`revisada` sea `false` la página va dentro de `<Pendiente bloque>` (el build de lols.cl falla). Es la primera **lista de
objetos** del contrato (`items` con un objeto): la Bóveda agrega, quita y ordena secciones y párrafos en el panel. Cada
`<h2>` lleva `data-ed-campo="/secciones/<i>/titulo"` (en el lugar); cada `<p>`, `data-ed-derivado=
"/secciones/<i>/parrafos/<j>"`, porque `{empresa}` en un párrafo se reemplaza por la razón social de `empresa` (el
esquema no acepta otras llaves); el contenedor lleva `data-ed-derivado="/secciones"` y `data-ed-empresa` con la razón
social, y el puente rearma `<h2>`/`<p>` clonando los del build (`textos.ts` → `ponerSecciones`).

**Videos** (bloque 6, documento `videos`): misma forma que una foto del sitio (`{ archivo, alt, ancho, alto }`), con
`x-formato: "video"`. La Bóveda recibe un MP4 H.264 de 2 a 60 s y ≥ 1280 px, le saca el audio, el GPS y los datos del
teléfono **sin recomprimir** (el hosting no tiene ffmpeg), exige ≤ 5 MB y publica `public/sitio/videos/<archivo>.mp4`
más su portada (un cuadro del video que elige quien sube) como `<archivo>-<800|1600>.webp`. `verificar-contenido.mjs`
exige los tres archivos. Con `archivo` vacío, `src/data/videos.ts` → `videoDe()` entrega el video de stock referencial
(con etiqueta; el build de lols.cl falla). El marco de `VideoFondo` lleva `data-ed-doc="videos"` +
`data-ed-derivado="/<lugar>"`; la vista previa (`fotoEnMarco`) pone la portada nueva y deja el video quieto
(`data-quieto`). «No se reconoce a nadie» no aplica a los videos (dueño, 03-12-2026).

**Cargos** (bloque 5): la ESTRUCTURA (ids de grupos, cargos y preguntas, y el valor de cada opción, que valida
`public/api/postulacion.php`) queda en `src/data/postulacionesBase.ts` y el esquema de `cargos` se arma desde ahí; la
Bóveda solo cambia textos. Un cargo, pregunta u opción nueva se agrega en `postulacionesBase.ts` y en `cargos.json`.

**Listas** (bloque 4): un arreglo de textos de largo variable (`items` + `minItems`/`maxItems` en el esquema). Cada
`<li>` lleva `data-ed-campo` con su índice (se escribe en el lugar) y la lista entera `data-ed-derivado` (se agrega,
quita u ordena en el panel; el puente rearma los `<li>` clonando uno del build).

**Vacío = pendiente** (bloque 2): los textos que todavía no están decididos van como `""` (esquema sin `minLength`). El
sitio muestra el ejemplo de `src/data/ejemplos.ts` con su marcador `[PENDIENTE]`, y el build de lols.cl sigue fallando
hasta completarlos, ahora desde la Bóveda. Los servicios del documento tienen que ser los de `src/data/empresa.ts`
(`verificar-contenido.mjs` lo revisa).

**Fotos del sitio** (bloque 3a, documento `fotos`): cada lugar con foto es un **medio**, un objeto
`{ archivo, alt, ancho, alto }` con `x-formato: "medio"` y `x-ancho-min` (el ancho mínimo que la Bóveda exige al subir:
1600 los banners y servicios, 800 el equipamiento y los andamios). Nadie lo escribe a mano: en la Bóveda se sube la foto
con las mismas dos llaves que la portada de una obra («no se reconoce a nadie» + aprobación de quien publica; rechazar la
bloquea para siempre) y la publicación escribe el medio y sus dos WebP en
`public/sitio/fotos/<lugar>.<hash8>-<800|1600>.webp` (`<lugar>` = el puntero con guiones: `banners-proyectos`).
`archivo` vacío = todavía no hay foto real: el sitio muestra la imagen referencial marcada (`src/data/referencia.ts`).
`ancho`/`alto` son los de la versión grande; el `-1600` de una foto de 800 a 1600 px mide lo que mide (`imagenDe` arma el
`srcset` con el ancho real). `verificar-contenido.mjs` falla si un medio nombra un WebP que no está.
Cada lugar va marcado en el contenedor de la imagen con `data-ed-doc="fotos"` + `data-ed-derivado="<puntero>"`
(`ObraPortada` con `medio`/`marca`, `MosaicoServicios`, `Equipamiento`). Un medio no puede ir dentro de una lista.

### Etapa B: textos del sitio (sigue siendo la versión 1; solo se agregan cosas)

- `iniciar` puede traer `textos: true`: la Bóveda sabe editar documentos. **Sin eso el puente no toca ninguna marca
  `data-ed-doc`** (una Bóveda vieja sigue igual).
- `hola` trae `textos: [claves]`: los documentos que esta página muestra (una Bóveda vieja ignora el campo).
- Bóveda → puente `textos`: `{ documentos: { <clave>: { valores, max: { <puntero>: n }, bloqueados: [<puntero>] } } }`.
  El puente pone cada `data-ed-campo` con su valor (menos el que se está escribiendo) y rearma los derivados que sabe
  (`src/scripts/editor/textos.ts`: líneas del manifiesto con su parte verde, cifras, directrices sin punto, horario en
  minúscula, año de fundación, «Solo WhatsApp»). Solo es editable un campo que viene en `max` y no en `bloqueados`.
- Puente → Bóveda: `seleccionTexto { doc, campo }` (al tocar un texto o un derivado) y `cambioTexto { doc, campo, valor }`
  (150 ms después de la última tecla y al salir, recortado al salir). Las otras apariciones del mismo campo en la
  página siguen lo que se escribe. Tocar un texto que es enlace (correo, WhatsApp) no lo sigue.
- Bóveda → puente `medio { doc, campo, bytes }` (bloque 3a): la foto recién subida de un lugar, como vista previa
  hasta publicar (bytes transferidos, igual que `foto`). El puente cambia la imagen de cada marca del lugar y oculta la
  etiqueta «Imagen referencial».

## 5. Seguridad del puente
- Se carga solo enmarcado y con `?editor`; los visitantes descargan una línea.
- Texto siempre con `textContent`. Prohibidos en `src/scripts/editor/**`: `innerHTML`, `outerHTML`,
  `insertAdjacentHTML`, `document.write`, `eval`, `new Function` (`verificar-editor.mjs` lo revisa).
- Los clones salen del documento inerte de `/editor/moldes/` (del propio sitio), nunca de un mensaje.
- Edición de texto con `contenteditable="plaintext-only"`: sin Enter (cada texto es un párrafo), pegar entra como
  texto plano, largo máximo según `limites`.
- En modo editor, `despliegue.ts` usa `replaceState` (no ensucia el «Atrás» de la Bóveda).
- Atajos dentro del iframe: Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z o Ctrl/Cmd+Y y Ctrl/Cmd+S van a la Bóveda (`atajo`);
  escribiendo, Enter no hace nada, Esc sale del campo (sin cerrar la ficha) y las teclas no llegan al sitio
  (flechas del carrusel). Sin `plaintext-only` (navegadores viejos) se usa `contenteditable="true"` y pegar se
  hace a mano como texto plano; también se bloquean negrita/cursiva y soltar archivos.
- Los estilos del editor (contornos, huecos) los inyecta el puente; el visitante no los descarga.
- El `hola` lleva `build: import.meta.env.PUBLIC_BUILD_SHA` (el deploy lo pasa al build) o `null`.

## 6. Comprobaciones

- `scripts/verificar-editor.mjs` (deploy, después del build): cada obra real con su `data-ed-item` y su `/nombre`
  en `/proyectos/`, la página de moldes con cada vista y sin marcadores, y el puente sin las APIs prohibidas.
- `scripts/verificar-contenido.mjs` (deploy): documentos de `src/content/sitio/` contra su esquema, en forma
  canónica, y la copia `sitio.schema.json` al día.
- `npx vitest run` (`tests/editor.test.ts`, deploy, después del build): aplica borradores al HTML de `dist/`
  (cambios, filas que aparecen desde el molde, filas que se ocultan, `incluir: false`; desde A2, obras nuevas,
  cambio de estado, orden, `~n1` → slug definitivo, cuentas, «+ Nueva obra» y arrastrar) y revisa el protocolo.
