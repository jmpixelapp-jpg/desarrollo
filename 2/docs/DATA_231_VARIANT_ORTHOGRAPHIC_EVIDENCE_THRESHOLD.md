# DATA-231 — Umbral conservador para evidencia de variante china

**Fecha:** 7 de diciembre de 2026  
**Área:** DATA-30 / adquisición ortográfica por tag exacto  
**Estado:** implementación propuesta en PR; pendiente de validación CI.

## Problema

El evaluador simplificado/tradicional podía clasificar una muestra a partir de una sola señal ortográfica. Repetir el mismo carácter incrementaba las apariciones, pero no la diversidad de evidencia y podía producir falsos positivos con nombres, citas o muestras breves.

## Cambio

- Contrato versionado a 0.2.0.
- Nuevo campo distinctContrastPairCount: pares ortográficos distintos, no ocurrencias.
- Se requieren dos pares distintos para clasificar consistent, mismatch o mixed.
- Con menos evidencia, el estado es unverifiable.
- Se conservan los contadores de ocurrencias y el texto fuente.
- Los otros 89 tags sin reglas regionales propias mantienen not-profiled; no se infiere cobertura.

## Pruebas

- Señal simplificada/tradicional única.
- Repetición del mismo carácter 40 veces.
- Dos pares simplificados distintos.
- Evidencia mezclada de dos pares.
- Se mantienen las pruebas de resolución de los 97 tags del catálogo.

## Límites

El conjunto de pares es una señal ortográfica interna pequeña, no un conversor, diccionario ni validador dialectal. Los fixtures son sintéticos; no son corpus, ejemplos gold ni evidencia de adquisición. La entrega no cambia los contadores DATA-30.

## Próximos pasos

1. Integrar el resultado de variante en los recibos de adquisición por tag.
2. Añadir reglas regionales solo con fuentes externas licenciadas, procedencia y revisión lingüística trazables.
3. Conseguir paquetes de texto reales por variante; no heredar datos del idioma base.
4. Medir cada variante con particiones por obra/fuente independientes.
