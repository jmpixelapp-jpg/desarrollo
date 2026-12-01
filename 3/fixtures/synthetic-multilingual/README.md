# Fixtures sintéticos multilingües — prueba inicial de 30 idiomas

**Estado:** datos sintéticos de prueba; no son corpus humano ni adquisición real.  
**Versión del esquema:** `synthetic-test-1.0.0`  
**Cobertura:** 30 registros base más 67 muestras regionales en `synthetic-regional-67-variants.jsonl`; las 97 etiquetas del catálogo están representadas una vez en el conjunto combinado.  
**Particiones:** `development`, `validation` y `test` se asignan de forma rotatoria únicamente para probar el enrutamiento. No constituyen particiones estadísticas válidas ni evitan fuga entre autores.  
**Género:** microficción breve original, redactada para este proyecto.

## Reglas de uso

- Cada registro declara `assistant-authored-synthetic`, `humanAuthored: false` y `thirdPartySource: false`.
- No atribuir los textos a personas, hablantes nativos, fuentes externas ni titulares de derechos reales.
- No convertir estos registros en evidencias de derechos, privacidad, revisión lingüística, adjudicación gold o disponibilidad de originales.
- No alimentar con ellos los contadores de corpus humano ni el estado `READY_OFFLINE`.
- Son adecuados para pruebas de lectura UTF-8, conservación Unicode, identificación preliminar de idioma, serialización JSONL y segmentación.
- El texto hebreo y los demás ejemplos deben revisarse antes de usarlos para evaluar calidad lingüística; esta entrega no afirma validación nativa.

## Distribución

| Idioma | Código | Registros |
|---|---:|---:|
| English | `en` | 1 |
| 中文 | `zh` | 1 |
| Español | `es` | 1 |
| Français | `fr` | 1 |
| Deutsch | `de` | 1 |
| Русский | `ru` | 1 |
| 日本語 | `ja` | 1 |
| Português | `pt` | 1 |
| Italiano | `it` | 1 |
| العربية | `ar` | 1 |
| 한국어 | `ko` | 1 |
| Nederlands | `nl` | 1 |
| हिन्दी | `hi` | 1 |
| বাংলা | `bn` | 1 |
| اردو | `ur` | 1 |
| Türkçe | `tr` | 1 |
| Polski | `pl` | 1 |
| Svenska | `sv` | 1 |
| فارسی | `fa` | 1 |
| Bahasa Indonesia | `id` | 1 |
| Tiếng Việt | `vi` | 1 |
| Ελληνικά | `el` | 1 |
| עברית | `he` | 1 |
| Українська | `uk` | 1 |
| Română | `ro` | 1 |
| Čeština | `cs` | 1 |
| ไทย | `th` | 1 |
| Dansk | `da` | 1 |
| Norsk bokmål | `no` | 1 |
| தமிழ் | `ta` | 1 |

## Limitaciones conocidas

1. Hay una muestra por etiqueta BCP-47, pero no una muestra suficiente para modelar la variación interna de cada región.
2. Un registro por idioma es una prueba de humo, no una muestra suficiente para evaluación de rendimiento.
3. Los textos son independientes y redactados desde cero; no se presentan como traducciones de un original común.
4. La partición rotatoria es ilustrativa y no debe utilizarse para entrenamiento/benchmark.

## Próximos pasos técnicos en Área 3

1. Añadir pruebas automatizadas que validen los 30 códigos y el marcador de procedencia sintética.
2. Comprobar round-trip UTF-8 y conservación de caracteres/sistemas de escritura.
3. Verificar que el adaptador de corpus humano rechaza explícitamente fixtures sintéticos como evidencia de readiness.
4. Mantener los fixtures regionales versionados y ampliar la diversidad textual por variante antes de usarlos en pruebas de rendimiento.


La suite `tests/multilingual-synthetic-fixtures.test.mjs` comprueba la cobertura de 97 etiquetas y verifica que el evaluador de readiness rechaza los 97 registros por su clasificación sintética. Los hashes y referencias ficticios usados dentro de esa prueba son placeholders inertes, nunca evidencias de adquisición.
