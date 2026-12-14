# DATA-30 — experimento de equilibrio por fuente dentro de cada variante

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** candidato de investigación añadido; CI y entrenamiento externo reales pendientes.

## Problema observado

En la corrida con Tatoeba, Wikisource e IndicCorpV2, se prepararon 86.970 documentos Tatoeba de 20 idiomas. El candidato autoregresivo seleccionado consumió 931 muestras Tatoeba. La razón es estructural: los fragmentos originales del proyecto y los corpus externos compiten dentro de cada etiqueta exacta; la asignación existente por orden de fuentes puede dejar al corpus de mayor tamaño con una fracción pequeña del presupuesto. Los experimentos que agruparon fuentes después de combinar variantes regionales aumentaron la dosis externa, pero excedieron el umbral de regresiones en la calibración de 97 variantes.

## Nuevo candidato v1.5

Se incorpora `family-balanced-exact-locale-external-feed-v1.5`, con el mismo tamaño de modelo, presupuesto, semilla, épocas y tasa de aprendizaje que el candidato externo de referencia. El único cambio es el reparto de muestras: primero equilibra familias de fuentes dentro de cada etiqueta exacta y después reparte el presupuesto por idioma base.

No toma registros de `en` para completar `en-US`, ni de `es` para `es-AR`. Cada texto conserva exactamente su `language`, `variant` y `sourceId` de admisión.

## Guardas

- La verificación de fuentes y familias exige que las fuentes externas admitidas aporten muestras al candidato.
- Las variantes con ambas familias disponibles deben recibir muestras de ambas.
- El candidato pasa por el mismo control de robustez de 97 variantes; no puede desplazar al candidato de referencia si excede los límites de regresión.
- Se añade un test sintético que verifica igualdad del presupuesto por idioma, reparto de familias y ausencia de contaminación entre etiquetas regionales.

## Evidencia pendiente

La prueba unitaria y la corrida de entrenamiento con el corpus completo deben aprobarse antes de afirmar mayor consumo o mejora de calidad. El código añade un candidato comparativo; no cambia los datos ni afirma todavía que haya mejorado el rendimiento retenido.
