# DATA-30 — corrección de sesgo de escritura y evidencia de entrenamiento externo

**Fecha:** 2026-12-10  
**Ámbito:** exclusivamente `2/`  
**Objetivo:** reducir la dependencia del respaldo de bytes en escrituras no latinas y dejar trazabilidad de una ejecución real con corpus externos autorizados.

## Evidencia real previa a esta corrección

Ejecución de entrenamiento externo completada: [GitHub Actions 48448988202](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48448988202).

La ejecución completó adquisición, validación de derechos, preparación privada, entrenamiento, evaluación y eliminación de artefactos privados.

| Fuente / métrica | Resultado |
|---|---:|
| Tatoeba CC0-1.0 fijado 2026-12-08 | 86.954 frases / 20 idiomas |
| Wikisource con revisión por obra | 35 páginas / 33 obras / 30 idiomas base |
| Ejemplos externos Wikisource para supervisión débil | 2.465 |
| Documentos únicos Wikisource | 1.436 |
| Documentos originales DATA-30 incorporados | 457 |
| Muestras usadas por el LM | 10.023 |
| Cobertura del conjunto de entrenamiento | 30 idiomas / 97 variantes |
| Evaluación retenida | 5.000 muestras |
| Cross-entropy retenida | 4,1957 |
| Perplejidad retenida | 66,40 |
| Exactitud siguiente carácter | 18,84 % |
| Macro exactitud por idioma | 17,53 % |
| Macro exactitud por variante | 19,20 % |

La métrica de generación confirma ejecución del mecanismo, no calidad lingüística. La evaluación narrativa externa usa etiquetas débiles, no gold humano. No se afirma comprensión ni preparación para producción.

## Problema cuantificado del tokenizador anterior

En la misma ejecución, el tokenizador de 2.048 entradas tuvo cero fallos de round-trip, pero un uso elevado del respaldo UTF-8 en escrituras CJK:

| Idioma | Caracteres retenidos | Tasa de tokens de respaldo byte |
|---|---:|---:|
| Chino | 16.088 | 60,52 % |
| Japonés | 3.048 | 37,33 % |
| Coreano | 6.617 | 36,78 % |

Esto significa que el texto se conserva sin pérdida, pero demasiados caracteres de esas escrituras no tienen una entrada directa en el vocabulario. El problema no es de integridad; es de eficiencia y representación subléxica.

## Corrección implementada

Se cambió la asignación de caracteres directos a un presupuesto estratificado por grupos Unicode aproximados:
- 55 % para escrituras no latinas.
- 35 % para caracteres latinos.
- 10 % para caracteres comunes/heredados, incluidos espacios y puntuación.

Las cuotas no utilizadas se rellenan con los caracteres restantes de mayor puntuación normalizada. Las fusiones BPE mantienen el voto normalizado por idioma base. Se conserva el respaldo de 256 bytes y el round-trip sin pérdida.

El informe ahora expone:
- `tokenizerBudgetPolicy`;
- `characterAllocationByScript`;
- `subwordTokenizer.training.characterAllocationByScript`.

La clasificación es deliberadamente conservadora y aproximada por rangos Unicode; no equivale a un analizador lingüístico completo de grafemas ni de escrituras. La nueva política es experimental hasta que la evaluación retenida muestre una reducción real del byte fallback sin regresiones importantes en otras escrituras.

## Commits de esta iteración

- `699ead1b4b1792cf863c0731088cab1fe161b389` — reservar capacidad del vocabulario entre escrituras.
- `a4b0d35aacf089d133a374b3e2492bcbfa3cb89b` — pruebas de asignación por grupo Unicode y round-trip.
- `97864d3364c8c414b95491bf4f9ed9ca634d0812` — incluir la asignación por escritura en el informe del entrenamiento.

## Validación y límites

- [x] Entrenamiento real previo con Tatoeba CC0 y Wikisource revisado por obra.
- [x] 30 idiomas y 97 variantes en las particiones del LM.
- [x] Evidencia previa de perplejidad, cross-entropy y exactitud retenidas.
- [x] Cambio de asignación por escritura y prueba automatizada añadida.
- [ ] La nueva asignación debe superar pruebas unitarias e integración CI.
- [ ] Repetir el entrenamiento con la misma semilla, particiones y configuración para comparar tasas de byte fallback por idioma/variante.
- [ ] Confirmar que el nuevo tokenizador mejora CJK sin empeorar de forma inaceptable los otros 27 idiomas.
- [ ] El LM autoregresivo sigue aprendiendo puntos de código, no IDs BPE: el tokenizador se entrena y evalúa, pero aún no está integrado como entrada del optimizador neuronal.
- [ ] No existe todavía un Transformer pequeño conectado al mismo protocolo de evaluación.

## Próximos pasos inmediatos

1. Completar CI y el smoke training activado por el cambio del script de entrenamiento.
2. Comparar las métricas de byte fallback antes/después por idioma y variante; revertir la política si no mejora.
3. Integrar un candidato de LM subléxico separado que aprenda IDs del tokenizador; no sustituir el baseline.
4. Implementar el Transformer experimental pequeño en paralelo, con la misma división train/calibration/test.
5. Mantener los corpus externos en train-only y conservar licencia, procedencia, versión y hashes; no contar candidatos sin derechos verificados como corpus admitido.


## Comparación controlada de la política v2 y diagnóstico de la siguiente iteración

La ejecución [DATA-30 smoke 48461348761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48461348761) terminó con `success`: entrenó ambos candidatos, evaluó calibración/test en 30 idiomas y 97 variantes, verificó generación y eliminó los artefactos privados.

Como el workflow DATA-77-only usa exactamente los mismos 457 documentos y 10.023 muestras que el smoke anterior, se pudo comparar el tokenizador sin mezclar fuentes adicionales:

| Idioma | Byte fallback v0.1 | Byte fallback v0.2 |
|---|---:|---:|
| Chino | 48,42 % | 44,00 % |
| Japonés | 26,43 % | 23,28 % |
| Coreano | 16,84 % | 25,68 % |
| Tailandés | 0,21 % | 0,92 % |
| Bengalí | 0,47 % | 0,86 % |
| Tamil | 0,20 % | 0,31 % |

La política v2 mejoró chino y japonés, pero empeoró coreano y algunos idiomas de menor volumen. No se acepta como solución final. El resultado motivó v3, que reserva presupuestos separados para Han, kana, hangul, otras escrituras, latín y caracteres comunes. El smoke de v2 también confirmó que las métricas del LM no cambiaron: cross-entropy 4,4164, perplejidad 82,80 y exactitud 12,28 %, idénticas al baseline porque el optimizador aún aprende caracteres y no IDs BPE.

**Estado de v3:** código y pruebas actualizados; nueva ejecución de CI/smoke pendiente. No se declara mejora hasta comparar sus tasas por idioma con la tabla anterior.


## Incidencia de CI en v3 y corrección

El primer smoke de la política v3 detectó un error de sintaxis: la variable `selectedByScript` quedó declarada dos veces al sustituir el reparto general por cuotas separadas Han/kana/Hangul. Se eliminó la declaración obsoleta y se elevó la versión del tokenizador a `0.3.0-experimental`. El informe ahora también publica `tokenizerVersion` en el nivel superior para facilitar auditorías.

La ejecución fallida se conserva como evidencia del defecto; no se oculta ni se cuenta como prueba aprobada. El siguiente smoke, activado por el cambio del script de entrenamiento, debe validar el arreglo y medir v3 con las mismas particiones DATA-77.


## Resultado de v3 — smoke DATA-77-only aprobado

La ejecución [48461636785](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48461636785) terminó con `success`: ambos candidatos autoregresivos se entrenaron, calibración/test cubrieron los 30 idiomas y 97 variantes, se verificó generación y se eliminaron los artefactos privados.

| Idioma | Byte fallback v0.1 | Byte fallback v0.3 |
|---|---:|---:|
| Chino | 48,42 % | 44,00 % |
| Japonés | 26,43 % | 23,28 % |
| Coreano | 16,84 % | 27,51 % |
| Tailandés | 0,21 % | 0,21 % |
| Bengalí | 0,47 % | 0,47 % |
| Tamil | 0,20 % | 0,18 % |

La política v3 mantiene mejora parcial en chino y japonés, pero coreano empeora respecto al baseline de tokenizador. No se aprueba como mejora global ni se debe conservar como política final sin una iteración adicional para Hangul.

La asignación observada de caracteres directos fue: Han 686, kana 65, Hangul 187, otras escrituras 411, latín 151 y comunes/heredados 33. Las cuotas son objetivos máximos: los grupos con menos caracteres observados dejan capacidad libre que se rellena desde el ranking global. El corpus de entrenamiento original es insuficiente para cubrir todos los caracteres que aparecen en test coreano.

Las métricas del LM DATA-77-only permanecieron idénticas a las ejecuciones con tokenizador v0.1/v0.2: cross-entropy 4,4164, perplejidad 82,80, exactitud 12,28 %. Esto confirma que el tokenizador aún no afecta al optimizador del modelo. El entrenamiento con Tatoeba/Wikisource debe compararse por separado porque usa fuentes y volúmenes distintos.

## Cuotas de alfabeto por sistema de escritura activo (17-12-2026)

La selección del alfabeto BPE ya no agrupa todos los sistemas no CJK en una única cuota `other-script`. El clasificador distingue cirílico, griego, hebreo, árabe, devanagari, bengalí, tamil, tailandés y otros bloques índicos, además de los grupos existentes para latino, han, kana, hangul y caracteres comunes. La reserva del 30% antes asignada al grupo no latino restante se reparte entre los subgrupos efectivamente presentes en el corpus de tokenizer; así un alfabeto con más documentos o caracteres no consume toda la reserva compartida. Las cuotas no utilizadas se redistribuyen de forma determinista y el recibo `characterAllocationByScript` expone los conteos por grupo.

Se añadió una prueba de estrés con un corpus latino muy largo y nueve escrituras de menor recurso; exige que cada escritura activa obtenga tokens directos y que el recuento del recibo coincida con el vocabulario seleccionado. La estrategia queda identificada como `per-language-normalized-bpe-pairs-with-active-script-stratified-character-budget-v4`. El relleno de cuotas se mantiene lineal respecto al presupuesto del alfabeto.

Este cambio mejora la cobertura de caracteres directos y reduce dependencia del fallback UTF-8 para escrituras representadas en el entrenamiento del tokenizer. No crea datos ausentes, no demuestra comprensión y no sustituye la evaluación de calidad por idioma/variante.


## Diagnóstico cuantitativo de byte fallback por idioma y variante (17-12-2026)

El entrenamiento nativo ahora emite `tokenizerEncodingCoverage` a partir de los mismos IDs BPE ya codificados que consume el optimizador. El recibo agregado incluye:

- total de documentos, tokens y bytes UTF-8;
- cantidad de tokens de respaldo `b:xx` y bytes representados por ese respaldo;
- tasa de fallback sobre tokens y tasa de fallback sobre bytes;
- los mismos contadores agrupados por idioma base y por tag exacto de variante.

La medición reutiliza el cache codificado y valida su huella, metadatos, longitudes UTF-8 y reconstrucción exacta antes de calcular. No publica texto fuente ni IDs de documentos. Esto permite comparar la política de tokenización entre ejecuciones y detectar si una mejora media oculta regresiones en idiomas o variantes concretos. Los contadores son diagnóstico de representación, no una métrica de comprensión o calidad lingüística.


### Separación entre entrenamiento y texto retenido

El informe distingue ahora `tokenizerEncodingCoverage` (documentos que el optimizador realmente consume) de `tokenizerHeldOutEncodingCoverage` (partición propia reservada para evaluación). Ambas incluyen totales y desglose por idioma/tag. Esta segunda medición permite detectar caracteres no observados en el vocabulario de entrenamiento sin contaminar el entrenamiento ni reutilizar los documentos de evaluación para ajustar el tokenizador. Un fallback alto indica una limitación de cobertura de representación; por sí solo no prueba ni refuta comprensión.

### Conteo de objetivos desconocidos en la evaluación Transformer

La evaluación del Transformer ahora cuenta los objetivos cuyo ID corresponde al token desconocido (ID 1), igual que la evaluación MLP. Antes, el recibo Transformer informaba siempre cero, aunque hubiera objetivos desconocidos, lo que podía ocultar una limitación de representación en las métricas por idioma o variante. El campo `unknownTargets` ahora se calcula desde las muestras realmente puntuadas. Este contador complementa —no sustituye— las tasas de byte fallback del tokenizador.

### Profundidad explícita de las evaluaciones agrupadas (17-12-2026)

Los recibos de evaluación MLP y Transformer agrupados por idioma o variante ahora incluyen, junto a las métricas predictivas, `documents`, `samplesPerDocument` y `sampleLimit`. Así se puede distinguir un resultado con muchas muestras de un resultado aparentemente alto obtenido desde muy pocos documentos, y auditar el límite configurado por grupo. `samplesPerDocument` es un promedio del grupo, no implica que todos sus documentos aporten exactamente el mismo número de objetivos. El sobre pareado MLP/Transformer valida que esos campos existan, que `samplesPerDocument` concilie con `samples / documents`, y que las claves y el número de documentos de cada grupo coincidan exactamente con los idiomas/tags del split retenido identificado por hash; las pruebas rechazan recibos ausentes, inconsistentes o asignados a etiquetas que no pertenecen al test. Los grupos siguen evaluándose exclusivamente con los documentos que recibe la función; estos campos no amplían el corpus ni demuestran generalización por sí solos.

### Aislamiento de contenido entre entrenamiento y test (17-12-2026)

El informe pareado BPE ahora comprueba el aislamiento real del feed antes de aceptar las métricas: los IDs de documentos de entrenamiento deben ser disjuntos de los IDs del split retenido; además, los textos se comparan mediante SHA-256 después de normalización Unicode NFC para rechazar contenido idéntico aunque use representaciones canónicas distintas. También se rechazan textos normalizados duplicados dentro del feed de entrenamiento. La comparación no intenta detectar paráfrasis ni duplicados aproximados; esos requieren una auditoría específica de near-duplicates y no deben confundirse con esta comprobación exacta. Esta barrera reduce el riesgo de que una métrica retenida esté contaminada por reutilización de documentos o texto, pero no demuestra independencia de autor, obra o fuente cuando existen versiones o fragmentos relacionados.

### Comparación normalizada de contenido en los splits nativos (17-12-2026)

El sobre pareado BPE aplica ahora la misma familia de normalización usada por la auditoría de escritos originales para comparar duplicados exactos: Unicode NFKC, conversión a minúsculas, normalización de saltos de línea y colapso de espacios. El hash SHA-256 se calcula sobre ese texto de comparación, sin modificar ni publicar el texto original. Se rechazan textos vacíos tras normalización, colisiones normalizadas entre entrenamiento y test, duplicados normalizados dentro del feed de entrenamiento y duplicados normalizados dentro del propio test. Esto amplía la detección respecto de NFC: cubre equivalencias de compatibilidad, mayúsculas/minúsculas y diferencias de espacios. No detecta paráfrasis, fragmentos solapados, traducciones ni relaciones entre obras derivadas; tampoco prueba independencia de autoría o procedencia. Los informes siguen describiendo un control de duplicados exactos normalizados, no una auditoría completa de contaminación semántica.
