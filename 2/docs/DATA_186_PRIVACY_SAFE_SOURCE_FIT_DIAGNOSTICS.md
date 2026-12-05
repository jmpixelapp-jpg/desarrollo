# DATA-186 — diagnóstico de escritura y dirección sin revelar texto fuente

**Área:** 2 — DATA-30  
**Estado:** implementado y probado en la rama de desarrollo; adquisición real repetida y validada.  
**Implementación:** `scripts/acquire-authorized-development-corpus.mjs`  
**Pruebas:** `tests/authorized-development-corpus.test.mjs`  
**Uso:** diagnóstico de materiales externos autorizados para desarrollo interno DATA-185.

## 1. Motivo

La primera adquisición DATA-185 detectó `languageFit=mixed` para Tomóchic (es) e I Canti (it), pero el resumen no distinguía si se debía a escrituras inesperadas o a dirección bidireccional. Tampoco contaba las unidades ortográficas que realmente contenían más de una escritura.

No es correcto eliminar esos caracteres automáticamente: pueden ser citas, epígrafes, nombres o residuos OCR. DATA-186 añade observabilidad sin copiar ni publicar fragmentos.

## 2. Campos nuevos del informe

- `scriptFit`: resultado del contraste de escrituras observadas con el perfil del idioma declarado.
- `directionFit`: resultado independiente del contraste de dirección fuerte.
- `unexpectedScriptChunkCounts`: número de chunks donde se observó cada escritura fuera del perfil declarado.
- `observedDirectionChunkCounts`: número de chunks que contienen cada dirección observada.
- `mixedScriptUnitCount`: unidades ortográficas con letras de más de una escritura.
- `mixedScriptPairUnitCounts`: conteo de firmas de escrituras por unidad, por ejemplo `latin+greek`.

Estos campos contienen únicamente estados, nombres de escritura/dirección y conteos. No conservan `surface`, `excerpt`, offset, línea, autor o contenido de la unidad. Los informes siguen omitiendo el texto fuente.

## 3. Resultado observado en la segunda adquisición

Run [#47477182958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477182958): **success**, con build, regresiones DATA-185, suite completa de Área 2, adquisición real de los cinco documentos, publicación agregada y limpieza del workspace privado.

| Fuente | scriptFit | directionFit | Escrituras inesperadas por chunks | Direcciones observadas | Unidades mixtas |
|---|---|---|---|---|---:|
| Tomóchic (es) | mixed | mixed | árabe: 2; hebreo: 2 | ltr: 2; rtl: 2 | 0 |
| Leaves of Grass (en) | consistent | consistent | ninguna | ltr: 1 | 0 |
| Candide (fr) | consistent | consistent | ninguna | ltr: 1 | 0 |
| Memorias Póstumas (pt) | consistent | consistent | ninguna | ltr: 2 | 0 |
| I Canti (it) | mixed | consistent | griego: 1; cirílico: 1 | ltr: 1 | 0 |

El informe de puntos de código confirma siete caracteres árabes y tres hebreos en Tomóchic; en I Canti, 71 griegos y dos cirílicos. La instrumentación no atribuye significado a esos caracteres ni decide si son legítimos.

## 4. Decisiones de calidad

- **Tomóchic:** mantener como `mixed` y en revisión. La fuente se basa en OCR de dos motores y el expediente ya declara desacuerdos de líneas. Los caracteres árabes/hebreos son candidatos a OCR residual, pero deben comprobarse contra las páginas escaneadas de la quinta edición de 1911 antes de corregirlos o excluirlos.
- **I Canti:** mantener como `mixed` y en revisión. Las secuencias griegas pueden corresponder a citas clásicas legítimas en una obra literaria; las dos letras cirílicas pueden ser ruido OCR. Ambas hipótesis requieren cotejo con la edición Hoepli de 1920, editada por Michele Scherillo.
- **No automatizar:** no transliterar, suprimir ni sustituir escrituras inesperadas para obtener `consistent`. Conservar forma original y registrar cada corrección como una decisión editorial sustentada.
- **Límite:** `consistent` es una señal superficial de escritura/dirección; no demuestra idioma nativo, exactitud OCR, naturalidad, calidad literaria o variante regional.

## 5. Validación técnica

Las pruebas de adquisición sintética comprueban que todas las cinco muestras ficticias devuelven `scriptFit=consistent`, `directionFit=consistent`, cero unidades mixtas y mapas vacíos de escrituras inesperadas; la suite completa de Área 2 pasó en la ejecución DATA-185. Los fixtures siguen siendo sintéticos y no se contabilizan como corpus humano.

## 6. Próximos pasos

1. Revisar Tomóchic contra los folios de la edición 1911 y registrar si cada glifo es OCR, aparato editorial o texto.
2. Revisar I Canti contra la edición de 1920 y separar citas griegas genuinas de cualquier carácter cirílico anómalo.
3. Si hay correcciones, mantener una tabla privada de decisiones con la evidencia bibliográfica/imagen, antes/después y hash del archivo resultante.
4. Ampliar el mismo informe a fuentes nuevas, sin elevar gates DATA-30 ni inferir tags regionales.

## 7. Cola estructurada de revisión

Se añadió `data/development-corpus/source-fit-review-queue.json` con dos entradas pendientes: Tomóchic (es) e I Canti (it). Incluye run/commit upstream, estados de escritura/dirección, conteos y líneas del Markdown bruto para localizar candidatos.

La cola no contiene texto, excerpts, superficies ni cambios. Declara explícitamente que no se permite borrar caracteres automáticamente ni promover gates. Las pruebas verifican esos límites.

Para Tomóchic se cotejarán los glifos árabes/hebreos contra la quinta edición de 1911. Para I Canti se verifican las citas griegas y los dos caracteres cirílicos contra la edición Hoepli de 1920. Una cita auténtica se conserva; un OCR erróneo solo se corrige con evidencia directa y un diff trazable.


## 8. Repetición de adquisición: candidato tailandés adicional (5 de diciembre de 2026)

El workflow de adquisición privada DATA-185 [#47477483147](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477483147) volvió a observar las cinco fuentes y confirmó la auditoría completa. En la muestra española Tomóchic, además de las señales ya registradas, apareció **un punto de código tailandés** dentro de un chunk inesperado:

- unexpectedScriptChunkCounts: árabe 2, hebreo 2 y tailandés 1.
- scriptCodePointCounts: latín 305.652, árabe 7, hebreo 3 y tailandés 1.
- scriptFit=mixed, directionFit=mixed, 54 advertencias y 0 omisiones; la observación del documento terminó completa y con SHA-256 verificado.

La cola data/development-corpus/source-fit-review-queue.json se actualizó con la observación del run más reciente. El candidato tailandés queda pendiente de localización y cotejo con la edición de 1911; no se atribuye automáticamente a OCR, texto citado o inserción editorial y no se cambia la transcripción.

Como contexto agregado del mismo run: 186 advertencias en las cinco fuentes, distribuidas en superficie (32), estructura (28), unidades (28), citas (28), secuencias numéricas (28), segmentación de grafemas (21) y puntuación (21). Los conteos son señales de observación, no 186 defectos confirmados.


## 9. DATA-189 — localización privada por línea de escritura inesperada (5 de diciembre de 2026)

La cola inicial DATA-186 identifica scripts y conteos, pero las líneas candidatas de Tomóchic proceden de una revisión anterior. Para facilitar el cotejo con el facsímil sin revelar el texto, DATA-189 añade una localización reproducible directamente al recorrido DATA-185.

**Comportamiento:**
- `findUnexpectedScriptLineCandidates()` inspecciona el Markdown bruto fijado, incluyendo frontmatter, antes de la preparación del texto.
- Compara letras Unicode con los scripts declarados para el idioma base; detecta escrituras conocidas fuera del perfil esperado.
- Guarda solo nombre de escritura, total de puntos de código y números de línea de base 1. No guarda carácter, superficie, excerpt, offset ni contenido de línea.
- Conserva hasta 256 líneas por script; cuando hay más, deja el total completo y marca explícitamente `lineNumbersTruncated=true`.
- Los diagnósticos se conservan en `resource.acquisitionTrace.sourceFitLineCandidates` dentro del manifiesto privado y pasan al índice/auditoría privada.
- El resumen público DATA-187 mantiene una lista cerrada de campos agregados y no incluye diagnósticos por línea o por fuente.

**Compatibilidad:** workspaces anteriores sin `sourceFitLineCandidates` siguen siendo auditables; el diagnóstico nuevo se registra en las adquisiciones nuevas.

**Regresiones añadidas:**
1. Un fixture con árabe, hebreo, griego, tailandés y cirílico verifica líneas exactas sin retener los glifos.
2. El límite de líneas prueba el conteo total y la marca de truncamiento.
3. Japonés con Han/Hiragana/Katakana confirma que las escrituras declaradas como esperadas no se marcan como inesperadas.
4. El recorrido DATA-185 verifica que el manifiesto privado incorpora el esquema y que la salida pública no incorpora líneas ni metadatos por fuente.

**Próximo paso operativo:** ejecutar la siguiente adquisición privada DATA-185 con el adaptador DATA-189; revisar las líneas devueltas de Tomóchic e I Canti contra los facsímiles de sus ediciones fijadas. No corregir OCR hasta tener página/folio y una decisión editorial registrada.


## 10. Validación CI DATA-189 (5 de diciembre de 2026)

PR [#357](https://github.com/jmpixelapp-jpg/desarrollo/pull/357), commit `1e1df4e2e193f0acd19d3a154007dbcaad945448`:

- DATA-185 [#47478866184](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478866184): **success**. Build de Área 2, regresiones DATA-185/DATA-189 y suite completa de Área 2 aprobados.
- Área 2→3 [#47478866149](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478866149): **success**. Builds independientes, suites completas de Áreas 2/3 e integración real 2→3 aprobados.
- Transversal [#47478866206](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478866206): **failure** por una prueba de Área 1: `approved prefix rules generate prefixed forms and preserve derivation provenance`, en `language-morphology.test.mjs:413`, con `lemma` indefinido. Los builds de Áreas 1/2/3 y las suites de Áreas 2/3 pasaron; la suite de Área 2 y la integración real cruzada también pasaron.
- La adquisición de los cinco textos quedó skipped en CI porque el evento era `pull_request`; no se recalcularon todavía líneas reales con DATA-189.
- Próximo paso: ejecutar la adquisición privada con DATA-189 y revisar las líneas nuevas contra los facsímiles. No elevar gates ni corregir OCR automáticamente.


## 11. Localización exacta de candidatos en los cinco archivos fijados (5 de diciembre de 2026)

Se volvieron a leer los cinco Markdown originales del commit upstream exacto `9b46e42725b2a7409d057eed93498682a3801099` y se aplicó el criterio Unicode Script/Letter de DATA-189. El escaneo no retuvo ni publicó texto, glifos ni excerpts; solo números de línea de base 1, conteos y el Git blob SHA-1 del archivo que fija cada conjunto de coordenadas.

| Fuente | Escritura inesperada | Puntos de código | Líneas Markdown brutas |
|---|---|---:|---|
| Tomóchic (es) | Arabic | 7 | 763, 957, 1251, 1777, 2605 |
| Tomóchic (es) | Hebrew | 3 | 695, 2071 |
| Tomóchic (es) | Thai | 1 | 3081 |
| I Canti (it) | Greek | 71 | 3022, 3853 |
| I Canti (it) | Cyrillic | 2 | 4568, 4576 |

- Tomóchic: 3.308 líneas brutas; Git blob SHA-1 `062f848938d9872d0e398fd7a157bcb1990e290b`.
- I Canti: 4.609 líneas brutas; Git blob SHA-1 `913ad01cf418325f69162be6969b4799f006db77`.
- Leaves of Grass (en), Candide (fr) y Memorias Posthumas (pt): ningún script inesperado dentro del conjunto de 13 escrituras conocidas.
- La cola `data/development-corpus/source-fit-review-queue.json` ahora guarda los resultados estructurados en `sourceFitLineCandidates`, con conteos por escritura, líneas, truncamiento y coordenadas del Markdown bruto.

**Importante:** las líneas no son números de página del libro. Cada una debe cotejarse con la edición escaneada y convertirse a página/folio con evidencia visual. No se decide que un glifo sea OCR solo por su escritura. Las citas griegas de I Canti pueden ser legítimas; los caracteres árabes/hebreos/tailandeses de Tomóchic también permanecen pendientes de clasificación. La transcripción original no se modificó.

## DATA-190 — exportación local repetible de la cola

DATA-190 incorpora exportPrivateSourceFitReviewQueue() y la opción CLI --export-review-queue. Partiendo de una auditoría DATA-185 validada, genera .source-fit-review-queue.json dentro del workspace privado ignorado por Git. No necesita volver a descargar ni preparar las obras: npm --prefix 2 run audit:authorized-development-corpus:review -- --workspace ./.private-development-corpus vuelve a leer el workspace, valida hashes/identidades y exporta la cola.

La exportación conserva solo identificadores y metadatos internos, rutas upstream/commit fijado, métricas y coordenadas 1-based del Markdown bruto. No incluye glifos, texto, líneas, offsets ni excerpts. El destino rechaza enlaces simbólicos, se escribe temporalmente y se reemplaza atómicamente con permisos 0600. Una cola vacía también es válida y no equivale a aprobación lingüística. No realiza correcciones ni modifica gates. Ficha completa: [DATA-190](DATA_190_PRIVATE_SOURCE_FIT_REVIEW_EXPORT.md).

