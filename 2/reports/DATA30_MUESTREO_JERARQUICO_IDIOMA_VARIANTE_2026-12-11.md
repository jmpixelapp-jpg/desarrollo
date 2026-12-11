# DATA-30 — muestreo jerárquico por idioma, variante, fuente y documento (2026-12-11)

## Problema comprobado

El muestreador anterior recorría todas las etiquetas exactas de variante mediante round-robin global. Esto distribuía de forma relativamente uniforme por etiqueta, pero no por idioma base: un idioma que declaraba más variantes podía recibir más muestras totales que otro con menos variantes. La cuota de fuente se equilibraba dentro de la etiqueta, pero varios documentos de una misma fuente podían consumir muestras consecutivas antes de que participaran los demás documentos.

El problema afecta a la distribución del presupuesto de optimización; no demuestra por sí solo una mejora o regresión de calidad lingüística. La cobertura de etiquetas tampoco equivale a que cada variante disponga de un corpus regional independiente.

## Corrección aplicada en esta rama

Los tres entrenadores —modelo autoregresivo de caracteres, BPE-MLP y Transformer BPE— usan ahora una jerarquía determinista:

1. **Idioma base:** cuota máxima igual, derivada de `ceil(maxSamples / número de idiomas presentes)`. Una lengua con datos insuficientes no transfiere automáticamente su cuota a una lengua sobrerrepresentada.
2. **Variante exacta:** round-robin entre variantes del mismo idioma; no se infiere una variante desde la etiqueta base.
3. **Fuente:** round-robin dentro de cada variante, conservando `sourceId`.
4. **Documento:** round-robin dentro de cada fuente para evitar que una obra larga consuma por adelantado el presupuesto.
5. **Límite de variante:** se mantiene `perLocaleSampleLimit` como techo; el presupuesto total no supera `maxSamples`.

La selección y el orden son deterministas. Los objetivos EOS, las particiones train/calibration/test y los validadores de licencia/procedencia no se alteran.

## Evidencia y diagnóstico

El workflow DATA-30 autoregresivo más reciente inspeccionado (run [48717559867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48717559867)) entrenó el modelo de referencia con 457 escritos DATA-77 originales y evaluó 5.000 objetivos retenidos, con 30 idiomas y 97 etiquetas. El resultado agregado fue cross-entropy 4,2438, perplejidad 69,6742, precisión de siguiente carácter 16,18 % y 3,6807 bits por byte UTF-8. Es un baseline experimental; no es evidencia de comprensión ni de mejora sobre corpus externos.

En ese mismo smoke, el candidato de tercera época fue rechazado por su calibración. La comparación BPE-MLP/Transformer mantuvo BPE-MLP como candidato experimental y rechazó la robustez del Transformer: 3/97 variantes superaron el umbral de regresión por variante, con una regresión máxima aproximada de 0,5149. Ambos permanecen fuera de producción.

## Cambios incluidos

- `scripts/neural-character-language-model.mjs`: muestreo jerárquico y estadísticas `samplesByLanguage` / `perLanguageSampleQuota`.
- `scripts/neural-subword-language-model.mjs`: la misma jerarquía compartida por BPE-MLP y Transformer; estadísticas por idioma base.
- `scripts/train-neural-character-language-model.mjs`: informa cuotas por idioma y exige que ambas variantes BPE/Transformer tengan la misma distribución lingüística, cobertura positiva en 30 idiomas y cumplimiento de la cuota.
- Pruebas adversariales con dos idiomas y número muy diferente de variantes, fuentes y documentos; verifican igualdad del presupuesto por idioma, reparto por variante, fuente y documento.
- El baseline de caracteres no se elimina; no se promueve ningún checkpoint por esta modificación.

## Fuentes externas y separación de datos

La corrección es independiente de la fuente de entrenamiento. Los corpus externos pueden alimentar únicamente el split train cuando la fuente, release, obra, transcripción y licencia concreta están aprobados y fijados en el manifiesto correspondiente. Sus textos permanecen separados de los escritos originales del proyecto, de los datos de calibración y del test. No se usan claves API obligatorias ni se publica texto fuente en los informes.

## Validación pendiente

El cambio y las pruebas se han preparado en una rama separada. La aprobación de los tests unitarios, el typecheck, la integración y el entrenamiento real con los corpus externos debe confirmarse en los workflows de esta rama antes de afirmar que la corrección está validada o que mejoró las métricas. No se fusiona automáticamente.

## Siguiente paso

Ejecutar las pruebas completas; después repetir el entrenamiento con el mismo corpus, seed, vocabulario, contexto, épocas y presupuesto global. Comparar distribución efectiva por idioma/variante/fuente/documento, calibración y test retenido, además de cross-entropy, perplejidad, precisión y bits por byte. En paralelo, continuar adquiriendo/preparando corpus autorizados para idiomas de baja cobertura y mantener separadas las evaluaciones de comprensión narrativa.
