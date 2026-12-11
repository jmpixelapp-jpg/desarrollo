# DATA-30 — muestreo BPE equilibrado y evaluación UTF-8

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** suite de Área 2 y entrenamiento smoke validados; integración contractual global y entrenamiento externo completo pendientes.

## Problema

El muestreador BPE anterior intercalaba las fuentes dentro de cada par idioma-variante y aplicaba un límite a cada locale. No limitaba el presupuesto agregado por idioma base. Como consecuencia, los idiomas con más etiquetas regionales podían aportar más actualizaciones al optimizador, aunque el proyecto exige cobertura equilibrada de los 30 idiomas.

Además, BPE-MLP y Transformer informaban pérdida por token. La perplejidad y la entropía por token no se pueden comparar directamente entre tokenizadores con segmentaciones diferentes.

## Cambios de entrenamiento

1. Se conserva la alternancia determinista de fuentes dentro de cada variante exacta.
2. Se intercalan las variantes de cada idioma base.
3. Se aplica un presupuesto común por idioma: el menor entre el límite por idioma, el presupuesto global dividido entre los 30 idiomas y la disponibilidad real del idioma con menos muestras. No se duplican ejemplos ni se inventan etiquetas.
4. Se registran las muestras efectivamente seleccionadas por idioma, fuente, variante y combinación fuente-variante.
5. La comparación BPE-MLP/Transformer exige que ambos candidatos hayan consumido la misma distribución, con un presupuesto agregado idéntico para los 30 idiomas y cobertura positiva de los 97 tags.

Este cambio evita que el número de variantes determine por sí solo el peso de un idioma en el gradiente. El número final de muestras puede bajar cuando la disponibilidad de un idioma es menor; esa reducción debe interpretarse como una decisión de equilibrio, no como datos nuevos ni como una mejora automática de calidad.

## Evaluación en bytes

Cada token objetivo mantiene su longitud UTF-8 a partir de su superficie decodificada. Los tokens de fallback `b:XX` aportan un byte cada uno. Los tokens especiales no añaden bytes; EOS sigue formando parte de la pérdida, pero no del denominador de bytes de texto.

La métrica añadida es:

`bitsPerByte = NLL total en nats / (ln(2) × bytes UTF-8 objetivo)`

BPE-MLP y Transformer informan ahora `targetUtf8Bytes` y `bitsPerByte` en evaluación global, por idioma y por variante. Los agregados macro indican cuántos grupos contienen una medición válida.

La normalización por bytes facilita comparar tokenizadores, pero no elimina por sí sola las diferencias en los puntos de evaluación seleccionados. Las comparaciones entre familias de modelos deben utilizar los mismos textos retenidos y declarar claramente la política de muestreo.

## Pruebas añadidas

- Comprobar que BPE-MLP y Transformer cuentan correctamente los bytes UTF-8 de texto multibyte y de caracteres desconocidos que usan fallback por bytes.
- Verificar que dos idiomas con distinto número de variantes reciban el mismo total de muestras BPE.
- Verificar que las fuentes sigan intercaladas dentro de cada variante.
- Repetir las pruebas de entrenamiento/generación existentes con fixtures suficientemente extensos para la cuota por idioma.

Estas pruebas verifican contabilidad y distribución; no prueban por sí solas una mejora de generación o comprensión.

## Criterio de aceptación

El CI debe confirmar compilación, suite de Área 2, cobertura de 30 idiomas y 97 variantes, conciliación de las muestras por fuente/locale y entrenamiento smoke. En la siguiente ejecución externa autorizada se deben registrar las muestras realmente consumidas por fuente e idioma, los bits por byte retenidos y las regresiones por variante.

No se modifica el registro de licencias ni se añade un corpus nuevo. Los candidatos siguen siendo experimentales y no se promueven a producción por incorporar estas métricas.


## Evidencia CI tras implementar el cambio

**Rama:** `area2/data30-balanced-base-language-bpe-utf8-20261211`  
**PR:** [#712](https://github.com/jmpixelapp-jpg/desarrollo/pull/712)

- Workflow de integración Área 2–3: **1.467/1.467 pruebas de Área 2**, **3.060/3.060 de Área 3** y **19/19 de integración**, sin fallos. Las nuevas pruebas BPE de bytes UTF-8 y presupuesto igual por idioma también pasaron.
- Smoke de entrenamiento autoregresivo DATA-30: success. Usó **1.522 documentos propios/suplementarios** y evaluó **5.000 objetivos retenidos**; reportó cross-entropy 3,577159, perplejidad 35,771776, acierto del siguiente carácter 0,1708 y 3,102531 bits por byte UTF-8; generación verificada para 30 idiomas. Este smoke es de corpus propio, **no** es una nueva adquisición externa ni una medición del efecto de este cambio de muestreo BPE. El informe mantiene `productionEligible: false`.
- Workflow de contrato entre las tres áreas: seguía ejecutándose al registrar esta actualización; no se considera aprobado todavía.
- Entrenamiento externo completo de `main` (Tatoeba CC0 + Wikisource) había superado adquisición, derechos, aislamiento privado y preparación train-only, pero la fase neuronal continuaba en ejecución. No se atribuye ninguna muestra a MOT v1.11 hasta que el informe final confirme documentos admitidos y muestras consumidas.

Los resultados smoke corroboran el baseline anterior; no se declaran como una mejora nueva de calidad. La validación de esta rama demuestra que el cambio de muestreo/contabilidad pasa las pruebas, no que por sí solo aumente la calidad generativa.
