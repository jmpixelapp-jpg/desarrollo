# Perfil estadístico de n-gramas Unicode — DATA-139

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** entrenador estadístico implementado; holdout interno y scorer multilenguaje optimizado incorporados; evaluación del lote vivo en curso  
**Tipo de modelo:** perfil ortográfico estadístico por idioma, no red neuronal ni LLM

## Finalidad

Construir un perfil reproducible de frecuencias de n-gramas de caracteres Unicode (órdenes 1, 2 y 3) para cada idioma presente en un manifiesto externo de entrenamiento ya auditado. El perfil puede servir como baseline ortográfico y señal auxiliar; no modela significado, sintaxis, morfología, traducción ni comprensión narrativa.

## Entrada y límites

El entrenador consume datos solo a través de `consumeExternalTrainingRecords`, que verifica el manifiesto, hashes, fuentes, licencias, atribución, partición train y estructura de cada registro. La función callback procesa una fila por vez y no carga todas las transcripciones en memoria.

- Entrada: manifiesto externo privado Tatoeba/Common Voice admitido por el lector.
- Partición: train exclusivamente.
- Normalización: NFC propio Unicode 18.0.0 + Full Case Folding 18.0.0; usa los overrides Turkic oficiales para tr/az.
- Unidad de caracteres: puntos de código Unicode, no unidades UTF-16 ni bytes.
- Órdenes: unigramas, bigramas y trigramas de caracteres.
- Persistencia: solo contadores cuyas claves son hashes SHA-256 de orden + NUL + n-grama; no se serializan cadenas de n-gramas ni oraciones.
- Salida: JSON privado bajo `data/external-corpus/acquired/trained-models/` o fuera del repositorio.
- Trazabilidad: SHA-256 del manifiesto de entrada y SHA-256 del archivo final del modelo.

## Normalización sensible al idioma

El entrenador usa `foldUnicodeCase` con las tablas UCD 18.0.0 del propio proyecto. El modo Turkic aplica los overrides oficiales T para distinguir `I/ı` e `İ/i` en turco y azerí. El plegado completo también unifica expansiones como `ß/ss` y sigma final/normal para claves comparables, además de usar NFC propio sin delegar en ICU/CLDR.

El modelo registra las versiones de Node.js, ICU y Unicode como metadatos del entorno que ejecutó el entrenamiento; no controlan ya la normalización, que queda fijada a UCD 18.0.0. El esquema del artefacto es `unicode-character-ngram-profile/1.1.0` para impedir que modelos con claves derivadas de reglas anteriores se acepten como equivalentes.

## Ejecución

Desde la raíz del repositorio, con un manifiesto privado existente:

```bash
npm run train:character-ngram-profiles --prefix 1 -- --manifest="RUTA_PRIVADA/external-training-input-AAAA-MM-DD.manifest.json"
```

Opciones principales: `--output=RUTA.json`, `--max-per-language=N`, `--alpha=0.1`, `--holdout-percent=1..50`, `--overwrite`. El valor predeterminado es 0 (sin holdout); el workflow ampliado usa 20%.

La salida por defecto queda bajo el árbol privado excluido de Git. El comando informa cantidades, origen, SHA-256, bytes verificados y tipo del entrenamiento, pero no imprime frases.

## Evaluación interna holdout

La opción `--holdout-percent=20` reserva una fracción de los registros elegibles según el SHA-256 del texto exacto, con una sal adicional fija de versión. El particionado es determinista y evita que una oración idéntica aparezca a la vez en train y holdout, incluso si la fuente la etiqueta bajo dos idiomas distintos. La primera pasada entrena solo con el complemento; la segunda vuelve a consumir el manifiesto verificado y puntúa los textos reservados.

El informe incluye, por idioma y en conjunto:
- cantidad reservada y puntuable;
- top-1 accuracy;
- top-3 recall;
- macro top-1 accuracy entre idiomas.

Las métricas no se usan para asignar automáticamente un idioma (`languageAssignmentCount: 0`) ni para calibrar umbrales. El resultado marca `independentGoldValidation: false`: el manifiesto de origen es `train-only`, así que estas cifras sirven para detectar regresiones y diferencias de volumen, no para declarar exactitud lingüística de producción. Si algún idioma queda sin ejemplos de holdout puntuables, el estado es `partial` y el workflow debe fallar la puerta de cobertura.

Para minimizar coste de CPU, `scoreTextWithCharacterNgramProfiles` comparte los hashes de ventanas n-gram cuando distintos perfiles usan exactamente la misma normalización Unicode. La caché es local a la llamada; no almacena frases ni se serializa.

## Validación y estado correcto

La prueba unitaria cubre:
- perfiles separados por idioma;
- órdenes 1–3 y hashes SHA-256;
- ausencia de frases y cadenas n-grama en el artefacto;
- puntuación relativa de secuencias conocidas/no vistas;
- equivalencia numérica entre scorer individual y scorer multilenguaje con caché, incluidas normalizaciones Turkic y el plegado de sigma griega;
- particionado holdout reproducible por hash exacto, separación train/evaluación, segunda lectura verificada y ausencia de texto en artefacto/reporte;
- límite opcional de filas por idioma manteniendo la verificación completa del lector;
- reproducibilidad para entrada/configuración idénticas;
- rechazo de destinos versionables;
- normalización turca, azerí y griega sensible al locale.

La salida debe describirse como **perfil estadístico de caracteres entrenado**, no como modelo de lenguaje neuronal ni como comprensión lingüística. La naturalidad, calidad, representatividad, revisión nativa y evaluación independiente siguen pendientes. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por crear este artefacto.

## CI — corrección de normalización locale-aware

Commit de pruebas `b470421b6234648f1bac07069de01e1930874a8e`, workflow Área 1 [#47024593724](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47024593724): type-check/build, suite completa y auditorías de Área 1 finalizaron en `success`. Las pruebas verifican I/İ en turco y azerí, sigma final griega y que los 30 locales objetivo pueden normalizarse en Node. La integración cruzada [#47024852920](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47024852920) también terminó `success`.

## Privacidad, atribución y derechos

No se guardan ni imprimen transcripciones, n-gramas literales, audio ni identificadores demográficos de hablantes. El perfil conserva metadatos de fuente/licencia/conteo y el hash del manifiesto. Los registros CC BY siguen requiriendo atribución a nivel del manifiesto/datos de origen. El perfil es derivado de corpus externos y debe mantenerse privado; esta protección no elimina por sí sola obligaciones legales o de atribución.
