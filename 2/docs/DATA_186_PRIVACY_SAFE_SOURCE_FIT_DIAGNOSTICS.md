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

Para Tomóchic se cotejarán los glifos árabes/hebreos contra la quinta edición de 1911. Para I Canti se verifican las citas griegas y los dos caracteres cirílicos contra la edición Hoepli de 1920. Además, la ficha de Wikimedia Commons del escaneo de Tomóchic presenta una discrepancia: su campo estructurado de idioma dice `French`, mientras el título de la obra y el locale upstream son españoles (`es-MX`). La misma ficha identifica autor, año 1911, 316 páginas y etiqueta PD de EE. UU.; la inspección visual del PDF no se pudo completar en esta sesión. Esta contradicción queda en la cola como `unresolved-metadata-conflict`, no se usa para cambiar el idioma declarado. Una cita auténtica se conserva; un OCR erróneo solo se corrige con evidencia directa y un diff trazable.
