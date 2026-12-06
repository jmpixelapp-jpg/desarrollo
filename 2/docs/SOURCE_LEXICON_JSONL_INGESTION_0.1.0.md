> **ACLARACIÓN DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` y `pending-native-linguistic-review` que aparecen en snapshots y contratos antiguos son etiquetas heredadas, no un requisito vigente de revisión lingüística humana. La evaluación lingüística la realiza el asistente de IA por idioma/tag según DATA-189. Hasta registrar evidencia de esa evaluación, no declarar calidad lingüística, variante o naturalidad validadas. La procedencia assistant-generated-original-draft/sample, humanAuthored:false y not-gold se conserva; los controles de autoría, derechos y privacidad siguen separados.

# DATA-12 — Ingesta estructural de semilla léxica original (0.1.0)

**Módulo:** `src/source-lexicon-jsonl-ingestion.ts`  
**API:** `ingestSourceLexiconJsonlResource`  
**Familia:** `lexicon`, separada del corpus literario/dialogal y de las 14 familias de observación de manuscritos.

## Alcance

Consume JSONL locales declarados en los 30 manifiestos de Área 1. La semilla actual aporta 16 entradas por idioma base, 480 en total. No descarga ni importa datos; lee los bytes presentes en la copia local del repositorio.

## Validaciones propias

- Familia/formato exactos: `lexicon` / `jsonl`.
- Origen `project-authored`, titularidad del proyecto y privacidad no personal o desidentificada.
- byteLength y SHA-256 del archivo, digest y longitud UTF-8 del texto.
- JSONL no vacío, sin líneas vacías, esquema 1.0.0 y campos exactos.
- IDs y conceptos únicos; idioma y variante base coincidentes con el manifiesto.
- Autoría exacta `project-original-ai-assisted-draft` y política `no-third-party-dataset-used`.
- Revisión exacta `pending-native-speaker-review`; el módulo no inventa ni promueve aprobaciones.

La salida contiene solo identificadores/counts/hash y estado; nunca lemas, glosas, definiciones ni texto fuente.

## Estado y límites

Los 30 recursos están pendientes de revisión nativa. Son borradores asistidos por IA, no corpus de escritura humana ni datos empíricos de autores humanos. Cobertura de la semilla: 30/30 idiomas base, 30/97 variantes, 1/14 familias. No prueba calidad lingüística, no crea traducciones ni ejecuta interpretación. No cambia G-DATA-30 ni G-EXTRACT-30.

## Pruebas

Las pruebas unitarias utilizan fixtures sintéticas solo para validar comportamiento. Una prueba adicional recorre los 30 recursos JSONL del checkout y exige 480 entradas, 30 recursos pendientes, 97 tags de alcance, cero documentos de corpus y ausencia de palabras/definiciones en el informe.


## DATA-12.1 — referencias completas de procedencia

La validación exige referencias del expediente con prefijos `owner-instruction:`, `assistant-authored:` y `project-original:`, además de fecha parseable. La entrada CLI decodifica los bytes con UTF-8 fatal antes de invocar el módulo; el módulo exige que SHA-256 y longitud UTF-8 del texto coincidan con los bytes leídos. Esto comprueba la coherencia formal de los metadatos; no certifica la verdad del expediente ni sustituye una revisión humana.


## DATA-12.2 — expansión de léxico en dos versiones por idioma

El inventario de Área 1 evolucionó: cada uno de los 30 paquetes declara ahora dos recursos `lexicon`: `core-0.1.0` y `expanded-0.2.0`. La versión core utiliza `project-original-ai-assisted-draft`; la expansión declara `assistant-generated-original-draft`. DATA-12.2 acepta solo esas dos etiquetas cerradas, exige que cada recurso mantenga una sola etiqueta homogénea y conserva ambos estados en el informe. No acepta autoría humana no acreditada, fuentes externas ni filas sin revisión pendiente.

La prueba en vivo deriva las cantidades desde los 30 manifiestos y los JSONL reales. Comprueba cada byteLength/SHA-256, idioma/variante, referencias internas, política de datos propios, estado de revisión y recuento por recurso, sin fijar 30 recursos ni 480 entradas. También verifica que el informe no incluya lemas, glosas ni definiciones.

La auditoría de manifiestos confirma 60 recursos léxicos esperados: 30 paquetes × 2 versiones. Cada recurso de la semilla se conserva en su variante base; las variantes regionales no se cubren por inferencia. Toda la semilla continúa pendiente de revisión nativa; no es corpus humano ni gold.


## DATA-12.3 — campo opcional semántico de expansión

La versión expanded 0.2.0 incluye `semanticScopeEs` en algunas filas y lo omite en otras. DATA-12.3 lo admite como único campo opcional conocido; cuando aparece debe ser una cadena no vacía con Unicode bien formado y límite de longitud. El esquema base sigue exigiendo todos sus campos y rechaza cualquier propiedad no declarada. El campo no se devuelve en el informe.


## DATA-12.4 — inventario exacto y CI verde de Área 2 (2026-12-01)

Se verificaron los 60 archivos JSONL referenciados en los 30 manifiestos actuales:

| Serie | Archivos | Entradas por archivo | Total |
|---|---:|---:|---:|
| core 0.1.0 | 30 | 16 | 480 |
| expanded 0.2.0 | 30 | 32 | 960 |
| **Total léxico** | **60** | **48 por idioma base** | **1.440** |

Los 60 recursos y las 1.440 entradas siguen pendientes de revisión nativa; todas las filas están marcadas como borrador AI-assisted. Solo hay recepción léxica para la variante base de cada uno de los 30 idiomas; las 67 variantes restantes no reciben cobertura por inferencia. El corpus literario/dialogal y los documentos de autor todavía suman cero en esta adquisición. Solo 1 de las 14 familias de datos está presente. G-DATA-30 y G-EXTRACT-30 siguen cerradas; la interpretación sigue bloqueada.

La prueba en vivo contrasta todos los manifiestos y JSONL, verifica SHA-256 y byteLength por archivo, comprueba autoría/procedencia/estado y no permite que el informe filtre lemas, glosas, definiciones o alcances semánticos.

**CI commit 9f3ace9c:** typecheck/build de Área 2 y suite de Área 2 correctos (**811/811**); prueba real de integración Área 2→3 correcta. El workflow combinado continúa rojo por pruebas ajenas a `2/`: Área 1 reporta SHA-256 discrepantes en los recursos de referencia CLDR/UCD y un conteo de descriptors UCD desactualizado; Área 3 falla el caso de expansión regional `zh-Hans`. No se modificaron esas carpetas ni se atribuyeron esos fallos al intake de Área 2.


## DATA-12.5 — cierre de CI del baseline 0.12.43 (2026-12-01)

Commit verificado: `1db53815eb8130d98f4d25c3d0adb7a7c06e745e`.

- Área 2: typecheck/build correcto.
- Suite Área 2: **811/811 aprobadas, 0 fallidas**. La prueba en vivo valida 30 paquetes, 60 JSONL, 1.440 registros, los digests y el aislamiento del contenido.
- Integración real Área 2→3: aprobada.
- Workflow general: fallido por tests externos al alcance `2/`. Área 1: prueba CLDR de integridad con varios SHA-256 discrepantes y prueba UCD con inventario esperado 28 frente a 29 y un SHA-256 distinto. Área 3: prueba regional `zh-Hans` falla al exigir un texto/variante presente.
- Ningún archivo fuera de `2/` fue modificado por esta entrega. No se corrigieron ni ocultaron fallos de otras áreas.

**Estado de producto:** 1.440 borradores léxicos AI-assisted recibidos y estructuralmente verificados; 0 aprobados por hablantes nativos; 0 documentos de corpus literario/dialogal recibidos por este intake; 30/97 variantes y 1/14 familias. La adquisición total y la interpretación siguen bloqueadas.


## DATA-13 — segunda familia recibida por Área 2 (2026-12-01)

La familia orthography-unicode se valida mediante un parser aparte; no se mezcla con lexicon. Los 30 manifiestos aportan 30 JSONL, seis tipos de muestras por archivo y 180 muestras en total. Cada muestra declara authorship assistant-generated-original-sample y pending-native-speaker-review. El validador verifica la secuencia literal de puntos de código y excluye texto, notas y arrays U+ del reporte.

Conteo estructural actual del intake: 60 recursos lexicon / 1.440 entradas y 30 recursos orthography-unicode / 180 muestras. Ambos grupos son AI-assisted y siguen pendientes de revisión humana. Cobertura solo en 30 tags base de 97 y dos de 14 familias. No hay corpus literario/dialogal humano recibido por este intake. G-DATA-30 y G-EXTRACT-30 siguen 0/30 completas; interpretación bloqueada.

CI commit f3d440f: Área 2 typecheck/build y 818/818 pruebas aprobadas; integración real 2→3 aprobada. El workflow combinado mantiene fallos ajenos a Área 2: integridad CLDR/UCD en Área 1 y prueba zh-Hans en Área 3.


## DATA-15 — auditoría de expansión léxica no registrada v0.3.0 (2026-12-01)

El validador DATA-12 expone ahora la lista ordenada de conceptIds validados, sin devolver lemas, glosas ni definiciones. Área 2 usa esos identificadores exclusivamente para contrastar la expansión v0.3.0, registrada fuera de manifest.resources. El nuevo parser source-lexicon-draft-registry.ts valida el índice, los 30 archivos, 32 filas por idioma, UTF-8, identidad Git blob SHA-1, SHA-256, tags base, autoría AI-assisted y revisión pendiente. Comprueba solapamiento de conceptId con los 48 conceptos activos por idioma y solo declara la comparación completa si verificó los 30 idiomas.

El informe local expone la auditoría como un campo separado. No incrementa lexiconResourceCount, lexiconEntryCount ni las cifras de recursos aprobados. Los 960 borradores permanecen fuera de los manifiestos y en pending-native-speaker-review; no son corpus humano ni gold. Detalle: DATA_15_UNREGISTERED_LEXICON_DRAFT_AUDIT_0.1.0.md.


## DATA-15.1 — cierre CI y auditoría viva del paquete 0.12.58 (2026-12-01)

Código verificado en el commit f4fa8e2d (paquete 0.12.58): typecheck/build de Áreas 2 y 3 correcto; suite de Área 2 **867/867**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991103. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991090. Aunque el workflow global concluyó failure por suites externas, los pasos de Área 2 y las pruebas de integración cruzada finalizaron en verde.

La auditoría viva del registro v0.3.0 verificó los 30 archivos/960 filas, 48 conceptId activos por idioma, 30/30 comparaciones sin solapamiento y las rutas reales de manifest.resources de 30/30 paquetes; referencias activas a los JSONL de borrador: **0**. Un manifiesto incompleto o una ruta no canónica deja el resultado partial/blocked; no puede elevarse a verified-unregistered-draft.

Fallos externos del workflow cruzado: Área 1, tests 320, 961 y 963 (comprobaciones de archivos de referencia); Área 3, test 601 (expectativa textual del catálogo de idiomas). No se modificaron archivos fuera de 2/ para esta entrega.

**Cobertura de producto sin cambios:** los 960 borradores siguen assistant-generated-original-draft y pending-native-speaker-review, fuera de manifest.resources. Los recursos activos anteriores (1.440 filas léxicas y 180 muestras ortográficas) también siguen pendientes de revisión nativa. Corpus literario/dialogal humano recibido: 0. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.
