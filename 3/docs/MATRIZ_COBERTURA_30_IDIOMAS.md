## Evaluación gold disponible — 2026-11-30

Nuevo evaluador `src/multilingual-interpretation-evaluation.ts`: calcula métricas por idioma/fenómeno en partición test, con spans UTF-16 exactos y gold doblemente revisado/adjudicado. Los tests sintéticos validan el cálculo, no el rendimiento lingüístico. No hay métricas reales ni corpus acreditados (0/30). Ver `docs/EVALUACION_INTERPRETACION_MULTILINGUE_GOLD.md`.

## Nueva puerta estructural de evidencia — 2026-11-30

El evaluador `src/multilingual-corpus-readiness.ts` emite estado por cada uno de los 30 idiomas y no permite que múltiples extractos de una misma obra inflen el umbral. Exige documentos originales independientes, fuentes distintas, géneros distintos, tres particiones, doble revisión gold, derechos/privacidad, hashes y extracción completa. Los fixtures de sus pruebas son sintéticos. Ningún idioma cambia de PENDIENTE a VALIDADO por esta implementación; 0/30 corpus reales recibidos/verificados. Contrato y gaps de productor: `docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md`.

Common Corpus es candidato potencial para 12 códigos objetivo según la lista visible, pero no se descargó y sus etiquetas automáticas no son gold. Detalle: `docs/COMMON_CORPUS_EVALUACION_CANDIDATA.md`.

## Evidencia de implementación superficial — 2026-11-30

Se añadieron perfiles y auditoría superficial de escrituras para los 30 códigos en `src/multilingual-surface-analysis.ts`, con pruebas sintéticas de humo en `tests/multilingual-surface-analysis.test.mjs`. Esta cobertura solo acredita rutas de código para observar scripts/estructura; no acredita corpus, detección de lengua, tokenización lingüística, morfología, sintaxis ni semántica. Los candidatos de corpus por idioma están en `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`; todos requieren validación de licencia y recepción de los originales. La adquisición real completa sigue 0/30.

## Estado de corpus real — auditoría de adquisición 2026-11-30

El protocolo de adquisición auténtica está en `docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md`. La auditoría de los directorios públicos consultados de Área 1 localizó el validador de manifiestos/evaluación de corpus y pruebas con texto sintético; no localizó un paquete de corpus auténtico por idioma. Por tanto, **ningún idioma se marca como adquirido/validado por esta revisión**. Estado de adquisición real acreditado aquí: 0/30 completos; 30/30 pendientes de recibir evidencia verificable. Esto no excluye corpus privados fuera del árbol consultado. Los estados de capacidades LANG-01..LANG-15 siguen independientes y no se cambian por la mera existencia del manifiesto.

# MATRIZ MAESTRA DE COBERTURA LINGÜÍSTICA — 30 IDIOMAS
**Responsables:** 1 adquisición/perfiles; 2 comprensión narrativa; 3 análisis/escritura/traducción.  
**Estado inicial de esta matriz:** PENDIENTE DE AUDITORÍA Y VALIDACIÓN. Ningún idioma o par se considera completo por figurar en la lista.

## 1. Catálogo
| Código | Idioma | Escritura/dirección a validar | Variantes que deben contemplarse |
| en | Inglés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| zh | Chino mandarín | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| es | Español | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| fr | Francés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| de | Alemán | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ru | Ruso | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ja | Japonés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| pt | Portugués | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| it | Italiano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ar | Árabe | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ko | Coreano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| nl | Neerlandés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| hi | Hindi | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| bn | Bengalí | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ur | Urdu | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| tr | Turco | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| pl | Polaco | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| sv | Sueco | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| fa | Persa/farsi | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| id | Indonesio | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| vi | Vietnamita | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| el | Griego | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| he | Hebreo | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| uk | Ucraniano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ro | Rumano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| cs | Checo | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| th | Tailandés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| da | Danés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| no | Noruego | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ta | Tamil | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |

## 2. Capacidades por idioma (30 × matriz de operaciones)
Para **cada uno de los 30 idiomas**, crear ficha independiente y registrar: locale BCP 47, script ISO 15924, dirección, variante, detector, confianza, segmentador, normalización reversible, tipografía, puntuación, recursos léxicos/morfológicos/sintácticos, transliteración, corpus, licencia, versión, pruebas y limitaciones.

| ID | Operación a validar para cada idioma | Área principal | Estado inicial |
|---|---|---|---|
| LANG-01 | Decodificación, Unicode, grafemas, combinantes, normalización reversible y offsets UTF-16 | 1 | PENDIENTE |
| LANG-02 | Detección idioma/variante/script/mezcla y abstención | 1 | PENDIENTE |
| LANG-03 | Segmentación editorial, párrafo, oración, cláusula y diálogo | 1 | PENDIENTE |
| LANG-04 | OCR y reconstrucción de formato cuando corresponda | 1 | PENDIENTE |
| LANG-05 | Morfología, flexión, lematización y rasgos gramaticales | 2/3 | PENDIENTE |
| LANG-06 | Sintaxis, dependencias, orden, elipsis y construcciones | 2/3 | PENDIENTE |
| LANG-07 | Menciones, entidades, alias, nombres, transliteración y coreferencia | 2 | PENDIENTE |
| LANG-08 | Diálogo, hablantes, eventos, relaciones, tiempo y conocimiento | 2 | PENDIENTE |
| LANG-09 | Ortografía, puntuación, gramática y redacción | 3 | PENDIENTE |
| LANG-10 | Estilo, registro, pragmática, idiomatismos, humor y metáfora | 3 | PENDIENTE |
| LANG-11 | Análisis de estructura, continuidad y trama | 3 (consume 2) | PENDIENTE |
| LANG-12 | Asistencia de escritura con voz autoral y variante | 3 | PENDIENTE |
| LANG-13 | Traducción como idioma origen | 3 | PENDIENTE |
| LANG-14 | Traducción como idioma destino | 3 | PENDIENTE |
| LANG-15 | Evaluación humana, regresión, cobertura y calibración | 1/2/3 | PENDIENTE |

No extrapolar una operación desde otro idioma. Las reglas compartidas requieren evidencia de compatibilidad. CJK, tailandés, RTL, diacríticos, vocalización, caracteres combinantes y texto mixto necesitan fixtures específicos.

## 3. Matriz de 870 pares direccionales
Cada idioma de origen se combina con cada uno de los otros 29 como destino: 30 × 29 = **870 pares**. Se deben generar registros con ID `PAIR-{origen}-{destino}` para todos los pares ordenados distintos. La tabla compacta siguiente define el conjunto por origen; el registro de ejecución debe materializar cada destino por separado.

- [ ] **Origen en (Inglés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-en-XX, sin incluir en→en.
- [ ] **Origen zh (Chino mandarín):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-zh-XX, sin incluir zh→zh.
- [ ] **Origen es (Español):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-es-XX, sin incluir es→es.
- [ ] **Origen fr (Francés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-fr-XX, sin incluir fr→fr.
- [ ] **Origen de (Alemán):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-de-XX, sin incluir de→de.
- [ ] **Origen ru (Ruso):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ru-XX, sin incluir ru→ru.
- [ ] **Origen ja (Japonés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ja-XX, sin incluir ja→ja.
- [ ] **Origen pt (Portugués):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-pt-XX, sin incluir pt→pt.
- [ ] **Origen it (Italiano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-it-XX, sin incluir it→it.
- [ ] **Origen ar (Árabe):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ar-XX, sin incluir ar→ar.
- [ ] **Origen ko (Coreano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ko-XX, sin incluir ko→ko.
- [ ] **Origen nl (Neerlandés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-nl-XX, sin incluir nl→nl.
- [ ] **Origen hi (Hindi):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-hi-XX, sin incluir hi→hi.
- [ ] **Origen bn (Bengalí):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-bn-XX, sin incluir bn→bn.
- [ ] **Origen ur (Urdu):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ur-XX, sin incluir ur→ur.
- [ ] **Origen tr (Turco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-tr-XX, sin incluir tr→tr.
- [ ] **Origen pl (Polaco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-pl-XX, sin incluir pl→pl.
- [ ] **Origen sv (Sueco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-sv-XX, sin incluir sv→sv.
- [ ] **Origen fa (Persa/farsi):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-fa-XX, sin incluir fa→fa.
- [ ] **Origen id (Indonesio):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-id-XX, sin incluir id→id.
- [ ] **Origen vi (Vietnamita):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-vi-XX, sin incluir vi→vi.
- [ ] **Origen el (Griego):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-el-XX, sin incluir el→el.
- [ ] **Origen he (Hebreo):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-he-XX, sin incluir he→he.
- [ ] **Origen uk (Ucraniano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-uk-XX, sin incluir uk→uk.
- [ ] **Origen ro (Rumano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ro-XX, sin incluir ro→ro.
- [ ] **Origen cs (Checo):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-cs-XX, sin incluir cs→cs.
- [ ] **Origen th (Tailandés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-th-XX, sin incluir th→th.
- [ ] **Origen da (Danés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-da-XX, sin incluir da→da.
- [ ] **Origen no (Noruego):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-no-XX, sin incluir no→no.
- [ ] **Origen ta (Tamil):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ta-XX, sin incluir ta→ta.

Cada registro de par debe incluir:
- idioma/variante fuente y destino, escritura, dirección y corpus;
- modelo/motor, versión, cuantización/configuración, prompt/política, recursos y licencias;
- cobertura del libro, segmentos alineados y porcentaje sin traducir;
- evaluación semántica, omisiones/adiciones, nombres, glosario, voz, tono, ritmo, naturalidad, formato;
- evaluación automática y revisión humana bilingüe, desacuerdos, errores críticos y ejemplos;
- resultados de regresión, limitaciones, umbral de aceptación y decisión final.

**No declarar un par validado** por probar solo frases cortas, por traducción indirecta o por compartir familia lingüística. Probar dirección real, libros extensos, diálogos, poesía, humor, metáforas, nombres propios, dialectos, ambigüedades y texto mixto.

## 4. Requisitos transversales de traducción
- solicitud expresa; origen detectado y confirmado o seleccionado; destino/variante y preferencias.
- procesar el libro completo y verificar capítulos, párrafos, notas, tablas y demás bloques traducibles.
- utilizar contexto de 2 y estructura de 1; mantener glosario/memoria terminológica.
- conservar sentido, intención, voz, tono, ritmo, humor, metáforas, referencias y hechos.
- preservar estructura editorial y alineación fuente/destino.
- detectar omisiones, adiciones, alucinaciones, segmentos sin traducir, inconsistencias, alteraciones semánticas y pérdida de formato.
- entregar artefacto separado, informe y revisión humana; nunca sobrescribir original.
- motor generativo real con evaluación de hardware, licencia, seguridad, ejecución local/instalable y límites; reglas deterministas no son traductor literario.

## 5. Criterios de soporte
Niveles independientes por idioma y operación: **no evaluado**, **investigación**, **prototipo**, **parcial**, **validado**, **bloqueado**. «Validado» exige corpus legal, pruebas positivas/negativas/ambiguas, evaluación humana competente, regresión y documentación de límites. El soporte general de un idioma se deriva del conjunto de operaciones validadas, nunca del máximo nivel de una sola operación.

## 6. Ficha obligatoria por idioma
Para cada código base y cada variante implementada, crear `docs/languages/{code}.md` dentro del área propietaria con: perfil, scripts/dirección, segmentación, gramática/morfología, recursos/licencias, dialectos, casos difíciles, pruebas, métricas, falsos positivos/negativos, calibración, compatibilidad de módulos y limitaciones. No inventar recursos o cobertura.

## 7. Gobierno de la matriz
Mantener copias idénticas en las tres áreas. La actualización de estado exige enlace a commit, prueba y corpus/versiones. Los 870 pares son registros direccionales independientes; no se permite extrapolar. La lista de 30 idiomas es alcance aprobado; el diseño debe admitir ampliaciones futuras.


## 5. Puertas de prioridad: obtención primero, interpretación después

La secuencia obligatoria se define en `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md`.

- **Fase A — obtención/preservación:** para cada idioma, validar decodificación, Unicode/grafemas, detección y variante, escritura/dirección, segmentación, offsets UTF-16 reversibles, estructura editorial, cobertura, pérdidas/omisiones y fixtures/CI.
- **Puerta A:** exige evidencia específica aprobada para los 30 idiomas. Si un idioma está parcial, bloqueado, no compatible o sin pruebas ejecutadas, la puerta permanece abierta. No iniciar la Fase B como prioridad ni declarar completitud global.
- **Fase B — interpretación:** solo tras Puerta A, validar independientemente morfología, sintaxis, semántica, referencias/coreferencia, entidades, diálogo, eventos, relaciones, tiempo, causalidad, conocimiento, pragmática y fenómenos literarios.
- **Puerta B:** exige pruebas y evaluación 30/30 por fenómeno, variante y corpus. No extrapolar cobertura ni calidad entre idiomas.

**Estado actual de las puertas:** A = ABIERTA / NO ACREDITADA; B = BLOQUEADA HASTA A. La presente anotación no cambia el estado de ninguna fila de idioma u operación.


## 6. Evidencia incremental de adquisición — TXT UTF-8 (Área 1 → consumidor Área 3)

Se añadió la E2E `tests/integration/areas-1-3.multilingual-text-ingestion.integration.test.mjs` con un fixture por cada idioma base. Estado por idioma del alcance específico **TXT UTF-8, idioma suministrado explícitamente**:

| Código | Idioma | Fixture TXT UTF-8 | Detección automática | Segmentación lingüística |
|---|---|---|---|---|
| en | Inglés | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| zh | Chino mandarín | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| es | Español | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| fr | Francés | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| de | Alemán | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| ru | Ruso | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| ja | Japonés | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| pt | Portugués | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| it | Italiano | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| ar | Árabe | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| ko | Coreano | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| nl | Neerlandés | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| hi | Hindi | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| bn | Bengalí | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| ur | Urdu | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| tr | Turco | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| pl | Polaco | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| sv | Sueco | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| fa | Persa/farsi | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| id | Indonesio | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| vi | Vietnamita | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| el | Griego | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| he | Hebreo | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| uk | Ucraniano | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| ro | Rumano | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| cs | Checo | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| th | Tailandés | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| da | Danés | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| no | Noruego | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |
| ta | Tamil | Fixture de consumidor; no prueba lector real | Pendiente | Pendiente |

La prueba verifica bytes UTF-8 → texto leído → estructura canónica → snapshot consumidor, con reconstrucción exacta y offsets byte↔UTF-16. **No marca LANG-01 como validado globalmente**: falta ejecutar E2E y probar codificaciones/formatos adicionales. Tampoco marca LANG-02 ni LANG-03: no hay detección automática y el segmentador estructural no demuestra segmentación lingüística específica.

La CI de Área 3 #46544740772 validó su suite local (1082/1082), pero no incluye el subdirectorio `tests/integration/`. La E2E añadida permanece pendiente porque la compilación global se bloquea actualmente en Área 2 (`narrative-graph-envelope.ts:717`).

### Bloqueo de codificación identificado: UTF-32

Área 1 declara lector y mapa byte↔UTF-16 con UTF-32LE/BE, pero el modelo canónico de Área 1 excluye UTF-32 en sus validadores de encoding/BOM y calcula BOM solo para 0/2/3 bytes. El adaptador canónico de Área 2 también limita encoding/BOM y no representa UTF-32. La lectura binaria no equivale a disponibilidad del snapshot canónico. Detalle, rutas, cambio sugerido y pruebas: `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md`. Debe resolverse coordinadamente por Áreas 1/2; Área 3 no modifica esos archivos.


## Rectificación de evidencia — 2026-12-01

La etiqueta de la tabla indica únicamente fixture de contrato en el consumidor Área 3. La prueba E2E que importaba directamente el build de Área 1 se eliminó por incumplir la independencia entre paquetes. No hay evidencia de ejecución del lector real para ninguno de los 30 idiomas; LANG-01 sigue PENDIENTE en los 30. La prueba JSON añadida verifica preservación de DTOs de fixture, no decodificación ni segmentación.

## Revisión de evidencia CI y bloqueo UTF-32 — HEAD `d09c6aed1c96df74f191738153a357adc5adebc0`

- CI Área 2→3 #46546265798: SUCCESS.
- CI global 1→2→3 #46546265787: SUCCESS.
- Estos resultados no cambian por sí solos las filas LANG-01…LANG-04: no se ha acreditado en esta revisión que los workflows ejecuten fixtures de adquisición UTF-32 ni corpus originales para cada idioma.
- La reauditoría del código confirma que UTF-32LE/BE sigue disponible en el lector de Área 1, pero no en los validadores del modelo canónico de Área 1 ni en el adaptador canónico de Área 2. La incidencia permanece abierta en `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md`.
- **No modificar** el estado de LANG-01 para ninguno de los 30 idiomas. Los fixtures de DTO del consumidor y los smoke tests de códigos lingüísticos no sustituyen evidencia del lector, del modelo canónico ni de segmentación por idioma.
- Puerta A: ABIERTA / NO ACREDITADA. Puerta B: BLOQUEADA.


## Auditoría de admisión de evidencia — readiness 0.2.0 (2026-11-30)

El consumidor de Área 3 excluye registros sintéticos, mixtos/desconocidos, discordancia entre `language` y `goldBaseLanguages`, incoherencia de derechos/clasificación/PII, tags BCP 47 malformados y códigos ISO 15924 no canónicos. Esto valida metadatos de contrato, no la adquisición real ni la cobertura de extracción.

**Sin cambio de estado por idioma:** los 30 idiomas siguen sin corpus real completo acreditado. No se marca LANG-01, LANG-02 ni LANG-03 como validado por estas pruebas. Puerta A ABIERTA / NO ACREDITADA; Fase B BLOQUEADA. Ver `docs/VALIDACION_ESTRICTA_EVIDENCIA_CORPUS.md`.


## Puerta A — alcance de variantes obligatorio (readiness 0.5.0)

La cobertura por código base no es suficiente. Para cada una de las 30 filas de idioma, el productor debe declarar el inventario de variantes objetivo en el manifiesto de Área 1 y exportarlo a `targetVariantTagsByLanguage`. Área 3 compara ese alcance con documentos independientes aceptados y lista faltantes. Sin inventario para un idioma, registrar `target-variant-scope-not-declared`; no marcarlo candidate-ready. No inferir alcance a partir de las variantes presentes en los datos.


## Nuevas rutas de fuente para los ocho idiomas sin presencia en Common Corpus/MOT — 2026-11-30

La búsqueda dirigida está detallada en `docs/NUEVAS_FUENTES_PRIMARIAS_CANDIDATAS_8_IDIOMAS.md`. Se identificaron candidatos institucionales para sv (Språkbanken), he (htext/Knesset), cs y da (ParlaMint/ParlSpeech/ParlLawSpeech), no (ParlaMint/Norwegian Parliamentary Debates Dataset), y bibliotecas de obras que requieren evaluación por registro para hi, ro y ta (Wikisource). JRC-Acquis se clasifica como paralelo/traducido, no como original monolingüe sin evidencia del documento fuente.

**No cambia ninguna fila de adquisición:** las rutas son candidatas, no datos recibidos. No hay documentos originales autorizados, snapshots ni digests de Área 1 en esta tanda. LANG-01 sigue pendiente en los 30 idiomas; Puerta A ABIERTA / NO ACREDITADA; Fase B BLOQUEADA.

## Corrección de inventario UD y disponibilidad de texto — 2026-11-30

La auditoría por repositorio se corrigió: 30/30 README (incluido README.txt de Dutch-Alpino), 30/30 LICENSE.txt y 30/30 metadatos `Includes text: yes`. El indicador no acredita derechos de textos originales. No hay textos fuente aprobados ni descargas (0/30).

Riesgos de variante/procedencia: Chinese-GSD es Traditional Chinese; Chinese-GSDSimp es conversión desde tradicional, no fuente simplificada original; Portuguese-Bosque combina portugués europeo y brasileño; English-EWT contiene materiales LDC con derechos de terceros. Italian-ISDT/Turkish-IMST mantienen conflictos de licencia; Bengali-BRU/Greek-GUD son ejemplos gramaticales. Informe: `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`.

## Auditoría de procedencia y particiones — 2026-11-30

Ver `docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md`. La presencia de texto en 30/30 treebanks no basta: English-EWT tiene derechos mixtos; AnCora necesita aclaración de licencia fuente; French-GSD/Thai-TUD tienen frases barajadas; Ukrainian-IU/Romanian-RRT/Dutch-Alpino requieren comprobar separación por documento; Bosque mezcla variantes; GSDSimp deriva de tradicional; PDB mezcla fuentes/traducciones. Ningún treebank se admite y ningún paquete propio se acredita (0/30).

## Fuente de voz Common Voice 27.0 — cobertura catalográfica 30/30

Ver `docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md`. El catálogo oficial lista Scripted Speech 27.0 para los 30 idiomas objetivo con CC0-1.0, en MP3 y transcripciones TSV. Se trata de frases grabadas para ASR, no corpus literarios ni documentos largos. Locales zh-CN/zh-TW/zh-HK y nb-NO/nn-NO permanecen separados. Presencia 30/30; descarga/inspección/hash/admisión 0; no cambia la cobertura de paquetes propios 0/30.

## Matriz de adquisición propia por encargo

La matriz operativa detallada para seguimiento por idioma se encuentra en `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md`. Los 30 idiomas parten en `NOT_REQUESTED`; lote mínimo inicial 3 documentos independientes, 2 creadores/fuentes, 2 géneros, particiones por documento y derechos revisados. No se ha recibido nueva evidencia, por lo que la cobertura propia permanece 0/30.


## Control técnico transversal de preservación Unicode — 2026-12-01

La implementación `src/multilingual-text-integrity.ts` está disponible para revisar cadenas de cualquier idioma del catálogo, con offsets UTF-16 del texto original. Las pruebas son sintéticas. Este control no modifica estados de adquisición ni valida una fila de idioma: corpus real acreditado continúa 0/30; las variantes empíricas permanecen pendientes.


## Smoke test positivo de formas verbales por idioma — 2026-12-02

`tests/multilingual-verbal-form-candidates.test.mjs` incluye ahora al menos un texto sintético positivo para cada uno de los 30 códigos, verifica una forma del inventario y valida el span UTF-16. CI Área 3 #46852345379: 2.211 pruebas PASS, 0 FAIL. Esto demuestra que cada ruta de inventario devuelve al menos una forma superficial en un ejemplo; **no** valida morfología productiva, sintaxis, predicación ni comprensión semántica. Los 30 idiomas siguen sin corpus real/gold acreditado (0/30).
