# Expansión léxica original asistida por IA — 32 conceptos × 30 idiomas (v0.3.0)


# Entrega léxica original asistida por IA v0.3.0 — 2026-12-01

**Rama:** `main` · **Área:** `1/` · **Política:** PROPIO-01 · **Estado:** borrador candidato, revisión lingüística pendiente.

## Alcance incorporado

Se redactó un archivo candidato por código base. Tras comprobar la incompatibilidad del contrato de Área 2, se conservó fuera de `manifest.resources` en `data/own-language-packs/packages/{code}/drafts/own-expanded-lexicon-0.3.0.jsonl`. Cada archivo contiene 32 conceptos nuevos: BREAD, MILK, EGG, SALT, SUGAR, FRUIT, VEGETABLE, MEAT, CLOTHING, SHOE, TABLE, CHAIR, BED, KITCHEN, SCHOOL, TEACHER, STUDENT, DOCTOR, MARKET, MONEY, MORNING, EVENING, WEEK, MONTH, YEAR, TODAY, TOMORROW, YESTERDAY, LOVE, FEAR, ANGER y HOPE. Cada fila registra lema, clase gramatical inicial, glosa y definición española común, etiqueta base, marca explícita de autoría asistida por IA y revisión pendiente.

La entrega comprende **32 × 30 = 960 registros** en 30 JSONL. Los manifiestos se actualizaron inicialmente a `0.0.4`, pero se restauraron a `0.0.3`; el borrador v0.3.0 ya no forma parte de los recursos registrados. Los 32 registros son candidatos de vocabulario y no una base lexicográfica exhaustiva.

| Código | Idioma | Registros |
|---|---|---:|
| en | Inglés | 32 |
| zh | Chino mandarín | 32 |
| es | Español | 32 |
| fr | Francés | 32 |
| de | Alemán | 32 |
| ru | Ruso | 32 |
| ja | Japonés | 32 |
| pt | Portugués | 32 |
| it | Italiano | 32 |
| ar | Árabe | 32 |
| ko | Coreano | 32 |
| nl | Neerlandés | 32 |
| hi | Hindi | 32 |
| bn | Bengalí | 32 |
| ur | Urdu | 32 |
| tr | Turco | 32 |
| pl | Polaco | 32 |
| sv | Sueco | 32 |
| fa | Persa (farsi) | 32 |
| id | Indonesio | 32 |
| vi | Vietnamita | 32 |
| el | Griego | 32 |
| he | Hebreo | 32 |
| uk | Ucraniano | 32 |
| ro | Rumano | 32 |
| cs | Checo | 32 |
| th | Tailandés | 32 |
| da | Danés | 32 |
| no | Noruego (Bokmål como base) | 32 |
| ta | Tamil | 32 |

## Trazabilidad de publicación

- `98f6dc20decc10a94f7b67b35ca57074e16de439` — en, zh, es, fr, de, ru.
- `0cc23e0415e2c8b89a91d5130fa5d78d44796db0` — ja, pt, it, ar, ko, nl.
- `03926c26fcd4ff769a133bdb805f07614a64a21d` — hi, bn, ur, tr, pl, sv.
- `00c93c7585319d04d836c21bcd81a5f75f75ea9a` — fa, id, vi, el, he, uk.
- `3276798aee15c4c4c62287a87f756628d6471b80` — ro, cs, th, da, no, ta.

## Verificación remota realizada

Se volvieron a recuperar desde GitHub los 30 manifiestos y los 30 JSONL del nuevo recurso. Para cada paquete se comprobó: versión `0.0.4`; existencia del recurso esperado; 32 líneas; parseo JSON de cada fila; idioma y variante base; marca de autoría `assistant-generated-original-draft`; `reviewStatus=pending-native-speaker-review`; recálculo de longitud UTF-8 y SHA-256 comparado con el manifiesto. Resultado: **30/30 archivos íntegros; 960/960 filas parseables; 30/30 hashes y longitudes coincidentes**. La implementación SHA-256 usada se comprobó además con el vector estándar de control `abc`.

Esta comprobación es una verificación remota de formato e integridad del lote; no equivale al auditor oficial local, revisión humana ni validación lingüística experta.

## Estado acumulado y límites

- Léxico activo en manifiestos: 48 filas por idioma base (16 core + 32 expansión 0.2.0): **1.440 registros**. Borrador v0.3.0 fuera de manifiestos: **960 filas adicionales**.
- Ortografía/Unicode: 6 muestras candidatas por idioma base: **180 registros**.
- Familias presentes: `lexicon` y `orthography-unicode` (2 de 14), solo para los 30 tags base (30 de 97). Cobertura declarada: **60 de 1.358 pares familia × variante**; faltan 1.298 pares.
- Todas las entradas nuevas permanecen pendientes de revisión por hablantes competentes. No se registraron revisores, evidencias de aprobación ni adjudicaciones ficticias.
- No se importaron diccionarios, corpus ni datasets de terceros para redactar esta tanda. Los lemas son propuestas asistidas por IA, no transcripciones ni corpus documentales de hablantes.
- No se adquirieron corpus literarios auténticos, corpus de diálogo ni gold; no se cubren variantes regionales con los datos base.
- **G-DATA-30 continúa BLOQUEADA; 0/30 paquetes READY_OFFLINE.** Esta entrega no satisface por sí sola el mandato de obtener material auténtico ni habilita LNG-012.

## Pruebas no ejecutadas

No se ejecutaron en esta sesión `npm --prefix 1 run audit:own-data`, typecheck, build ni la suite Node completa, porque el checkout local de la carpeta del repositorio no está disponible en este entorno. No se atribuye éxito de CI a estos commits. La verificación remota anterior sí se ejecutó sobre el contenido publicado.

## Siguiente paso obligatorio

Continuar la adquisición de material verdaderamente original del equipo o de autores encargados con cesión verificable, en especial muestras y anotaciones que permitan completar las 12 familias restantes. Mantener revisión pendiente hasta recibir evidencia humana real; cubrir variantes regionales con recursos independientes. El auditor oficial debe ejecutarse en el checkout del proyecto y G-DATA-30 no se cierra hasta que sus 30 paquetes alcancen `READY_OFFLINE`.

## Estado corregido tras CI — 2026-12-01

Los 960 registros v0.3.0 ya no se encuentran en `resources/` ni en los manifiestos activos. Se preservan en `packages/{code}/drafts/own-expanded-lexicon-0.3.0.jsonl`, con un índice separado. Los manifiestos están en versión `0.0.3`, tres recursos por paquete y 48 filas léxicas activas por idioma. La razón es el contrato de Área 2, que aún fija 48/2/60/1.440; añadir un tercer recurso produjo `80 !== 48`. El contenido no se perdió.

El índice es `data/own-language-packs/drafts/lexicon-v0.3.0/registry.json`. El verificador `scripts/verify-lexicon-v0.3-drafts.mjs` y la prueba `tests/lexicon-v0.3-draft-registry.test.mjs` comprueban archivos, 960 filas, hashes, byteLength, marcas de revisión y separación de los manifiestos. Comando: `npm run verify:lexicon-drafts`.

En CI para HEAD `f3d440fff9abd15c244fd52c967abf93bf5004c0`: typecheck/build correcto; Área 2 818/818; integración real 21/21; Área 1 931/934 por tres verificaciones CLDR/UCD; Área 3 1.156/1.157 por `zh-Hans`. El flujo global no está verde. Los 960 candidatos siguen fuera del intake, pendientes de revisión y no cuentan como corpus ni gold.


## Corrección definitiva de integridad y compatibilidad — 2026-12-01

Las huellas SHA-256 del índice preliminar se habían calculado sobre una representación textual intermedia y no coinciden con los bytes exactos leídos por Node; la prueba de CI detectó el error. Se reemplazan por identificadores `gitBlobSha1` obtenidos del árbol de GitHub. El test recalcula el hash del objeto Git desde los bytes (`blob {length}\0` + contenido) y calcula además SHA-256 directamente con `node:crypto`. Esta referencia binaria sustituye a los hashes preliminares.

El borrador sigue separado en `packages/{code}/drafts/`; los manifiestos siguen en `0.0.3`, con 48 filas léxicas activas por idioma. No activar hasta resolver el contrato 48/2 de Área 2 y obtener revisión humana.
