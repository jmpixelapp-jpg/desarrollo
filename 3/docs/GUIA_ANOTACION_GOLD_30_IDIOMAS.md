# Guía operativa de anotación gold — 30 idiomas y 97 variantes

**Versión:** 0.1.0 · **Fecha:** 2026-12-01  
**Estado:** marco propio de trabajo; requiere revisión lingüística humana antes de producir gold de referencia.  
**Implementación:** `src/multilingual-gold-annotation.ts`.

## 1. Alcance

Esta guía define cómo anotar interpretación en documentos originales creados para el proyecto. No incorpora textos ni etiquetas de terceros. No certifica competencia lingüística, corrección de etiquetas ni representatividad.

La guía común no es una gramática universal. Cada combinación idioma/variante/tarea requiere un anexo revisado por dos especialistas competentes. Las convenciones no justificadas por el contexto se marcan ambiguas o pendientes, nunca se completan por intuición.

La unidad de cobertura es cada variante BCP 47 del catálogo de 97 etiquetas. No extrapolar juicios entre variantes ni inferir normas locales por el código regional.

## 2. Registro y spans

Cada juicio individual contiene `annotationId`, `recordId`, `language`, `variantTag`, `task`, `spanStartUtf16`, `spanEndUtf16`, `label`, `rationale`, `annotatorReference` seudónimo y `guidelineVersion`.

Los offsets son unidades UTF-16 sobre el snapshot canónico inmutable; inicio inclusivo y final exclusivo. El span debe cubrir unidades lingüísticas completas y no cortar pares sustitutos, grafemas, secuencias combinantes ni secuencias unidas de escritura. El validador comprueba rango UTF-16 y pares sustitutos; no certifica límites de grafema.

No duplicar el texto del span en la anotación. Si cambia el snapshot, invalidar las anotaciones afectadas y volver a revisarlas.

## 3. Revisión independiente

1. Congelar snapshot y digest.
2. Aprobar directriz y taxonomía versionadas para idioma, variante y tarea.
3. Dos revisores trabajan independientemente sobre el mismo alcance sin compartir etiquetas ni ver salidas del motor antes de cerrar sus juicios.
4. Cada juicio debe declarar que revisó todo el fragmento de entrada, justificar la etiqueta y localizar los spans UTF-16 exactos que la respaldan. Para una etiqueta negativa, dejar explícitamente vacía la lista de spans positivos y justificar la ausencia tras revisar el fragmento completo.
5. Registrar positivos y cobertura explícita de unidades revisadas sin hallazgo. La ausencia de una fila positiva no demuestra revisión.
5. Comparar desacuerdos de límites, etiquetas, omisiones y segmentación sin sobrescribir los juicios originales.
6. Adjudicar mediante procedimiento aprobado y conservar decisión, motivo y referencias a ambos juicios.
7. Conservar juicios iniciales, desacuerdos y adjudicación como artefactos distintos.
8. Sellar el test; no usarlo para ajustar reglas o analizadores.

El evaluador neuronal exige declaraciones explícitas `blindToModel=true` y `blindToOtherAnnotator=true` en cada anotación; el adjudicador debe declarar `blindToModel=true`. Estas puertas detectan declaraciones ausentes o negativas, pero no demuestran por sí mismas el cumplimiento real.

Dos referencias distintas no autentican identidades ni demuestran independencia. La comprobación de conflicto por ID es una salvaguarda estructural, no verificación personal.

## 4. Tareas y límites

| Código | Alcance positivo | No inferir |
|---|---|---|
| `lexical-sense` | Sentido contextual de una unidad léxica; polisemia o uso figurado | El sentido solo por una definición aislada |
| `named-entity` | Mención, tipo y límites de entidad | Identidades, biografías o entidades implícitas |
| `morphology` | Forma y rasgos morfológicos expresados | Rasgos no recuperables ni análisis cierto de homógrafos |
| `syntax` | Funciones y relaciones respaldadas por la construcción | Un orden universal o teoría no acordada |
| `semantic-role` | Participantes y roles vinculados a un predicado | Confundir rol semántico, función sintáctica y rol narrativo |
| `discourse-function` | Relaciones discursivas locales y organización textual | Relaciones globales sin contexto suficiente |
| `pragmatic-intent` | Acto comunicativo/intención sustentada contextualmente | Ironía, cortesía o implicatura como certeza automática |
| `sentiment` | Polaridad y objetivo de expresión evaluativa | Confundir emoción, sentimiento, tono y opinión autoral |
| `register` | Registro y marcas observables de situación | Inferir identidad, origen o clase social |

Las taxonomías concretas, subtipos, negativos y casos mixtos deben residir en anexos versionados por idioma/variante/tarea. No imponer etiquetas supuestamente universales entre lenguas.

## 5. Ambigüedad, abstención y negativos

- **Evidencia suficiente:** span y etiqueta respaldados por contexto y directriz.
- **Ambiguo:** persisten dos o más análisis plausibles; conservar alternativas y motivo.
- **Insuficiente:** falta contexto, el texto está dañado o no permite el análisis.
- **No aplicable:** la tarea no corresponde; no equivale a negativo revisado.
- **Sin hallazgo tras revisión:** solo si la unidad fue examinada explícitamente bajo una directriz aprobada.

Nunca convertir abstención en positivo para aumentar cobertura. No inventar contexto ni resolver ambigüedad con fuentes externas no autorizadas.

## 6. Matriz de atención por idioma

La escritura indicada es orientación de revisión, no regla automática. Préstamos, nombres propios, citas y alternancia de escrituras pueden ser legítimos.

| Código | Idioma | Escritura(s) | Atención que debe cubrir el anexo |
|---|---|---|---|
| en | Inglés | Latina | Variación regional, contracciones, compuestos, homografía |
| zh | Chino mandarín | Han; simplificado/tradicional según variante | Segmentación sin espacios; no inferir Hans/Hant por un carácter |
| es | Español | Latina | Variación regional, clíticos, tildes, tratamientos |
| fr | Francés | Latina | Elisión, contracciones, género; liaison solo con evidencia oral |
| de | Alemán | Latina | Compuestos, flexión, mayúsculas nominales |
| ru | Ruso | Cirílica | Casos, aspecto, flexión, préstamos |
| ja | Japonés | Han, hiragana, katakana | Segmentación, okurigana, partículas y mezcla de escrituras |
| pt | Portugués | Latina | pt-BR/pt-PT, colocación pronominal, léxico regional |
| it | Italiano | Latina | Elisión, clíticos, flexión |
| ar | Árabe | Árabe, RTL | Diacríticos opcionales, clíticos, variantes y vocalización |
| ko | Coreano | Hangul; Hanja si aparece | Espaciado, partículas, terminaciones, niveles de habla |
| nl | Neerlandés | Latina | Compuestos, partículas verbales, variación regional |
| hi | Hindi | Devanagari | Marcas vocálicas, ligaduras, nukta, préstamos |
| bn | Bengalí | Bengalí | Marcas combinantes, ligaduras, formas regionales |
| ur | Urdu | Árabe, RTL | Formas ligadas, marcas opcionales, secuencias Nastaliq |
| tr | Turco | Latina | Armonía vocálica, aglutinación, letras específicas |
| pl | Polaco | Latina | Diacríticos, flexión, aspecto |
| sv | Sueco | Latina | å/ä/ö, compuestos, partículas |
| fa | Persa | Árabe, RTL | ZWNJ, ezafe cuando se marque, préstamos |
| id | Indonesio | Latina | Afijación, reduplicación, partículas |
| vi | Vietnamita | Latina | Diacríticos tonales, segmentación y secuencias de caracteres |
| el | Griego | Griega | Acentuación, signos, flexión |
| he | Hebreo | Hebrea, RTL | Niqqud, prefijos, formas finales, texto mixto |
| uk | Ucraniano | Cirílica | Letras propias, flexión, aspecto |
| ro | Rumano | Latina | Diacríticos, flexión, variantes declaradas |
| cs | Checo | Latina | Diacríticos, flexión, clíticos |
| th | Tailandés | Tailandesa | Segmentación sin espacios, marcas combinantes |
| da | Danés | Latina | æ/ø/å, compuestos |
| no | Noruego | Latina | Distinguir nb/nn según declaración; no inferir variante por una palabra |
| ta | Tamil | Tamil | Marcas vocálicas, ligaduras, signos combinantes, préstamos |

Para cada una de las 97 variantes, el anexo debe registrar variante declarada, escritura y mezcla observada, política de nombres/préstamos, segmentación, casos no resueltos y aprobación humana. Chino, japonés, árabe, persa, urdu, hebreo y tailandés requieren revisión explícita de segmentación y dirección/escritura; no aplicar heurísticas de espacios latinos.

## 7. Riesgos transversales

- **Unicode:** preservar original y snapshot; no eliminar ZWJ/ZWNJ, marcas combinantes, selectores de variación ni controles bidi sin decisión contextual.
- **RTL:** anotar sobre el orden lógico almacenado; no reordenar cadenas.
- **Nombres y préstamos:** no usar la escritura de un nombre como prueba del idioma.
- **Código mixto:** anotar por segmento solo si el protocolo lo permite; de otro modo abstenerse.
- **Dialectos:** describir rasgos textuales observables, nunca inferir atributos personales.
- **Contexto:** declarar el alcance permitido; no consultar fuentes externas durante adjudicación.

## 8. Aprobación de anexos

Cada anexo requiere código/variante, escrituras, taxonomía y definiciones, política de spans, ambigüedad/abstención, casos adversariales originales sintéticos, dos revisiones independientes, versión, fecha y cambios. No declararlo aprobado si falta una revisión. Ejemplos sintéticos prueban herramientas, no competencia lingüística ni corpus.

## 9. Estado de partida

- Marco común: especificado en v0.1.0.
- Matriz de atención de 30 idiomas: orientación para revisión, no validación lingüística.
- Anexos aprobados: 0/30 idiomas y 0/97 variantes.
- Taxonomías aprobadas por tarea: 0/9.
- Revisiones humanas acreditadas: 0.
- Corpus humano original acreditado/admitido: 0.

Orden: recibir originales propios autorizados y completar la puerta de adquisición; preparar anexos con especialistas; probar protocolo con fixtures sintéticos; después anotar, medir desacuerdo, adjudicar y sellar test. La documentación no modifica los contadores empíricos.


## 10. Adjudicación y puente al evaluador

Cada juicio individual incluye ahora `reviewUnitId`, que agrupa los juicios sobre la misma unidad documental/fenómeno. La adjudicación final se guarda separada en `schemas/multilingual-gold-adjudication.schema.json` y se valida con `validateMultilingualGoldAdjudication`. Debe referenciar al menos dos anotaciones existentes del mismo registro, idioma, variante, tarea y unidad; exige dos anotadores distintos y un adjudicador que no sea uno de ellos. La salida validada se transforma al contrato `InterpretationGoldAnnotation` del evaluador, conservando las referencias de los revisores.

Esta conversión solo acredita coherencia estructural entre registros declarados. No autentica a las personas, no prueba que los juicios sean correctos y no sustituye la evidencia de derechos, privacidad ni integridad exigida por el evaluador. La unidad de evaluación debe seguir declarando por separado el estado gold adjudicado y la cobertura revisada.


## 11. Anexos operativos por idioma y catálogo de variantes

Se publicaron 30 anexos iniciales en `docs/gold-guides/`, con un índice de las 97 etiquetas BCP 47 objetivo. Son borradores técnicos, no normas lingüísticas: cada etiqueta regional debe pasar aprobación humana por separado. Los anexos identifican focos de revisión y preguntas pendientes; no contienen ejemplos de corpus ni datos de terceros.

El catálogo ejecutable `src/multilingual-locale-review-catalog.ts` genera un perfil por tag exacto y expone `getMultilingualLocaleReviewProfile`, `listMultilingualLocaleReviewProfiles` y `assertMultilingualLocaleReviewCatalogIntegrity`. Distingue subtags de escritura y región cuando aparecen explícitos, y conserva nb/nn como subtags lingüísticos diferenciados dentro del grupo de corpus no. Los perfiles no deducen norma regional, y todos permanecen en `draft-unreviewed`.

La suite de pruebas nueva verifica cardinalidad, exactitud de consulta, inmutabilidad y que ninguna variante aparezca aprobada. La ejecución de CI debe confirmarse por separado. Estado humano sin cambios: 0 documentos originales acreditados, 0 admitidos, 0/97 variantes empíricas y 0/97 anexos gold aprobados.



## Puerta de aprobación de directriz por variante y tarea — 2026-12-01

El validador de anotaciones comprueba ahora que `variantTag` pertenezca exactamente al catálogo de 97 perfiles y que su grupo de corpus coincida con `language`. La adjudicación solo puede convertirse en `InterpretationGoldAnnotation` si recibe un registro de aprobación de directriz para la misma variante, idioma, tarea y versión (`schemas/multilingual-locale-guideline-approval.schema.json`). Ese registro exige dos referencias de revisores distintas y un aprobador diferente. La ausencia de aprobación, el tag fuera de catálogo, la discordancia de alcance o la autoaprobación bloquean la salida gold.

El nuevo control es una puerta estructural: las referencias no autentican identidades, no demuestran independencia efectiva ni certifican calidad lingüística. Los perfiles siguen todos en `draft-unreviewed`; no se ha aprobado ninguna directriz real y el test usa un registro sintético exclusivamente para probar la compuerta. La revisión de cada variante/tarea sigue pendiente.



## Cobertura de directrices por variante y tarea — 2026-12-01

Se implementó `src/multilingual-locale-guideline-coverage.ts`, exportado desde `src/index.ts`. Calcula los 873 alcances esperados (97 variantes × 9 tareas) y clasifica cada uno como `approved-structure`, `pending`, `invalid` o `duplicate-scope`. Una aprobación cubre únicamente su combinación exacta de idioma, tag BCP 47, tarea y versión; no se propaga a variantes hermanas ni a otras tareas. El informe detecta referencias de aprobación duplicadas y conflictos por múltiples aprobaciones para el mismo alcance.

Se añadieron seis pruebas para estado inicial 873/873 pendiente, aprobación de alcance único, discordancias, roles repetidos, duplicados y cobertura de 30 idiomas/9 tareas. La etiqueta `approved-structure` solo significa que los campos declarados superan controles estructurales: los identificadores de revisores no autentican personas ni demuestran independencia real. No existe aún ninguna aprobación humana cargada; el resultado real debe permanecer en 0 aprobaciones y 873 pendientes.

La suite debe verificarse en CI antes de marcar esta etapa como validada. No cambia la adquisición: 0 documentos humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.


## 12. Resumen de cobertura por idioma y tarea — 2026-12-01

El módulo multilingual-locale-guideline-coverage.ts expone ahora byLanguage (30 grupos) y byTask (9 grupos), derivados exclusivamente de las mismas 873 entradas canónicas. Cada resumen informa alcances esperados, aprobados estructuralmente, pendientes, inválidos y duplicados. Los totales de ambas dimensiones deben sumar 873; no se generan aprobaciones ni se propagan entre variantes o tareas.

El contador invalidScopes distingue conflictos detectados en una entrada objetivo (por ejemplo, reutilización de approvalId entre alcances) de invalidApprovals, que cuenta registros de aprobación que no superan la validación inicial. Una aprobación estructural sigue sin autenticar revisores ni certificar calidad lingüística. Pruebas añadidas para las 30 agrupaciones, las nueve tareas, la conservación de totales y la propagación de conflictos a ambos resúmenes. La CI de este cambio queda pendiente de confirmación.

Estado humano sin cambios: 0 aprobaciones humanas verificadas, 873 alcances pendientes en ausencia de entradas, 0 corpus humanos admitidos y 0/97 variantes empíricas validadas.
