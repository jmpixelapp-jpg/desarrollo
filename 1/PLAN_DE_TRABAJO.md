# Plan de trabajo — Área 1

Objetivo: leer libros con fidelidad, preservar estructura/procedencia/offsets, detectar pérdidas y entregar segmentos fiables. Toda modificación queda dentro de 1/. Los lectores del anfitrión y las otras áreas se consultan en modo lectura.

## Fases

1. [x] Auditar lectores y módulos existentes antes de duplicar.
2. [~] Modelos canónicos v1 implementados: documento TXT/Markdown y composición de libro multi-documento con contenedores volumen/parte/capítulo explícitos. Faltan metadatos verificados de extractores de formato, páginas/coordenadas y esquemas de escenas/secciones.
3. [x] Implementar lector binario inicial TXT/Markdown con BOM, decodificación estricta y límites.
4. [~] Mapa byte↔UTF-16, API streaming, cursor ING-018, fuentes ING-019/020/021 y verificación SHA-256 ING-022 implementados. FileHandle y Blob/File tienen validación CI (#46354259322 y #46354792749). El anfitrión sigue abriendo fuentes y controlando permisos/snapshots.
5. [~] Construir segmentación estructural TXT/Markdown con offsets absolutos: implementación y 19 casos añadidos; falta ejecutar la suite del snapshot final integrado.
6. [x] Implementar auditoría de evidencia literal, offsets UTF-16, jerarquía, solapamientos y cobertura.
7. [~] Adaptadores EPUB (26), DOCX (23) y PDF digital (26) implementados sobre las salidas de lectores existentes; faltan validación integrada, TOC/nav EPUB y OCR local para PDF escaneado.
8. [~] Contrato/validador de evidencia OCR local implementado (36 pruebas); falta rasterizador, backend real de reconocimiento, modelos por escritura y calibración.
9. [ ] Construir segmentación lingüística multilingüe para oraciones, diálogo y cláusulas.
10. [~] Lectura streaming, benchmark, cursor, fuentes Blob/File y FileHandle; SHA-256 real verificado para FileHandle y Blob/File. Falta integrar selector/cargador anfitrión, ampliar corpus CJK/RTL y probar Android/desktop.
11. [ ] Entregar fixtures de contrato y adaptadores para áreas 2 y 3.
12. [ ] Mantener matriz de formatos, idiomas, limitaciones y resultados.

## Prioridad inmediata

1. [x] ING-022 FileHandle y Blob/File con SHA-256 real validados por CI #46354259322 y #46354792749; Área 1 434/434 en la última validación de esa capacidad. La integración del selector/cargador y la protección frente a escrituras concurrentes del origen Node siguen pendientes.
2. [x] Benchmark reproducible ejecutado por CI para ASCII 16/64 MiB, UTF-8 mixto de 16 MiB con inputChunkBytes=65.535 y consumidor lento. El escenario UTF-8 conservó 11.534.336 unidades UTF-16; todos limitaron el productor a un fragmento pendiente. Siguiente: corpus CJK/RTL más amplio, fuentes reales y acceso por capítulo/rango/reanudación verificable.
3. Comparar opciones de backend OCR local y rasterizadores (licencia, idiomas/escrituras, precisión medida, rendimiento, memoria y compatibilidad Android/desktop) antes de elegir dependencia. Implementar backend solo tras revisar restricciones de privacidad y propiedad del proyecto.

## Criterios de finalización

Código y API dentro de 1/, pruebas positivas/negativas/de límites, typecheck/build/tests ejecutados sobre el mismo snapshot, offsets y procedencia comprobados, límites claros, documentación actualizada y ninguna dependencia privada de otras carpetas.


## Programa multilingüe obligatorio — 30 idiomas

Consultar docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md; esta meta es prioritaria y transversal, sin sustituir la estabilización del lector actual.
1. [x] LNG-001 catálogo inicial versionado de 30 idiomas, escrituras/direcciones de referencia y etiquetas BCP 47 regionales/por script registradas en `src/language-catalog.ts`; 16 pruebas aprobadas en CI #46355699177. No realiza detección ni declara capacidades lingüísticas completas; variantes no registradas se rechazan sin fallback.
2. [x] LNG-002 — manifiesto runtime declarativo versión 1.0.0 para 30 idiomas: validado en CI #46359850663 con typecheck/build 1/2/3 y Área 1 466/466. Conserva readiness `metadata-only`; no implica detección, segmentación lingüística, transliteración ni soporte operativo.
2. [~] Base de perfil de escritura y dirección por bloque (LNG-007) implementada para 13 scripts; el idioma permanece `und`. Falta detector de idioma/mezcla con evidencia y calibración.
3. [~] Perfil agregado canónico (LNG-008) implementado para nodos terminales y listas; 25 pruebas definidas, no ejecutadas. Consume actualmente TXT/Markdown.
4. [~] Perfil agregado de libro (LNG-009) implementado sobre `CanonicalBookModel`; acepta resultados plurales EPUB/libros y singulares DOCX/PDF, siguiendo el orden editorial y presupuestos globales. 27 pruebas definidas, no ejecutadas.
5. [~] Perfil PDF por página y referencia espacial (LNG-010) implementado con offsets UTF-16, referencias literales, coordenadas y presupuesto conjunto; 31 pruebas definidas, no ejecutadas. No incluye OCR ni resuelve columnas o bidi visual.
6. [ ] Crear matriz de formatos × 30 idiomas × escrituras y corpus de fixtures legales.
7. [ ] Implementar segmentación lingüística por escritura/idioma, incluidos CJK y tailandés, además de RTL y texto mixto.
8. [~] Asegurar Unicode grapheme clusters, NFC/NFD reversible, offsets UTF-16 y mapas byte↔UTF-16. ING-014 implementa límites de grafema; ING-015 añade proyección NFC/NFD con offsets emparejados y restauración JSON. Faltan corpus por escritura, política de runtime e integración con el anfitrión.
9. [ ] Extender OCR y reconstrucción espacial para las escrituras objetivo, con confianza y coordenadas verificables.
10. [ ] Preservar todos los elementos editoriales para exportación de libros traducidos.
11. [ ] Publicar matriz de cobertura real y pruebas por idioma; no marcar idiomas por mera detección.
12. [ ] Entregar a 2 y 3 estructura, idioma/variante, procedencia y segmentos alineables.

Prioridad de ejecución: primero consolidar fidelidad de extracción/offsets y validación; luego ampliar perfiles por familias de escritura sin asumir que compartir alfabeto equivale a compartir gramática. La ingesta no realiza traducción.


## Reorganización integral obligatoria
La arquitectura, reparto, secuencia, orquestación, 30 idiomas/870 pares y puertas de calidad están definidos en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`. Prioriza las tareas del área y coordina adaptadores/fixtures sin imports cruzados. No desarrolles un extractor sin consumidor, evidencia, estado, presupuesto y pruebas de integración. Las tareas pendientes no pasan a completadas por esta reorganización documental.


## Inventario maestro y siguiente tarea
El alcance completo compartido y los IDs de capacidades están en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. El desglose técnico de esta área está en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`; la cobertura multilingüe está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. Estos documentos prevalecen como backlog detallado; este plan conserva prioridades operativas. En cada sesión actualizar estado/bitácora y seleccionar el pendiente de mayor prioridad con dependencias satisfechas.


## Avance ING-014 — 2026-11-29

Se añadió `src/unicode-grapheme-audit.ts`, exportado desde `src/index.ts`, con 11 pruebas focalizadas. Permite auditar límites de grafemas y rechazar rangos que parten marcas combinantes, secuencias emoji, banderas o CRLF. Conserva offsets UTF-16 e identidad de proyecto/documento/revisión. Estado: **primera versión parcial** por dependencia de datos Unicode del runtime y falta de corpus por escritura. La prueba focalizada pasó 11/11 en Node 22.16.0 / TypeScript 5.8.3; la suite unificada de 250 pruebas permanece pendiente y la versión TypeScript declarada ^5.9.3 no está verificada.


## Avance ING-015 — normalización Unicode reversible

Se añadió `src/reversible-unicode-normalization.ts`, exportado desde `src/index.ts`, con pruebas dedicadas para NFC/NFD, mapa de offsets bidireccional y restauración segura de proyecciones serializadas. El original permanece intacto; los offsets que caen dentro de grafemas se rechazan. Estado parcial: falta corpus por escritura, fingerprint Unicode/ICU, validación completa del paquete y conexión con las demás etapas de ingesta.


## Avance LNG-007 — perfil Unicode por bloque

Se añadió `src/unicode-script-profile.ts` y su API pública en `src/index.ts`. Reconoce 13 scripts del catálogo de 30 idiomas y entrega conteos, mezcla/no clasificada, dirección fuerte, incertidumbre direccional explícita, controles bidi y procedencia UTF-16 por bloque. No infiere idioma; LANG-02 sigue pendiente. Resultado focalizado: typecheck/build y 17/17 tests en Node 22.16.0 / ICU 77.1 / TS global 5.8.3, en harness aislado. La suite integrada de 366 pruebas y TypeScript ^5.9.3 siguen sin validar.


## Avance LNG-008 — perfil de escritura desde el documento canónico

Se añadió `src/canonical-document-script-profile.ts` y `profileCanonicalDocumentScripts` en la API pública. La operación valida versión, identidad, texto, raíz, árbol padre/hijo, nodos terminales y orden de lectura; utiliza slices literales por rangos UTF-16 del modelo, no resegmenta ni normaliza el texto. Los ítems de lista se perfilan una sola vez; contenedores con hijos se excluyen del orden terminal. Agrega scripts/dirección, cobertura y omisiones explícitas bajo presupuestos. El idioma continúa en `und`.

Se definieron 25 pruebas en `tests/canonical-document-script-profile.test.mjs`. No se ejecutaron en este entorno. La suite estática actual suma 308 pruebas en 15 archivos, sin ejecución conjunta. El workflow existente no vigila `1/**`; se documentó `docs/PROPUESTA_CI_AREA_1.md`. El API actual se limita al modelo canónico TXT/Markdown; los adaptadores de otros formatos, LANG-02 y los 30 idiomas siguen pendientes.


## Avance LNG-009 — perfil de escritura desde el libro canónico

Se añadió `src/canonical-book-script-profile.ts` para consumir directamente las estructuras devueltas por los adaptadores canónicos: `{book, documents}` para EPUB/multi-documento y `{book, document}` para DOCX/PDF. El módulo valida árbol, IDs, preorden, orden editorial, métricas y referencias documentales; consolida LNG-008 con presupuestos globales de documentos, bloques y texto. La primera dirección se marca como observada sobre documentos perfilados cuando no hay cobertura total. LANG-02 continúa pendiente.

Se definieron 27 pruebas focalizadas en `tests/canonical-book-script-profile.test.mjs`, pendientes de ejecución. El total estático del área es 333 pruebas en 16 archivos; no se ejecutaron juntas. La API consume snapshots textuales canónicos, no sustituye referencias de páginas/coordenadas ni realiza OCR.


LNG-009 también informa `mixed-script` cuando hay un script reconocido junto con letras de escritura no clasificada, y `partially-determined` para la dirección. El estado no se degrada a `coverage-incomplete` si todos los bloques se examinaron; la incertidumbre del script se comunica por separado.


## Avance LNG-010 — perfil por página y referencia espacial PDF

Se añadió `profileCanonicalPdfPagesAndSpatialText` para consumir el resultado del adaptador PDF digital. Perfila el texto completo de página y cada referencia espacial en capas distintas. Las estadísticas agregadas salen solo de la capa de página, para no duplicar el texto ya repetido en los fragmentos espaciales. Valida la correspondencia libro/documento, páginas, offsets, excerpt, orden, geometría, línea y coordenadas.

La operación mantiene saltos inter-página fuera de los textos de página; consume un presupuesto UTF-16 compartido entre la capa página y la capa de referencias; conserva anotaciones/AcroForm como ámbitos auxiliares no perfilados. No realiza OCR, no reconstruye columnas y no ejecuta UBA completo. Se definieron 31 pruebas focalizadas pendientes de ejecución. El inventario estático del paquete asciende a 366 pruebas en 17 archivos, sin ejecución conjunta acreditada.


### LNG-010 — validación y cobertura

La validación PDF reutiliza el validador del modelo canónico documental para comprobar árbol/raíz/offsets/métricas antes del análisis de página. Las referencias auxiliares también deben respetar offsets locales y geometría finita. `layoutInterpretationComplete` evita marcar como completo un PDF rotado o multicolumna sin interpretación visual; `auxiliaryContentCoverageComplete` mantiene el resultado parcial mientras existan anotaciones/AcroForm que no se perfilan. LNG-010 suma 31 pruebas definidas, no ejecutadas. Total estático: 366 pruebas en 17 archivos.


## Avance ING-016 — 2026-11-30

Se incorpora el perfil Unicode granular de evidencia OCR local: escritura y dirección por bloque, línea y token, con claims contrastados, offsets absolutos, cobertura por granularidad y presupuestos compartidos. Se definen 20 pruebas nuevas; la suite integrada queda en 386 pruebas estáticas en 18 archivos. La nueva suite y la compilación aún no se han ejecutado en el checkout actual, por indisponibilidad DNS de GitHub y porque el TypeScript global disponible es 5.8.3, inferior a ^5.9.3. ING-016 queda parcial. Siguiente puerta: ejecutar typecheck, build y las 386 pruebas sobre un solo SHA con TypeScript ^5.9.3.


## Revalidación vigente — CI #46350028099

El snapshot actual de main (commit 10bacec52ed22527d769f3f687bb73dfa62e3e6e) superó typecheck/build de las áreas 1/2/3, Área 1 391/391, Área 2 421/421, Área 3 650/650 e integración cruzada 14/14. Se ejecutaron también los cuatro escenarios de benchmark: ASCII 16/64 MiB, UTF-8 mixto de 16 MiB con secuencias cortadas en límites de 65.535 bytes y consumidor lento de 1 MiB. La siguiente prioridad del área es ampliar el corpus RTL/CJK y probar fuentes reales; después, diseñar acceso por capítulo/rango y reanudación segura ligada a la identidad/hash de la fuente.


## ING-018 — reanudación segura en streaming

Primera implementación añadida en src/text-document-stream-reader.ts y exportada desde src/index.ts. El checkpoint contiene identidad de proyecto/documento/revisión, longitud, hash declarado, codificación/BOM y offsets absolutos byte/UTF-16 más índice. Al reanudar, chunks debe empezar exactamente en nextByteOffset. El lector valida la coincidencia de metadatos, no calcula el SHA-256: el cargador debe verificar origen y posicionamiento. Siete pruebas nuevas agregadas al archivo de streaming; snapshot pendiente de CI.


## ING-019 — adaptador de fuente por rangos

Primera implementación añadida y exportada. Consume una fuente de almacenamiento que suministra readRange(startByteOffset, maxLength, signal) y close(). Admite rangos parciales, inicio cero o cursor ING-018, offsets globales y BOM ya conocido; al cierre compara bytes obtenidos con la longitud/hash declarados. El adaptador no implementa acceso al disco ni verifica hash: el host proporciona el storage seguro. Nueve pruebas ejecutadas y aprobadas en CI #46351747614; paquete del área 1 407/407. La integración con storage real, verificación hash y seek del anfitrión siguen pendientes.


## ING-020 — adaptador nativo Blob/File

Implementada `createBlobTextDocumentRangeSource(blob, identity)` para que un `File`/`Blob` local use el flujo genérico ING-019. Valida `size === identity.byteLength`, lee `slice(...).stream()` por rangos con límite máximo de 1 MiB, cancela el reader mediante AbortSignal y libera cada lock. `close` es no-op por no existir descriptor persistente. Se agregan tres pruebas (410 casos estáticos esperados); CI del nuevo snapshot pendiente. No calcula SHA-256 y no reemplaza adaptadores de FileHandle de Node/Electron.


### Revalidación de ING-020 — CI #46352295987

Typecheck/build de áreas 1/2/3 aprobados; Área 1 410/410, Área 2 446/446, Área 3 725/725 e integración 14/14. El adaptador Blob/File está validado con fuentes Blob controladas. Próxima dependencia externa al área: conectar el File/Blob real que entregue el host y verificar la revisión/SHA-256 antes de crear la identidad. Para Electron/Node se requiere otro adaptador de FileHandle, no simularlo como Blob.


## ING-021 — adaptador nativo Node.js/Electron FileHandle

Se añade `createNodeFileHandleTextDocumentRangeSource(fileHandle, identity, options)`. Recibe un descriptor previamente abierto por el anfitrión; no abre rutas ni importa módulos/tipos de Node. Valida `stat().isFile()` y `stat().size === identity.byteLength`, y usa lecturas posicionales `read(buffer, offset, length, position)` para no alterar el cursor compartido. La identidad y el SHA-256 deben proceder del cargador; el adaptador no calcula el hash.

Por defecto toma propiedad del descriptor y ejecuta `close()` al terminar, incluidas las rutas de rechazo de validación; `closeOnFinish: false` permite al anfitrión conservar la propiedad y cerrar manualmente. Seis pruebas añadidas para archivo temporal real, reanudación después de reabrir, lecturas parciales, archivos no regulares/tamaño incorrecto, propiedad explícita y AbortSignal previo. Total estático esperado: **416 pruebas en 19 archivos**. CI pendiente.

Límite de cancelación: `FileHandle.read()` no recibe AbortSignal; el adaptador comprueba la señal antes y después de cada lectura, pero no puede interrumpir una llamada nativa ya pendiente. El cierre del descriptor puede esperar a que esa operación termine. Mantener chunks pequeños y no presentar esta cancelación como interrupción instantánea de I/O.


### Resultado ING-021 — CI #46353080692

Se validó la fuente nativa FileHandle en el mismo snapshot de código: typecheck/build 1/2/3; Área 1 416/416, Área 2 446/446, Área 3 746/746 e integración cruzada 14/14. Continúa pendiente la conexión del descriptor que abre el anfitrión, junto con la verificación real de hash/revisión antes de crear la identidad.


## ING-022 — verificación SHA-256 incremental de FileHandle

Se añade Sha256, implementación incremental propia sin dependencias y con memoria fija por bloque de 64 bytes/estado. La nueva fábrica createVerifiedNodeFileHandleTextDocumentRangeSource calcula la huella de todo el archivo desde el descriptor ya abierto, antes de exponer la lectura incremental. El pase usa por defecto 256 KiB y permite configurar hasta 1 MiB; el paquete mantiene el máximo de fuente de 64 MiB.

El verificador comprueba la longitud y metadatos del descriptor antes/después del hash; compara el digest real con la identidad declarada; vuelve a comprobar metadatos antes y después de cada rango. Ante hash incorrecto, EOF prematuro, mutación visible o cancelación, rechaza y cierra por defecto. closeOnFinish: false conserva la propiedad del anfitrión.

Se añadieron seis pruebas del SHA-256 (vectores conocidos, fronteras de bloque, fragmentación de un byte, 5 MiB no alineados, un millón de letras a, digest inmutable) y siete pruebas de la fábrica verificada (archivo real, hash incorrecto, lecturas parciales, EOF, cambios de metadatos antes y después, cancelación/propiedad). Las 429 pruebas del área 1 pasaron en CI #46354259322.

**Límite de seguridad:** tamaño/mtime/ctime/inodo/dispositivo detectan mutaciones ordinarias, no equivalen a un snapshot inmutable del sistema de archivos. Un proceso con permisos para modificar y restaurar metadatos puede eludir parte de esta protección; para garantías más fuertes el anfitrión debe abrir una copia/snapshot inmutable y restringir escrituras concurrentes. AbortSignal se comprueba entre operaciones; una lectura nativa pendiente no puede interrumpirse.


### Resultado ING-022 — CI #46354259322

El commit de tests 7fe01488edf588dfee7b9a21296b059d15ba4775 cerró con SUCCESS. Typecheck/build 1/2/3 aprobados; Área 1 429/429, Área 2 446/446, Área 3 778/778 e integración 14/14. Los cuatro benchmarks conservaron un máximo de un fragmento de entrada pendiente y cero al finalizar. Sigue pendiente el selector/cargador de archivos del anfitrión y un mecanismo de snapshot inmutable que impida escrituras concurrentes.


## ING-022 — extensión de verificación SHA-256 a Blob/File

Se añade createVerifiedBlobTextDocumentRangeSource para calcular el SHA-256 del contenido Blob/File antes de entregar la fuente por rangos. Utiliza la misma clase Sha256 que FileHandle y recorre Blob.slice(start,end).stream() por porciones de 256 KiB por defecto, configurable hasta 1 MiB. No utiliza arrayBuffer() sobre el archivo completo.

Se comprueba identidad, longitud exacta, EOF completo, límite de porción, señal de cancelación entre porciones y coincidencia del digest real. Blob/File ofrece contenido inmutable a la API; no necesita fingerprint de metadatos ni cierre de descriptor. Cinco pruebas nuevas cubren hash correcto, incorrecto, Blob vacío, tamaño inconsistente y cancelación/límites. Total del área: **434 pruebas aprobadas en 20 archivos** en CI #46354792749.


### Resultado de verificación Blob/File — CI #46354792749

Typecheck/build de las tres áreas aprobados; Área 1 434/434, Área 2 447/447, Área 3 788/788 e integración 15/15. La variante Blob calcula su digest real por porciones y comparte Sha256 con FileHandle. Continúa pendiente integrar el selector/cargador de la aplicación anfitriona y controlar los permisos del archivo seleccionado.


## 2026-11-30 — Corrección de prueba de serialización LNG-002

La primera ejecución integrada del manifiesto de perfiles (#46356736809) compiló las tres áreas, pero Área 1 terminó 465/466. La única falla fue una expresión regular aplicada al JSON serializado: el identificador válido `offsetMapModule` contenía la subcadena `Map`, por lo que la prueba confundía un nombre de propiedad con una instancia runtime de `Map`.

La prueba se endurece sin eliminar cobertura: inspecciona recursivamente valores y prototipos para rechazar realmente `Map`, `Set`, `Date`, `RegExp`, `undefined`, funciones, símbolos, bigint y números no finitos; comprueba serialización determinista y round-trip mediante `JSON.parse`. Total esperado permanece en 466 pruebas. Typecheck/build y la suite corregida requieren una nueva CI antes de declarar LNG-002 validado.


### Revisión de la primera corrección LNG-002 — 2026-11-30

La CI #46359366260 confirmó typecheck/build 1/2/3, pero el runner de Node no pudo importar `language-runtime-profile.test.mjs`: un template literal anidado en la escritura del test cortó el archivo en la inicialización de `path` y produjo `SyntaxError: Invalid or unexpected token`. La corrección se reescribe con cadenas simples y concatenación, sin template literals anidados. La suite debe volver a ejecutarse antes de cerrar el incidente.


## 2026-11-30 — Corrección de serialización LNG-002 y saneamiento de test

La primera CI #46356736809 detectó una aserción textual que confundía el identificador válido `offsetMapModule` con un objeto runtime `Map`. La primera corrección generada presentó una cadena cortada; la segunda conservó una cola de código duplicada fuera de los tests. Las ejecuciones #46359366260 y #46359537303 confirmaron respectivamente esos errores de sintaxis, aunque typecheck/build 1/2/3, las suites 2 y 3 y la integración cruzada pasaron.

La versión actual de `tests/language-runtime-profile.test.mjs` conserva las 16 pruebas originales, sustituye la búsqueda de subcadenas por inspección recursiva de valores/prototipos JSON y termina exactamente al cierre del último test legítimo. La CI de este snapshot debe aprobar 466/466; hasta entonces LNG-002 sigue parcial y `metadata-only`.


## Validación final LNG-002 — 2026-11-30

CI [#46359850663](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46359850663), commit `62d15dfb9eb74eb49a6533b5d89b229a765ef097`: typecheck/build de las tres áreas aprobados; Área 1 **466/466**, Área 2 **463/463** e integración cruzada **18/18**. Área 3 terminó 830/835 por cinco fallos de sus adaptadores de hallazgos; no pertenece al ámbito de 1/ y no impidió que la integración 1→2→3 pasara.

LNG-002 queda cerrado como **manifiesto declarativo validado**, no como validación operativa de los 30 idiomas. Siguiente tarea propietaria: LNG-003, detección conservadora de idioma/variante/mezcla con evidencia, calibración y abstención.
