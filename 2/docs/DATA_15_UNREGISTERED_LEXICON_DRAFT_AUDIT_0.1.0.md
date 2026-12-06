> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` de estos borradores léxicos son etiquetas heredadas. La evaluación lingüística la realiza el asistente de IA por idioma/tag conforme a DATA-189; no se exige revisión nativa humana. Estos borradores asistidos por IA conservan su procedencia y no se convierten en autoría humana ni gold. Falta migrar parser, métricas y estados a evidencia IA; los controles de derechos/privacidad y la elegibilidad del intake siguen siendo independientes.

# DATA-15 — Auditoría separada de borradores léxicos no registrados

**Área:** 2 — adquisición y observabilidad de recursos lingüísticos  
**Fecha:** 2026-12-01  
**Versión del módulo:** 0.1.0  
**Paquete:** 0.12.58  
**Estado:** implementación y auditoría viva publicadas; CI de código verificada

## 1. Hallazgo

Área 1 publicó un registro independiente para la expansión lexicon-v0.3.0:

- 30 archivos JSONL, uno por idioma base.
- 32 entradas por archivo; 960 entradas en total.
- Autoría assistant-generated-original-draft.
- Política no-third-party-dataset-used.
- Revisión pending-native-speaker-review.
- Estado unregistered-draft; packageIntegration=false y packageManifestReference=false.
- Identidad Git blob SHA-1 y byteLength fijados en el registro.
- Los archivos viven en packages/{code}/drafts/ y no aparecen en manifest.resources.

La expansión se mantiene fuera de los manifiestos activos porque aún requiere revisión lingüística y coordinación de versión. El inventario activo de Área 1 tiene 60 recursos y 1.440 entradas léxicas: dos recursos por idioma, 48 filas por idioma.

## 2. Objetivo y separación

Hacer visible y verificable este material en el escáner local de Área 2 sin fingir que está registrado, aprobado o validado lingüísticamente.

- Los recursos de manifest.resources siguen pasando por DATA-12.
- El registro drafts/lexicon-v0.3.0/registry.json pasa por DATA-15.
- DATA-15 nunca añade sus borradores a lexiconResourceCount, lexiconEntryCount, approvedLexiconResourceCount ni G-DATA-30.
- Ninguna fila léxica se mezcla con corpus literarios/dialogales, las familias de observación de manuscritos ni gold.

## 3. Validaciones

El módulo source-lexicon-draft-registry.ts valida:

1. Identidad exacta del registro, versión, estado, integración desactivada, autoría, política de no usar datasets de terceros, revisión pendiente y motivo de separación.
2. Los 30 idiomas únicos y sus 30 rutas esperadas; no admite rutas arbitrarias ni referencias a manifiestos activos.
3. 32 filas por archivo y 960 filas totales, UTF-8 estricto, JSONL sin líneas vacías y esquema/campos exactos.
4. languageTag y variantTag iguales al código base del paquete; no extrapola a variantes regionales.
5. IDs de entrada y concepto únicos, POS con sintaxis controlada, texto Unicode bien formado y longitudes acotadas.
6. Etiquetas homogéneas assistant-generated-original-draft, no-third-party-dataset-used y pending-native-speaker-review.
7. byteLength y Git blob SHA-1 exactos, además de SHA-256 calculado desde los bytes recibidos.
8. Ausencia de solapamientos de conceptId con los recursos léxicos activos del idioma.

El módulo implementa localmente Git blob SHA-1 para comprobar la identidad del objeto fijada por el registro. Ese hash no es una firma de autoría ni autentica a una persona. SHA-256 se calcula adicionalmente sobre los bytes. El decodificador UTF-8 estricto también es propio y no depende de TextDecoder.

## 4. Integración con el intake local

El script ingest-own-language-data.mjs busca el índice opcional data/own-language-packs/drafts/lexicon-v0.3.0/registry.json. Si existe, valida el índice y lee sus 30 archivos de forma local y de solo lectura, usando los controles existentes de archivo regular, límite de tamaño y confinamiento de ruta.

El importador DATA-12 expone conceptIds validados —solo identificadores, nunca lemas, glosas o definiciones— para que el auditor compare la versión activa con el borrador.

La comparación declara activeOverlapCheckStatus=complete únicamente si hay 48 conceptos activos distintos por cada uno de los 30 idiomas. Si falta algún recurso activo o el inventario no cubre los 30 idiomas, declara partial; no presenta un cero de solapamientos parcial como si se hubiera comparado todo.

El informe añade:

- unregisteredLexiconDraftAudit: estado, hashes, revisión, conteos, comparación con activos y comprobación de manifiestos;
- unregisteredLexiconDraftEntryCount: total de filas no registradas auditadas;
- languages[].unregisteredLexiconDraftEntryCount y variants[baseTag].unregisteredLexiconDraftEntryCount;
- advertencia explícita de que el lote no forma parte de los manifiestos funcionales.

Un registro ausente se informa como not-present. Un índice, ruta, hash o archivo defectuoso se informa como blocked y hace que el escaneo global sea partial. La auditoría necesita además las rutas reales de recursos de los 30 manifiestos; solo declara verified-unregistered-draft si compara los 30 manifiestos y los 30 inventarios activos. Si un manifiesto referencia la ruta del JSONL de borrador, rechaza el lote; si falta un manifiesto, devuelve partial-unregistered-draft. No hay fallback que promocione el lote a recurso activo.

## 5. Estado verificable del snapshot

La auditoría del snapshot de Área 1 busca confirmar los siguientes valores, sin asumirlos por documentación:

| Categoría | Resultado auditado |
|---|---:|
| Recursos léxicos activos | 60 |
| Entradas léxicas activas | 1.440 |
| Borradores no registrados | 30 archivos |
| Entradas de borrador v0.3.0 | 960 |
| Idiomas con borrador | 30/30 |
| Solapamiento de conceptId con el léxico activo | 0 |
| Revisión de v0.3.0 | pending-native-speaker-review |
| Manifiestos contrastados contra rutas reales | 30/30 |
| Referencias activas a los JSONL de borrador | 0 |
| Referencias en manifest.resources | 0/30 |

verified-unregistered-draft significa exclusivamente que la estructura, el inventario, los hashes, los tags y las reglas de separación fueron comprobados. No significa que los 960 lemas sean correctos, que un hablante nativo los haya aprobado ni que estén disponibles para los extractores de manuscritos.

## 6. Límites y puertas P0

- Los 960 registros son borradores originales asistidos por IA; no son corpus de escritura humana, corpus literario/dialogal, datos gold ni anotaciones adjudicadas.
- Todos mantienen revisión nativa pendiente. La prueba de software no los aprueba.
- Solo cubren 30 tags base; no hay inferencia hacia las 67 variantes regionales restantes.
- La función no activa, copia, mueve ni modifica archivos de Área 1.
- No se descargan recursos ni se añade una dependencia funcional externa.
- gateEffect permanece none.
- G-DATA-30 y G-EXTRACT-30 no cambian; la interpretación sigue bloqueada.

## 7. Archivos de Área 2

- src/source-lexicon-draft-registry.ts — auditoría del índice y los 30 JSONL.
- src/source-lexicon-jsonl-ingestion.ts — exportación de IDs de concepto validados para comparación, sin exponer las palabras.
- src/index.ts — exportación pública.
- scripts/ingest-own-language-data.mjs — lectura local y reporte separado.
- tests/source-lexicon-draft-registry.test.mjs — positivos, negativos, hashes, rutas, etiquetas, UTF-8 y solapamientos.
- tests/source-lexicon-jsonl-ingestion.test.mjs — salida de IDs validados.
- tests/ingest-own-language-data.test.mjs — auditoría viva de 30 idiomas y 960 borradores.

## 8. Siguiente paso

La integración técnica permite observar la expansión sin aceptar su contenido. La revisión lingüística real y la evidencia por variante corresponden al flujo de recursos de Área 1 y deben realizarse por responsables competentes.

La prioridad principal de Área 2 continúa siendo recibir corpus narrativo original creado dentro del proyecto y procesarlo con evidencia y métricas por idioma/variante: estructura de texto, diálogo, acciones/eventos, tiempo/espacio y gold. No iniciar interpretación ni convertir fixtures o borradores asistidos por IA en cobertura humana.


## 9. Verificación viva y CI de DATA-15 (2026-12-01)

La auditoría viva ejecutada por la CLI verificó:

- 30/30 manifiestos cargados desde Área 1.
- 30/30 archivos JSONL v0.3.0, 32 filas por archivo y 960 entradas.
- 30/30 comparaciones de conceptId con los 48 conceptos activos por idioma; solapamientos: 0.
- 30/30 listas de rutas de recursos de manifiestos comprobadas contra el path relativo del borrador; referencias encontradas: 0.
- Los borradores siguen fuera de los recursos activos y con revisión nativa pendiente.

**CI del commit de código 1665a672 (antes del cambio de versión):** typecheck/build correcto; Área 2 **866/866**; integración real Área 2→3 **15/15**. La integración cruzada 1→2→3 está en el workflow asociado y debe quedar confirmada al finalizar. En ese mismo workflow persiste un fallo de expectativa de mensaje en Área 3 (test 601), ajeno a DATA-15. El workflow global también informa tres validaciones de archivos de referencia de Área 1 (320, 961, 963), ajenas a Área 2.

El cambio de versión a 0.12.58 no altera el código. Su workflow se comprueba por separado; no se confunde la validación del commit 1665a672 con la del bump.


## DATA-15.1 — comprobación real de referencias a manifiestos (2026-12-01)

Se reforzó el criterio de verificación: el auditor ya no se basa solo en packageManifestReference=false declarado por el índice. El CLI pasa las rutas reales de manifest.resources de los 30 paquetes; el parser comprueba que cada lista sea válida y canónica y contrasta la ruta relativa de cada JSONL v0.3.0 contra la lista efectiva del manifiesto correspondiente. Rechaza referencias activas y rutas con segmentos vacíos, . o .., barras invertidas, esquemas/drive o rutas absolutas.

El resultado incluye manifestReferenceCheckStatus, manifestReferenceCheckedLanguageCount y activeManifestDraftReferenceCount. Solo se emite verified-unregistered-draft si hay 30/30 comparaciones activas de conceptId y 30/30 comprobaciones de rutas de manifiesto. Un inventario incompleto pasa a partial-unregistered-draft; el escaneo global queda partial. Se añadieron pruebas para referencia real, ruta no canónica y manifiesto ausente.


## DATA-15.1 — cierre CI y auditoría viva del paquete 0.12.58 (2026-12-01)

Código verificado en el commit f4fa8e2d (paquete 0.12.58): typecheck/build de Áreas 2 y 3 correcto; suite de Área 2 **867/867**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991103. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991090. Aunque el workflow global concluyó failure por suites externas, los pasos de Área 2 y las pruebas de integración cruzada finalizaron en verde.

La auditoría viva del registro v0.3.0 verificó los 30 archivos/960 filas, 48 conceptId activos por idioma, 30/30 comparaciones sin solapamiento y las rutas reales de manifest.resources de 30/30 paquetes; referencias activas a los JSONL de borrador: **0**. Un manifiesto incompleto o una ruta no canónica deja el resultado partial/blocked; no puede elevarse a verified-unregistered-draft.

Fallos externos del workflow cruzado: Área 1, tests 320, 961 y 963 (comprobaciones de archivos de referencia); Área 3, test 601 (expectativa textual del catálogo de idiomas). No se modificaron archivos fuera de 2/ para esta entrega.

**Cobertura de producto sin cambios:** los 960 borradores siguen assistant-generated-original-draft y pending-native-speaker-review, fuera de manifest.resources. Los recursos activos anteriores (1.440 filas léxicas y 180 muestras ortográficas) también siguen pendientes de revisión nativa. Corpus literario/dialogal humano recibido: 0. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.
