# Auditoría de ritmo narrativo y tensión

**Versión:** 0.1.0  
**Estado:** consumidor de escenas y beats anotados; integración upstream pendiente.

## Propósito

Describir la distribución de tensión y funciones narrativas a lo largo de escenas, medir cambios entre escenas y localizar patrones que merecen revisión editorial. No impone una curva dramática única ni presupone que toda escena deba elevar la tensión.

## Contrato

Cada escena aporta `sceneId`, `sceneOrder`, estado supported/ambiguous, `wordCount` calculado por la fuente y beats asociados.

Cada beat aporta:
- `beatId`, `sceneId`, estado supported/ambiguous.
- `beatFunction`: action, dialogue, exposition, reflection, transition, revelation, conflict, resolution, other o unknown.
- `tensionMovement`: rise, hold, peak, release o unknown.
- `tensionLevel`: intensidad anotada de 0 a 10.
- `chronologyOrder` y evidencia textual exacta.

Los umbrales de cambio de tensión y longitud de escena son configurables. Valores predeterminados: diferencia 4/10 y 1.500 palabras.

## Métricas y señales

Por escena se calcula cantidad de beats, tensión media/mínima/máxima/rango, beats por mil palabras y distribución de funciones/movimientos. También se calcula tensión media global.

- `sharp-tension-shift-between-scenes`: diferencia de medias igual o superior al umbral entre escenas consecutivas.
- `long-scene-with-high-annotated-tension`: escena igual o superior al umbral de palabras y media de tensión de al menos 7.
- `peak-without-subsequent-annotated-release`: último beat de tensión marcado como peak sin release posterior anotado en esa escena.

Estas señales describen patrones; no demuestran ritmo incorrecto, exceso de tensión ni resolución insuficiente. Un pico puede ser un cliffhanger y una escena larga de alta tensión puede ser intencional.

## Validaciones

Máximo 5.000 escenas, 20.000 beats y 2.000.000 unidades UTF-16. Valida snapshot/revisión, evidencia exacta, IDs, pertenencia beat-escena, enums, escalas, recuentos, órdenes y duplicados. Excluye escenas y beats ambiguos. Ordena según cronología de fuente y congela el informe.

## Límites y responsabilidades

El módulo no segmenta escenas ni identifica picos, tensión, función o ritmo a partir del lenguaje. Carpeta 2/ingesta debe aportar segmentación, IDs, recuentos y cronología; la evaluación de tensión y función debe venir de anotaciones upstream revisables. La escala 0..10 no es universal entre géneros. La densidad de beats no demuestra lentitud o aburrimiento. Las señales no son correcciones automáticas ni modifican el manuscrito.

La operación solo se ejecuta tras petición explícita del usuario.
