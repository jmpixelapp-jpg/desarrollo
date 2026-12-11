# DATA-30 — evaluación de candidatos BPE y Transformer en bits por byte UTF-8

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** métricas UTF-8 validadas por CI; nueva corrección de equilibrio por idioma añadida y pendiente de CI.

## Problema corregido

El modelo autoregresivo de caracteres ya informaba `targetUtf8Bytes` y `bitsPerByte`, pero los candidatos neuronales BPE-MLP y Transformer solo informaban pérdida por token y perplejidad. Esas métricas dependen de la segmentación y no permiten comparar directamente vocabularios de caracteres y subpalabras.

## Cambio implementado

`scripts/neural-subword-language-model.mjs` ahora conserva, para cada token objetivo evaluado, su longitud UTF-8 decodificada:

- Los tokens de fallback `b:XX` aportan exactamente un byte.
- Los tokens de carácter y las fusiones BPE aportan los bytes UTF-8 de su superficie decodificada.
- BOS/UNK/EOS especiales no añaden bytes; EOS sigue puntuándose en la pérdida del modelo, pero no en el denominador de texto.
- BPE-MLP y Transformer reportan `targetUtf8Bytes` y `bitsPerByte`, además de cross-entropy, perplejidad y exactitud siguiente token.

La fórmula es:

`bitsPerByte = NLL total en nats / (ln(2) × bytes UTF-8 objetivo)`

El resumen macro del entrenador incluye la media de bits por byte y el número de idiomas/variantes con esa métrica disponible. Los resultados detallados siguen agrupándose por los 30 idiomas y 97 tags.

## Pruebas añadidas

`tests/neural-subword-language-model.test.mjs` comprueba:
1. Que ambos candidatos entreguen métricas finitas de bits por byte.
2. Que una evaluación japonesa con emoji no visto —codificado mediante fallback UTF-8— contabilice exactamente los bytes del texto objetivo cuando se evalúan todos sus tokens.

Estas pruebas verifican la contabilidad, no una mejora de calidad. La comparación entre arquitecturas requiere los mismos documentos, particiones y posiciones de evaluación; la normalización por bytes no corrige por sí sola diferencias de muestreo.

## Datos externos y límites

Los pipelines DATA-30 admiten fuentes auxiliares licenciadas con sus manifiestos y verificaciones de release/derechos. El entrenamiento externo histórico documentado en `DATA30_ESTADO_ENTRENAMIENTO_2026-12-10.md` ya acreditó el uso efectivo de Tatoeba CC0 y Wikisource en una ejecución anterior. Este cambio no descarga corpus ni declara una nueva ejecución externa: tras validar el código, el workflow externo debe repetirse y registrar las muestras efectivamente utilizadas por fuente, idioma y variante.

No se cambia el baseline de caracteres, el corpus original, las licencias, las particiones ni el selector de checkpoint. Ningún candidato se promueve a producción por añadir esta métrica.

## Próxima validación

- Ejecutar CI de carpeta 2 y confirmar el smoke de entrenamiento/score.
- Repetir adquisición y entrenamiento privado con los corpus externos autorizados.
- Comparar `bitsPerByte` por idioma y variante contra el modelo de caracteres sobre los mismos textos retenidos.
- Conservar la referencia como ganadora salvo mejora macro y ausencia de regresiones relevantes por locale.


## Corrección tras primera CI — fixture de entrenamiento insuficiente

La primera ejecución de integración confirmó que el smoke DATA-77 y las compilaciones pasaban, pero la suite completa de Área 2 encontró que la prueba nueva generaba menos de 100 muestras: la frase repetida se comprimía demasiado con 40 fusiones BPE. Se limitó el fixture a ocho fusiones, manteniendo subpalabras reales y el fallback de bytes, para no confundir compresión sintética excesiva con un defecto del modelo. La corrección es solo de la prueba; no cambia los límites del tokenizador ni la configuración de entrenamiento real. **La suite debe repetirse antes de aceptar la corrección.**


## Corrección de equilibrio del presupuesto neuronal por idioma

### Problema medido antes del cambio

La distribución real del smoke DATA-77-only anterior asignaba entre **64 y 148 muestras por idioma base**, una relación de **2,31×**. La cuota independiente por variante protegía cada tag de una dominancia global, pero sumaba más gradientes a los idiomas que tienen más tags regionales.

### Nueva política de selección

El muestreador de BPE-MLP y Transformer ahora ejecuta tres niveles deterministas:

1. Intercala fuentes dentro de cada par exacto idioma-variante.
2. Intercala los pares exactos disponibles dentro de cada idioma base.
3. Calcula una cuota común como el mínimo entre el límite configurado de **256 muestras por idioma**, el presupuesto global dividido entre 30 idiomas y la disponibilidad real del idioma con menos muestras. Así todos reciben el mismo número sin duplicar ejemplos; cuando se amplíen las fuentes y suba el mínimo disponible, el presupuesto crecerá automáticamente.

No se duplica texto, no se infieren variantes y no se relaja la procedencia de las fuentes. El informe registra `samplesByLanguage`, `samplesByLocale`, `samplesBySource` y `samplesByLocaleAndSource`; la compuerta exige 30 idiomas, 97 tags con muestras y el mismo presupuesto/distribución para MLP y Transformer.

### Prueba de regresión

La nueva prueba usa un fixture controlado donde inglés tiene cuatro variantes y español solo dos, con dos fuentes por variante. Exige 50 muestras para cada idioma y diferencia máxima de una muestra entre fuentes dentro de cada locale. Esto verifica que el número de tags no aumente por sí solo el presupuesto agregado del idioma.

**Presupuesto observado anteriormente:** el mínimo disponible era 64 muestras por idioma; el nuevo algoritmo debe producir 64 × 30 = 1.920 muestras en ese snapshot. Es un equilibrio sin reemplazo, no un aumento artificial de datos. **Estado:** implementación y prueba añadidas; CI del nuevo algoritmo pendiente. No se cambia el modelo de referencia de caracteres.

### Evidencia CI ya completada antes de este ajuste de equilibrio

- Smoke DATA-30 #48740604326: success para entrenamiento de referencia, BPE-MLP y Transformer; la generación de la referencia se verificó en 30 idiomas.
- Área 2→3 #48740604443: Área 2 1.446/1.446, Área 3 3.060/3.060 e integración real 19/19, todo success.
- COMPRENSIÓN-30 neural multitask #48740604363: success.

La ejecución fue **DATA-77-only**: ambos candidatos BPE recibieron 2.364 muestras originales de los 457 documentos disponibles; no recibió Tatoeba ni Wikisource. Las métricas UTF-8 calculadas en esa ejecución son válidas para aquella distribución anterior, pero no deben atribuirse al nuevo techo de 64 muestras/idioma.

### Entrenamiento externo autorizado

El registro histórico DATA-30 documenta adquisiciones y entrenamientos anteriores con Tatoeba CC0 y Wikisource con revisión de derechos por obra. Esta iteración todavía no ha repetido la adquisición/actualización externa con el muestreador nuevo. Tras la validación de este cambio debe repetirse el workflow externo en un entorno conectado, verificando muestras reales por fuente, idioma y variante. Los textos y checkpoints privados deben permanecer fuera de Git y eliminarse tras publicar únicamente métricas agregadas.


## Corrección de fixtures tras la suite de equilibrio

La primera suite con el algoritmo jerárquico encontró dos tests antiguos que solo aportaban textos cortos de chino/coreano (y repetían muy poco los textos inglés/español). Al distribuir el presupuesto por igual entre cuatro idiomas, cada lengua de esos fixtures aportó menos de las 100 muestras mínimas que requiere el entrenador. La ejecución DATA-77 real, en cambio, sí produjo 64 muestras por cada uno de los 30 idiomas y cobertura positiva en los 97 tags.

La corrección amplía únicamente la longitud de los textos sintéticos de prueba para que cada idioma del fixture disponga de contextos suficientes. No reduce la cuota igualitaria, no duplica muestras y no cambia los corpus ni los parámetros del entrenamiento real. La nueva suite debe confirmar el arreglo.


### Segunda corrección de fixture — límite de fusiones subléxicas

El segundo CI mostró que alargar los textos no bastaba: el tokenizador del fixture con 40 operaciones BPE podía fusionar repeticiones enteras y volver a dejar menos de 100 contextos. La solución es bajar a ocho fusiones en las dos pruebas pequeñas de BPE/Transformer, siguiendo el mismo límite utilizado por la prueba Unicode. La producción conserva su vocabulario/merge budget habitual; solo se evita que los fixtures artificiales compriman la señal de prueba hasta hacerla insuficiente. La prueba de muestreo equilibrado, que contiene varias obras/fuentes por variante, conserva su presupuesto de 40 fusiones. Esta iteración debe repetirse en CI.
