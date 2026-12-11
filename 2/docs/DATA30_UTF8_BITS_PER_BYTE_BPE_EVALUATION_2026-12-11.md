# DATA-30 — evaluación de candidatos BPE y Transformer en bits por byte UTF-8

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación y pruebas añadidas; validación CI pendiente.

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
