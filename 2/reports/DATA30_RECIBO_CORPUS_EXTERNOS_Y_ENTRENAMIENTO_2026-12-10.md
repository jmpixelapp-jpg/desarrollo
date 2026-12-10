# DATA-30 — recibo de entrenamiento con corpus externos autorizados (2026-12-10)

## Ejecución real

Workflow `COMPRENSIÓN-30 Wikisource rights gate and neural training`, run [48445869520](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48445869520), terminó correctamente. El job ejecutó la adquisición/verificación de obras y `2/scripts/train-neural-character-language-model.mjs`; el informe de entrenamiento fue publicado como artefacto privado de Actions.

### Corpus admitido por el pipeline del LM autoregresivo (no equivale a muestras efectivamente entrenadas)

| Procedencia | Documentos | Idiomas base | Caracteres Unicode |
|---|---:|---:|---:|
| Original DATA-30 | 457 | 30 | 99.403 |
| Tatoeba CC0 (2026-12-08) | 86.954 | 20 | 5.941.232 |
| Wikimedia Wikisource revisado | 1.436 | 30 | 481.321 |
| **Total** | **88.847** | **30** | **6.521.956** |

- Tatoeba: licencia CC0-1.0, SHA-256 fijado `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- Wikisource: 33 obras aprobadas tras el gate de dominio público/CC0 y evidencia explícita de derechos para entrenamiento; solo train.
- El informe no publica texto, IDs de documentos ni hashes individuales.
- Los datos externos no entran en calibración ni test.

## Resultado del LM

- 10.023 contextos de entrenamiento seleccionados.
- 30 idiomas y 97 pares exactos idioma/variante con muestras.
- Límite de muestreo fijado en 128 por locale.
- Evaluación reservada: 5.000 muestras; cross-entropy 4,2518; perplejidad 70,23299; precisión de siguiente carácter 12,08%; 218 objetivos UNK.
- Macro por idioma: cross-entropy 4,3498; perplejidad 152,2650; precisión 10,08%.
- Macro por variante: cross-entropy 4,2208; perplejidad 130,2304; precisión 11,57%.
- El checkpoint sigue siendo experimental y `productionEligible=false`.

**Corrección importante de auditoría:** el número de documentos admitidos no demostraba qué procedencias llegaron a las muestras de gradiente. La selección anterior recorría primero los escritos originales y podía agotar la cuota de un locale antes de tomar Tatoeba. Por ello, no debe afirmarse que los 86.954 documentos Tatoeba contribuyeron efectivamente al ajuste de pesos en esa ejecución. Se corrigió el muestreador para intercalar fuentes dentro de cada idioma/variante y el informe ahora publica muestras por fuente, locale y par locale-fuente. Solo el siguiente entrenamiento con ese recibo permitirá certificar el uso efectivo de cada corpus.

Estos números pertenecen a la ejecución y configuración anteriores; no son una comparación controlada contra el nuevo candidato de test ni una prueba de comprensión narrativa.

## Resultado de adquisición y entrenamiento narrativo supervisado

El mismo workflow generó 2.465 ejemplos externos de 33 obras Wikisource, todos train-only, distribuidos entre tareas de personaje, memoria, evento, diálogo, referencia, temporalidad, causalidad y coherencia. El entrenador consumió 6.151 ejemplos (6.121 originales + 30 ventanas de evidencia débil), con 1.496 ejemplos de calibración y 10.368 de evaluación.

La cobertura declarada del corpus original DATA-77 alcanza 30/30 idiomas y 97/97 tags. La cobertura exacta de los ejemplos externos Wikisource fue 30/97 tags (30,93%): cubre las 30 lenguas base, pero no demuestra datos externos diferenciados para todas las variantes regionales.

La evaluación no es gold humano y no habilita producción. Hay señales de desbalance de etiquetas: algunas tareas presentan recall muy bajo para la clase positiva (por ejemplo, memoria 0; causalidad 0,086; evento 0,142). No se deben interpretar las exactitudes globales como comprensión real.

## Prioridades derivadas de los datos

1. Ampliar fuentes externas autorizadas para las lenguas y variantes con menos material. En este recibo, los volúmenes más bajos incluyen persa (19 documentos Tatoeba), tamil (17), italiano (42), portugués (35), chino (42) y griego (45) en la distribución total por idioma de esta mezcla.
2. Ampliar las fuentes más allá de Tatoeba/Wikisource y mantener evidencia de licencia, procedencia y SHA-256.
3. Equilibrar por locale y también por fuente dentro de cada locale, para evitar que los idiomas con millones de caracteres dominen los gradientes.
4. Medir macro métricas y mínimos por idioma/variante; no aceptar una mejora global si degrada lenguas minoritarias.
5. Mejorar recall de etiquetas positivas en tareas narrativas mediante mejor muestreo/etiquetado débil y pruebas separadas; no convertir estas métricas en claims de comprensión.

## Estado

- Adquisición y derechos de corpus externos: ejecutado correctamente en el run citado.
- Entrenamiento real con corpus externos: ejecutado correctamente.
- Muestreo equilibrado por locale: aplicado en el LM autoregresivo.
- Tokenizador subléxico byte-fallback: implementado e integrado en el pipeline de entrenamiento; requiere ejecución completa del workflow actualizado para consolidar métricas.
- Comparación generalización de todos los candidatos en test: añadida al entrenador; ejecución actual pendiente.
- Transformer: no se modifica en este avance porque un commit de otro colaborador revirtió expresamente la creación accidental de su archivo en la rama por defecto. Se respeta ese cambio para no interferir; requiere coordinación antes de reintroducir la comparación.


## Corrección de muestreo por procedencia (10-12-2026)

La auditoría del constructor de muestras encontró que, dentro de cada locale, los ejemplos se agregaban en orden de fuente y el límite se aplicaba antes de equilibrar fuentes. La cuota podía quedar cubierta por DATA-77 original antes de que Tatoeba llegara a aportar muestras. Esto no afectaba el recibo de derechos ni la disponibilidad del corpus, pero sí la afirmación de entrenamiento efectivo.

Se corrigió `makeSamples` para intercalar de forma determinista las fuentes dentro de cada locale antes de aplicar el techo por locale. Se añadieron métricas agregadas `trainingSamplesBySource`, `trainingSamplesByLocale` y `trainingSamplesByLocaleAndSource`, sin publicar textos. Una prueba sintética exige reparto 10/10 entre dos fuentes dentro del mismo locale. La nueva ejecución debe confirmar que Tatoeba y Wikisource aparecen en las muestras seleccionadas.
