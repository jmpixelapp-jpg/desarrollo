# DATA-30 — preservación exacta de BOM en el fallback UTF-8 BPE

**Fecha:** 18 de diciembre de 2026  
**Área:** `2/` — entrenador neuronal DATA-30  
**Estado:** corrección implementada; validación de CI y reentrenamiento en curso al registrar esta nota.

## Incidente observado

La ejecución de entrenamiento [50345614430](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50345614430) ejecutó el entrenador real en Node.js 22 y falló antes de completar los optimizadores:

```text
TypeError: El cache BPE no corresponde al documento train original
(posición 1296; validaciones fallidas: reconstruccion-texto).
```

El fallo se produjo en la validación de ida y vuelta de los documentos ya codificados, antes de que el entrenador pudiera acreditar el consumo completo de las muestras, producir el informe final o publicar checkpoints de esa ejecución. Por tanto, no se contabiliza como entrenamiento completado.

## Hipótesis técnica y corrección

El decodificador agrupaba los tokens de fallback UTF-8 y los convertía mediante `TextDecoder("utf-8", { fatal: false })`. Por defecto, TextDecoder puede consumir un BOM inicial del segmento decodificado en vez de devolver U+FEFF como carácter. Eso rompe la igualdad exacta exigida por el validador, aunque el resto de bytes se haya codificado correctamente.

Se cambió el decodificador a:

```js
new TextDecoder("utf-8", { fatal: false, ignoreBOM: true })
```

Con `ignoreBOM: true`, el BOM se conserva como contenido y no se descarta. El cambio no normaliza, elimina ni altera el texto fuente; mantiene la exigencia de reconstrucción exacta.

## Regresión añadida

Se añadió una prueba de tokenizador que fuerza el fallback de bytes y verifica reconstrucción exacta cuando U+FEFF aparece:
- al inicio del documento;
- en posiciones interiores, incluso más de una vez.

Archivos modificados:
- `2/scripts/multilingual-subword-tokenizer.mjs`
- `2/tests/multilingual-subword-tokenizer.test.mjs`

Commits:
- Corrección: [c2ff6c2](https://github.com/jmpixelapp-jpg/desarrollo/commit/c2ff6c2f48147ff696136e3a7bc76952019ef4c8)
- Prueba de regresión: [ce68ee0](https://github.com/jmpixelapp-jpg/desarrollo/commit/ce68ee0d1ffe2deb00596fe9ae0d6ae7129f0fd3)

## Validación pendiente

Se iniciaron ejecuciones de GitHub Actions sobre ambos commits:
- [Entrenamiento de corrección](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346576902), commit `c2ff6c2`.
- [Entrenamiento con prueba de regresión](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346589648), commit `ce68ee0`.
- [Integración de Área 2/3 y suite de Área 2](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346589339), commit `ce68ee0`.

Al momento de escribir esta nota, los jobs seguían en ejecución; no se atribuyen resultados, métricas ni checkpoints a esas ejecuciones hasta comprobar sus conclusiones, logs y artefactos.

## Baseline previo conservado

La ejecución exitosa anterior [50345543292](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50345543292) entrenó 8 épocas con el corpus original del proyecto (1.940 documentos; 1.164 train, 194 validation y 582 test), sin IndicCorpV2 externo. Registró 5.120 muestras por modelo. En test:
- MLP: perplexity 185,84896; bits/byte 4,08590; precisión siguiente token 13,8283%.
- Transformer: perplexity 522,10689; bits/byte 4,89366; precisión siguiente token 11,9782%.

Ese baseline no es comparable como prueba causal del cambio BOM porque utilizó otra composición de entrenamiento (IndicCorpV2 desactivado). Se conserva como referencia histórica, no se reemplaza.

## Siguiente criterio de aceptación

1. La prueba BOM del tokenizador y la suite de Área 2 deben pasar.
2. El entrenamiento con IndicCorpV2 debe terminar con recibos positivos de muestras del optimizador, informe íntegro, evaluación validation/test independiente y checkpoints.
3. Deben verificarse artefactos y métricas por 30 idiomas y 97 variantes.
4. Comparar con el baseline solo cuando la huella del conjunto held-out y la arquitectura sean idénticas; registrar por separado el efecto de añadir datos externos.
5. No declarar comprensión narrativa por pérdida/perplexity o generación smoke-test.
