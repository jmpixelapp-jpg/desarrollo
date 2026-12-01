# Formato y puerta de aceptación — paquetes de datos lingüísticos propios

**ID:** LNG-011B-OWN-PACKAGE-01  
**Área productora:** 1 — Ingesta  
**Política obligatoria:** PROPIO-01  
**Estado de implementación:** validador TypeScript implementado; plantillas 30/30 creadas; recursos reales incorporados: **0/30 paquetes completos**.

## 1. Separación de datos

Este manifiesto define exclusivamente los recursos que el producto puede usar como datos propios. Cada recurso debe ser redactado/curado por el equipo del proyecto o encargado con cesión explícita de derechos al proyecto.

No admite recursos licenciados por terceros como dependencias funcionales del paquete. Los corpus externos autorizados para pruebas se registran mediante el manifiesto evaluation-only existente, fuera del runtime. El snapshot CLDR también es solo referencia externa y no pertenece a este paquete.

El software que lee, normaliza, segmenta, valida, indexa y verifica estos archivos se implementa dentro del proyecto, sin programas, bibliotecas, SDK, modelos o servicios de terceros. Node/TypeScript/Git/CI son solo infraestructura de desarrollo según PROPIO-01.

## 2. Manifiesto

Cada paquete se guarda en data/own-language-packs/packages/{code}/manifest.json. La versión actual es 1.0.0.

Campos de nivel superior: schemaVersion, packageId, packageVersion; baseLanguage, displayName, targetVariantTags; createdAt, ownerReference = project; resources[].

Cada recurso declara: resourceId, family, relativePath, format; byteLength, sha256; languageTag, variantTags, observedScripts, direction; origin (project-authored o project-commissioned); rightsHolderReference = project, rightsGrantReference; creatorReference, sourceReference, createdAt; privacyStatus (non-personal o deidentified); review (estado, dos revisores, evidencia y fecha); corpusStats en corpus literario, diálogo y gold.

El texto fuente no se copia al manifiesto. Se conserva como archivo bajo la ruta del paquete y se verifica por flujo.

## 3. Familias obligatorias por variante

| Familia | Evidencia mínima que debe reunir el paquete |
|---|---|
| orthography-unicode | muestras originales de ortografía y secuencias Unicode válidas |
| grapheme-segmentation | límites gold de grafemas y casos combinantes |
| word-segmentation | límites de palabra; incluir escritura sin espacios cuando corresponda |
| sentence-segmentation | límites de oración y puntuación propia |
| lexicon | lemas, formas flexionadas y expresiones multipalabra con procedencia |
| morphology | rasgos, paradigmas, flexión y derivación revisados |
| syntax | ejemplos/oraciones con anotación revisada y guía de etiquetas |
| punctuation-typography | signos, espacios, números y convención editorial por variante |
| names-transliteration | nombres propios, alias y reglas/transliteraciones documentadas |
| regional-variation | diferencias regionales/sociales registradas sin mezclarlas |
| literary-corpus | prosa auténtica, narrativa y registros/géneros trazables |
| dialogue-corpus | diálogo auténtico, oralidad escrita y turnos |
| gold-evaluation | segmentos de referencia con dos revisores y adjudicación |
| ocr-reference | imagen/página autorizada y transcripción de referencia si se exige OCR |

Cada familia debe cubrir cada targetVariantTag; una familia presente solo en el idioma base no cubre automáticamente sus variantes.

## 4. Umbral de corpus y revisión

Se aplican los criterios ya fijados por el plan de adquisición de Área 3: mínimo 3 documentos auténticos e independientes; mínimo 2 fuentes/propietarios independientes salvo excepción documentada por disponibilidad; mínimo 2 géneros/registros; al menos 1 documento completo reservado para test, sin dividir la misma obra entre train/dev/test; idioma, variante, escritura y dirección revisados por dos personas competentes; desacuerdos adjudicados y trazables.

El validador exige estos contadores en corpus y gold y exige adjudicación explícita para gold. Los valores del manifiesto son declaraciones auditables: el auditor debe comprobar que los archivos y documentos realmente existen y corresponden a esos contadores; no se acepta un número inventado.

## 5. Derechos y privacidad

No incluir archivos privados de usuarios/manuscritos personales sin autorización expresa, específica y revocable. No añadir material de terceros al paquete funcional como si fuera propio. Si una obra es encargada, guardar referencia a contrato/cesión que conceda los derechos necesarios para el uso comercial, adaptación, almacenamiento y distribución dentro del producto. El permiso del autor del texto no necesariamente cubre material citado o de terceros que aparece dentro de la obra.

Cualquier dato personal debe excluirse o desidentificarse antes de la incorporación y de la revisión gold. El hash no sustituye los derechos ni la revisión de privacidad.

## 6. Estados calculados

- **PENDING:** plantilla sin recursos.
- **PARTIAL:** recursos reales presentes, pero faltan familias/variantes o revisiones.
- **READY-FOR-INTEGRITY-CHECK:** cobertura estructural/revisión completa; falta verificar bytes.
- **READY-OFFLINE:** todos los recursos están en la custodia autorizada y cada SHA-256/longitud ha sido comprobado por streaming.
- **BLOCKED:** manifiesto inválido, derechos incompletos, privacidad no aprobada o archivos ausentes/adulterados.

Solo READY-OFFLINE cuenta para G-DATA-30. El validador estructural aislado no declara adquisición completa. El auditor local verifica archivos y hashes; la auditoría lingüística humana sigue siendo necesaria.

## 7. Herramientas propias y comandos

- src/language-data-package.ts: validador estricto y puerta de integridad por streaming.
- scripts/audit-own-language-packages.mjs: auditor local de los 30 paquetes.
- tests/language-data-package.test.mjs: pruebas de derechos, rutas, variantes, cobertura, gold y digests.
- data/own-language-packs/registry.json: catálogo de manifiestos por idioma.

Comando: npm --prefix 1 run audit:own-data. No descarga textos ni inventa datos; examina únicamente los recursos locales.

## 8. Siguiente tarea

Consolidar fuentes y encargos de textos originales por idioma/variante; recopilar corpus auténticos bajo derechos del proyecto; anotarlos por dos revisores y adjudicar; empaquetar originales y gold; ejecutar el auditor. Comenzar por un piloto técnico de escrituras distintas (es, zh y ar) sin declarar esos idiomas completos hasta alcanzar los mismos mínimos y expandir después al resto.


## 9. Entrada local de recursos — LNG-011B.2

El formato del manifiesto se alimenta mediante `scripts/stage-own-language-resource.mjs`. El CLI copia un único archivo local al paquete del idioma, conserva los bytes originales y calcula SHA-256. No descarga corpus, no normaliza ni convierte datos externos en datos propios.

El recurso debe declarar `project-authored` o `project-commissioned`, `rightsHolderReference: "project"`, una referencia real a la cesión, creador y origen, idioma/variantes, script, dirección y privacidad. La revisión se mantiene `pending` por defecto. Los recursos `gold-evaluation` requieren aprobación doble y adjudicación. Los recursos de corpus usan JSONL por documento; el importador calcula los contadores desde los registros y exige mínimos por cada variante incluida en el lote.

La incorporación no significa que el paquete esté completo. Ejecutar `npm --prefix 1 run audit:own-data` y revisar el informe; únicamente `READY_OFFLINE` cuenta para G-DATA-30. El proceso íntegro y ejemplos CLI están en `docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`.


## 10. Evidencia granular por documento — JSONL 1.0.0

Para corpus literario, diálogo y gold, una fila corresponde a un documento fuente y debe cumplir `docs/LANGUAGE_CORPUS_JSONL.md`. No usar contadores manuales, ni fusionar varios documentos sin identificadores/particiones por documento. Se exige fuente y titular separados cuando no sean la misma entidad; autoría original, monolingüismo y derechos directos al proyecto; privacidad aprobada; variante y script comprobables contra el texto.

Las particiones son `development`, `validation` y `test`, con fuentes disjuntas. Por cada variante se exige un mínimo estructural de tres documentos/fuentes, dos titulares y dos géneros. El test queda separado por fuente, incluso entre variantes.

`validateLanguageCorpusJsonl` calcula contadores, hashes de texto, byteLength y evidencia por documento. Los hashes devueltos sobre `text` no acreditan un archivo fuente PDF/DOCX diferente; cuando el original esté en otro formato, su hash, bytes, snapshot y estado de extracción deben acompañarse mediante la ruta documental específica. Gold requiere anotación, dos revisores y adjudicación por documento y del recurso completo.


## 11. Lotes de adquisición parciales sin reducir el objetivo

Un recurso puede declarar en `variantTags` un subconjunto de `targetVariantTags`. Esto permite incorporar progresivamente la misma familia para cada variante. El auditor de paquete calcula `missingFamilyVariantPairs` sobre el manifiesto completo; las variantes y familias que aún no se entregaron permanecen bloqueadas. El objetivo de G-DATA-30 sigue siendo la cobertura completa de todos los pares familia × variante.
