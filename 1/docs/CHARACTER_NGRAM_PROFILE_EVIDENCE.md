# LNG-003B — evidencia estadística opcional de perfiles de caracteres

**Área:** 1  
**API pública:** `scoreCharacterNgramProfileEvidence(input)`  
**Contrato:** 1.0.0  
**Rama:** `main`

## Propósito

Esta operación conecta el perfil estadístico privado generado por `train-character-ngram-profiles.mjs` con una consulta explícita de un bloque de manuscrito. Calcula puntuaciones log-verosímiles de n-gramas de caracteres para cada idioma incluido en el artefacto. Es evidencia ortográfica adicional, no un modelo neuronal ni un detector calibrado.

La API independiente de sesión sigue disponible para consumidores incrementales. Además, `processLanguageDocument` acepta ahora el perfil como opción por documento y devuelve evidencia por cada bloque terminal puntuado. La integración no es obligatoria: sin `characterNgramProfileJson` y `characterNgramProfileSha256` el runtime conserva exactamente su recorrido habitual, sin cargar el perfil ni añadir latencia de scoring.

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
- La normalización de claves utiliza `normalizeUnicodeCanonical` + `foldUnicodeCase` con UCD 18.0.0, igual que el entrenador (esquema 1.1.0). Las versiones Node/ICU/Unicode se conservan solo como metadatos del host de entrenamiento; no se usan `toLocaleLowerCase`, ICU ni CLDR para transformar texto.
- El perfil debe mantenerse privado. El SHA-256 permite comprobar integridad, no convierte el perfil en público ni elimina la obligación de controlar permisos y rutas.
- La evaluación holdout del mismo manifiesto de entrenamiento no es gold independiente; la API marca expresamente `independentGoldValidation: false` y `calibrated: false`.

## Pruebas

`tests/character-ngram-profile-evidence.test.mjs` cubre vectores SHA-256, ranking controlado de perfiles sintéticos, digest alterado, lectura JSON exacta y no canónica, flags de privacidad, idiomas fuera del catálogo, offsets UTF-16 tras emoji, texto UTF-16 malformado y presupuestos de muestreo. Los fixtures prueban el contrato de software; no son datos lingüísticos gold ni perfiles entrenados con nuevos corpus reales.


## Normalización determinista Unicode 18.0.0 — esquema 1.1.0

El scorer y el entrenador aplican `foldUnicodeCase` a las claves n-grama: NFC propio UCD 18.0.0 y Full Case Folding C/F, con overrides T para `tr`/`az`. No utilizan `String.prototype.normalize`, `toLocaleLowerCase`, ICU o CLDR para transformar los textos. El cambio incrementa el esquema a 1.1.0; perfiles 1.0.0 no se aceptan silenciosamente porque sus hashes pueden corresponder a reglas de normalización diferentes. Los campos `normalizationRuntime` siguen informando el host de entrenamiento por trazabilidad, no como dependencia funcional.


## Sesión reutilizable para análisis incremental — 2026-12-03

La API `createCharacterNgramProfileScorer({ profile, profileSha256, limits? })` permite verificar una sola vez un perfil privado y conservar en memoria la instantánea validada para puntuar múltiples bloques de un manuscrito:

```ts
const profile = JSON.parse(privateProfileJson);
const scorer = createCharacterNgramProfileScorer({
  profile,
  profileSha256: trainingReceipt.modelSha256
});
if (scorer.status !== "ready") {
  // No se expone un scorer cuando el digest o el contrato no son válidos.
  return scorer;
}

const first = scorer.scoreBlock({
  projectId, documentId, revision, blockId: "paragraph-1",
  startUtf16: 0, text: firstParagraph
});
const next = scorer.scoreBlock({
  projectId, documentId, revision, blockId: "paragraph-2",
  startUtf16: secondParagraphStart, text: secondParagraph
});
```

- La sesión ejecuta el SHA-256, valida esquema, privacidad, conteos y las tablas de hashes una sola vez al crearse.
- `scoreBlock` reutiliza la instantánea interna e inmutable. No vuelve a serializar ni recorrer el perfil completo en cada fragmento.
- La sesión no retiene ni consulta el objeto mutable original después de crear la instantánea; los cambios posteriores que haga el llamador a ese objeto no alteran los resultados.
- Los límites se fijan al crear la sesión. Cada bloque conserva su identidad y offsets UTF-16 y pasa por el límite normal de texto.
- Si el perfil no supera digest/contrato, la función devuelve `rejected` y no proporciona un método de puntuación.
- Mantener la sesión en memoria privada y liberarla al cerrar el proyecto/documento o cuando se descarte el perfil. No serializar ni publicar la sesión, sus salidas o el perfil.

Dos regresiones nuevas verifican puntuación de tres fragmentos con una sesión, aislamiento del snapshot frente a mutaciones del objeto fuente, rechazo de SHA incorrecto y contención de proxies hostiles en `scoreBlock`. Esto es una optimización de reuso del perfil; no introduce detección automática ni modifica la salida `language.tag = "und"`.


## Reutilización del plegado Unicode por modalidad — 2026-12-03

El scorer prepara ahora cada fragmento con un máximo de dos transformaciones Unicode: una para Full Case Folding `default` compartida por los idiomas que usan esa modalidad y otra para `turkic` cuando el perfil contiene turco. Las estructuras n-grama preparadas se reutilizan por todos los candidatos de la modalidad. Esto evita repetir NFC y case folding completo por cada idioma (hasta 30 pasadas en un perfil de cobertura total) sin mezclar las reglas `I/İ/ı/i` del modo turco con el modo por defecto.

La optimización no cambia pesos, suavizado, ventanas, muestreo, orden de candidatos ni formato de resultados. Una regresión con un bloque que contiene caracteres turcos, diacríticos, alemán y japonés compara el resultado de un bloque con el resultado de la sesión incremental y exige igualdad exacta de candidatos/puntajes y de metadatos de scoring.

CI Área 1: [#47223408133](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223408133), **2.168/2.168 PASS**, cero fallos. La integración transversal para el mismo commit seguía en ejecución al registrar esta nota: [#47223408070](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223408070).


## Validación transversal final — 2026-12-03

La sesión reutilizable, la optimización de plegado por modalidad y sus regresiones se validaron en la rama `main`:

- [Área 1 #47223631879](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223631879): **2.168/2.168 PASS**, cero fallos.
- [Integración transversal #47223631831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47223631831): **5.871/5.871 PASS** sumando las suites de Áreas 1, 2, 3 y los contratos; cero fallos.

Los puntajes siguen siendo evidencia ortográfica privada y sin calibración; no asignan idioma y no reemplazan evaluación gold independiente.


## Constructor directo desde el JSON privado exacto

Cuando el consumidor conserva el artefacto JSON original, puede crear la sesión sin parsearlo por fuera:

```ts
const scorer = createCharacterNgramProfileJsonScorer({
  profileJson: privateProfileJson,
  profileSha256: trainingReceipt.modelSha256
});
if (scorer.status !== "ready") return scorer;

const evidence = scorer.scoreBlock({
  projectId,
  documentId,
  revision,
  blockId,
  startUtf16,
  text: changedParagraph
});
```

Este constructor:
1. valida UTF-16 y el presupuesto de bytes del JSON;
2. verifica SHA-256 del contenido UTF-8 exacto antes de parsear;
3. exige serialización canónica del entrenador;
4. valida esquema, privacidad, licencias/recuentos e integridad de las tablas n-grama;
5. conserva el snapshot validado para las llamadas posteriores a `scoreBlock`.

La fábrica acepta una cadena JSON canónica y su digest, por lo que el consumidor no tiene que modificar ni volver a serializar el artefacto antes de la comprobación. Las llamadas posteriores solo procesan el fragmento; no vuelven a parsear ni validar el modelo. Las dos fábricas (`createCharacterNgramProfileScorer` para objeto validado y `createCharacterNgramProfileJsonScorer` para JSON exacto) devuelven el mismo tipo de sesión.


## Validación transversal final — fábrica JSON — 2026-12-03

La fábrica `createCharacterNgramProfileJsonScorer` recibe el artefacto privado JSON exacto y su SHA-256, valida bytes, digest y canonicalidad, y produce la misma sesión incremental que la fábrica de objetos. La API y su exportación pública quedaron verificadas en CI:

- [Área 1 #47224346482](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47224346482): **2.169/2.169 PASS**, cero fallos.
- [Integración transversal #47224346554](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47224346554): **5.872/5.872 PASS**, cero fallos.

La prueba cubre artefacto exacto, hash alterado, JSON privado y varios fragmentos en una misma sesión.


## Consumo del perfil persistido desde el runtime multiplataforma

Al ejecutar el entrenamiento privado en el equipo del propietario, la salida predeterminada del entrenador queda en:

`1/data/external-corpus/acquired/trained-models/character-ngram-profile-YYYY-MM-DD.json`

El manifiesto se coloca en `acquired/training-manifests/`; el entrenador deriva de esa carpeta `acquired/trained-models/`. Si se especifica `-OutputRoot`, el perfil queda bajo `<OutputRoot>/trained-models/`. Estas rutas están fuera de los archivos versionados o dentro del directorio `acquired/` excluido de Git.

El resultado JSON de `npm run prepare:and:train:external-profiles --prefix 1` contiene `training.modelSha256` y el comando de entrenamiento directo contiene `modelSha256`. El consumidor debe conservar ese digest como recibo junto con la identidad del manifiesto; no calcular un digest nuevo y tratarlo como una prueba de procedencia.

En Electron/Node, leer el artefacto en el proceso con permisos de archivo y pasar la cadena original:
```ts
import { readFile } from "node:fs/promises";
import { createCharacterNgramProfileJsonScorer } from "../dist/index.js";

const profileJson = await readFile(privateProfilePath, "utf8");
const scorer = createCharacterNgramProfileJsonScorer({
  profileJson,
  profileSha256: trainingReceipt.modelSha256
});
if (scorer.status !== "ready") return scorer;
// Reutilizar scorer.scoreBlock(...) para cada párrafo editado.
```

En navegador, el consumidor puede aceptar un `File` local y usar `await file.text()`; la fábrica recibe esa cadena y el digest guardado con el recibo. El módulo de runtime no necesita `node:fs`, no consulta servicios externos ni modifica el artefacto. No exponer el perfil, el recibo, las puntuaciones ni los n-gramas derivados en telemetría pública; mantenerlos privados y liberar la sesión cuando se descarte el manuscrito.

## Integración opcional en RUNTIME-30 — motor 0.6.9

La entrada pública `processLanguageDocument` admite dos campos opcionales, que deben suministrarse juntos:

- `characterNgramProfileJson`: el JSON canónico exacto del perfil privado.
- `characterNgramProfileSha256`: el SHA-256 comunicado por el recibo de entrenamiento.

El runtime comprueba el digest sobre el JSON UTF-8 exacto, la canonicalidad, el esquema, el contrato de privacidad y los conteos. Si falta uno de los dos campos o la validación falla, rechaza la solicitud con un error de entrada genérico. Nunca registra ni devuelve el JSON del perfil.

Cuando el perfil es válido, crea una sesión reutilizable durante el procesamiento del documento y puntúa el texto literal de cada bloque terminal en sus offsets UTF-16 absolutos. La salida adicional es `characterNgramEvidenceProfiles[]`, con el ID del bloque, rango y resultado agregado. El campo `language.tag` dentro de esta evidencia permanece `und`; la declaración del documento sigue siendo la del llamador y `language.detection` continúa como `not-performed`.

Para proteger la latencia:
- Se procesan como máximo 128 bloques terminales por documento.
- Se limitan a 2.048 ventanas por orden de n-grama en cada bloque.
- El resultado indica `partial` y agrega advertencias si se muestrean ventanas, el perfil no cubre 30/30 idiomas, un bloque no se puede puntuar o se supera el límite de bloques.
- Los límites existentes de tamaño de bloque se mantienen; el JSON privado debe seguir en almacenamiento privado excluido de Git.

Esta integración es solo evidencia ortográfica de log-verosimilitud. No genera probabilidades, porcentajes de confianza, asignación automática de idioma, traducción, morfología ni sintaxis. El runtime nunca cambia el idioma explícitamente declarado a partir del ranking estadístico.

### Pruebas de integración

`tests/language-document-runtime.test.mjs` valida un perfil de contrato con 30 idiomas, digest correcto, respuesta sin texto fuente/n-gramas literales, rechazo de digest incorrecto y par de campos incompleto, varios bloques Markdown con offsets absolutos y el límite de 128 bloques. Los perfiles sintéticos solo prueban el contrato de software; no son datos lingüísticos gold ni evaluación de precisión.

