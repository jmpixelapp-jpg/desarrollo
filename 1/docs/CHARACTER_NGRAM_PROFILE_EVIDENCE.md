# LNG-003B — evidencia estadística opcional de perfiles de caracteres

**Área:** 1  
**API pública:** `scoreCharacterNgramProfileEvidence(input)`  
**Contrato:** 1.0.0  
**Rama:** `main`

## Propósito

Esta operación conecta el perfil estadístico privado generado por `train-character-ngram-profiles.mjs` con una consulta explícita de un bloque de manuscrito. Calcula puntuaciones log-verosímiles de n-gramas de caracteres para cada idioma incluido en el artefacto. Es evidencia ortográfica adicional, no un modelo neuronal ni un detector calibrado.

No está integrada como paso obligatorio de `processLanguageDocument`: el consumidor decide cuándo cargar un perfil privado y qué bloque puntuar. El runtime principal conserva sus límites y su latencia normales cuando no se solicita esta evidencia.

## Contrato de entrada

El consumidor debe leer el contenido JSON exacto desde el almacenamiento privado excluido de Git, sin parsearlo ni volver a serializarlo antes de verificarlo. Debe pasar el SHA-256 `modelSha256` devuelto por la ejecución de entrenamiento:

```ts
const evidence = scoreCharacterNgramProfileJsonEvidence({
  projectId,
  documentId,
  revision,
  blockId,
  startUtf16,
  text: canonicalDocumentText.slice(startUtf16, endUtf16),
  profileJson: await readFile(privateProfilePath, "utf8"),
  profileSha256: trainingReceipt.modelSha256
});
```

`scoreCharacterNgramProfileJsonEvidence` limita el JSON a 64 MiB, calcula SHA-256 sobre el contenido exacto antes de parsearlo y rechaza tanto bytes alterados como JSON no canónico. Después comprueba que el JSON use indentación de dos espacios y salto de línea final y delega al mismo validador de esquema y privacidad. `scoreCharacterNgramProfileEvidence` ofrece la variante que recibe un objeto ya cargado y verifica su serialización canónica. Ambas usan SHA-256 JavaScript propio, sin `node:crypto`, paquetes externos ni servicios de red. El perfil debe cumplir el esquema `unicode-character-ngram-profile/1.1.0`, el contrato de privacidad y sus tres órdenes (1, 2 y 3).

## Resultado

- Los candidatos están ordenados por media ponderada de log-verosimilitud de caracteres. La puntuación no está normalizada entre perfiles y **no es una probabilidad, porcentaje de confianza ni precisión**.
- El resultado es `partial` cuando el artefacto no contiene los 30 idiomas del catálogo, aunque se hayan recorrido todas las ventanas disponibles. Expone `profileCoversAllCataloguedLanguages`; un perfil 2/30 nunca se presenta como cobertura completa.
- El resultado oficial permanece `language.tag = "und"`; no selecciona idioma, no cambia el locale declarado y no habilita traducción ni análisis sintáctico.
- Devuelve identidad de bloque, rangos UTF-16 absolutos, hash del artefacto, hash del manifiesto de entrenamiento y las versiones Node/ICU/Unicode con que se generó el perfil.
- Los perfiles se validan antes de usarse: idioma base conocido y único, conteos/órdenes coherentes, SHA-256 de cada n-grama, licencias contadas, esquema 1.1.0 y descriptor Unicode de normalización exacto.
- No devuelve texto fuente, texto normalizado, n-gramas ni extractos; tampoco escribe ni imprime el bloque.

## Límites y uso multiplataforma

- Por defecto puntúa hasta 256 Ki unidades UTF-16 y 16.384 ventanas por orden. El máximo configurable de texto es 1 Mi unidad UTF-16 y el de ventanas, 65.536 por orden.
- Cuando el texto excede el presupuesto de ventanas, usa muestreo uniforme determinista y devuelve `status: "partial"`; la muestra no se presenta como medición completa.
- La normalización usa `normalizeUnicodeCanonical` + `foldUnicodeCase` con UCD 18.0.0, igual que el entrenador. No depende de `toLocaleLowerCase`, ICU ni CLDR para transformar el texto; `normalizationRuntime` se conserva solo como metadato del host de entrenamiento.\), igual que el entrenador. Los datos de mayúsculas/minúsculas pueden depender del host. El resultado expone Node/ICU/Unicode del entrenamiento y advierte que la paridad Node/browser/Android WebView/Electron no está certificada.
- El perfil debe mantenerse privado. El SHA-256 permite comprobar integridad, no convierte el perfil en público ni elimina la obligación de controlar permisos y rutas.
- La evaluación holdout del mismo manifiesto de entrenamiento no es gold independiente; la API marca expresamente `independentGoldValidation: false` y `calibrated: false`.

## Pruebas

`tests/character-ngram-profile-evidence.test.mjs` cubre vectores SHA-256, ranking controlado de perfiles sintéticos, digest alterado, lectura JSON exacta y no canónica, flags de privacidad, idiomas fuera del catálogo, offsets UTF-16 tras emoji, texto UTF-16 malformado y presupuestos de muestreo. Los fixtures prueban el contrato de software; no son datos lingüísticos gold ni perfiles entrenados con nuevos corpus reales.


## Normalización determinista Unicode 18.0.0 — esquema 1.1.0

El scorer y el entrenador aplican `foldUnicodeCase` a las claves n-grama: NFC propio UCD 18.0.0 y Full Case Folding C/F, con overrides T para `tr`/`az`. No utilizan `String.prototype.normalize`, `toLocaleLowerCase`, ICU o CLDR para transformar los textos. El cambio incrementa el esquema a 1.1.0; perfiles 1.0.0 no se aceptan silenciosamente porque sus hashes pueden corresponder a reglas de normalización diferentes. Los campos `normalizationRuntime` siguen informando el host de entrenamiento por trazabilidad, no como dependencia funcional.
