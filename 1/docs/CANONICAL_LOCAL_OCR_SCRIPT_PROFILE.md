# Perfil Unicode granular de evidencia OCR local

**Identificador:** ING-016  
**Módulo:** src/canonical-local-ocr-script-profile.ts  
**API pública:** profileLocalOcrPageWritingSystems  
**Estado:** implementación y suite del módulo validadas por CI (386/386 pruebas del paquete de ingesta); OCR real y corpus multiescritura pendientes.

## 1. Propósito
El perfil analiza la escritura Unicode y la dirección del texto OCR en tres niveles independientes: bloque, línea y token/palabra. Consume una página de evidencia canónica creada por el adaptador de OCR local; no vuelve a reconocer la imagen, no rasteriza el PDF y no modifica el manuscrito.

## 2. Entrada y salida
La entrada es una CanonicalLocalOcrPageEvidence de LOCAL_OCR_EVIDENCE_SCHEMA_VERSION. Se comprueban identidad de proyecto/documento/revisión, hashes, página, raster, motor declarado local, dimensiones, rangos, texto literal, orden, IDs, geometría, calibraciones, integridad de contadores y límites.

La salida conserva la identidad y procedencia del PDF/raster/modelo; perfiles por bloque, línea y token con offsets UTF-16 absolutos; contraste de claims declarados por el backend; cobertura independiente, límites, omisiones y advertencias. Los objetos de salida se congelan; la entrada no se congela ni se modifica.

## 3. Escritura no equivale a idioma
El perfil reutiliza los scripts soportados por LNG-007: Latin, Cyrillic, Greek, Arabic, Hebrew, Han, Hiragana, Katakana, Hangul, Devanagari, Bengali, Thai y Tamil. No deriva el idioma desde ellos. La salida mantiene language.tag = und y language.status = undetermined en página, bloque, línea y token.

Arab no distingue árabe, urdu y persa; Latn no distingue español, portugués, inglés y otros idiomas. Un languageTag entregado por el OCR se conserva como claim de origen, pero esta operación no lo certifica como detección lingüística.

Si coexisten escritura reconocida y letras no clasificadas, la salida informa mezcla y dirección parcialmente determinada; no fuerza una conclusión LTR/RTL.

## 4. Claims del OCR
scriptClaimAssessment y directionClaimAssessment pueden devolver not-provided, consistent, conflict o inconclusive. El resultado calculado se conserva aunque contradiga el claim. No se corrige ni reescribe la evidencia OCR.

## 5. Offsets y procedencia
Todos los offsets son unidades UTF-16, inicio inclusivo y final exclusivo, dentro de la cadena de página OCR reconstruida. Los tokens no reinician sus offsets en cada línea: se validan contra el texto completo y deben quedar dentro de su línea, coincidir con el excerpt literal, no solapar el token anterior y no dividir pares sustitutos. Los rectángulos continúan en el espacio de píxeles raster declarado; no se convierten en coordenadas PDF.

## 6. Presupuestos y estado
Límites predeterminados por operación: 10.000 bloques, 100.000 líneas, 500.000 tokens, 15.000.000 unidades UTF-16 compartidas y 20.000 detalles de omisión. La salida cambia a partial si falta cualquier nivel de granularidad o si la evidencia fuente ya era parcial. El presupuesto de texto es acumulativo: el perfil de bloque, sus líneas y tokens consumen el mismo presupuesto.

## 7. Seguridad y límites
- La declaración execution = local es contractual; el módulo no demuestra aislamiento de red del backend.
- No hay rasterizador ni reconocedor OCR implementado aquí.
- El score bruto no es probabilidad; la ficha calibrada no prueba científicamente la calibración sin corpus independiente.
- No implementa UBA completo, maquetación vertical, orden espacial de columnas ni segmentación lingüística.
- Los 13 scripts no equivalen a validación de 30 idiomas o de 870 pares direccionales.
- El perfil no elimina coincidencias con texto digital ni decide cuál versión es correcta.

## 8. Pruebas
tests/canonical-local-ocr-script-profile.test.mjs define 20 casos de salida granular, offsets absolutos, abstención de idioma, claims, escritura no clasificada, presupuestos, entrada malformada, corrupción de offsets/excerpts/contadores/geometría, parcialidad, página vacía, determinismo JSON e inmutabilidad.

**Validación real:** CI cruzada aprobada en el commit ef69af2b70e641b6b0e5b2e18aef29f664976efe (run 46348822073). Typecheck/build de las áreas 1/2/3 correctos; área 1 386/386 pass, área 2 421/421, área 3 622/622 e integración cruzada 14/14. La prueba incluyó los 20 casos de ING-016. La validación es del perfil y del paquete; no acredita un motor OCR/rasterizador real ni validación de 30 idiomas.
