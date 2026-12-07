# RUNTIME-30 — privacidad de diagnósticos del orquestador

**Fecha:** 2026-12-07  
**Rama:** `main`

## Cambio

El orquestador de los motores estadístico, neuronal y lingüístico especialista inspecciona los diagnósticos de texto devueltos por cada motor antes de exponerlos al llamador.

Si un diagnóstico repite exactamente el texto completo analizado o un fragmento de contexto adyacente de al menos ocho unidades UTF-16, se sustituye por un aviso fijo que no contiene el contenido privado. Las evidencias estructuradas y sus procedencias se conservan sin cambios.

## Prueba de regresión

Se añadieron fixtures con fragmentos ficticios únicos tanto en el texto principal como en el contexto anterior. La prueba verifica que ninguno aparece en la respuesta serializada y que ambos diagnósticos se sustituyen.

## Límites

Esta defensa detecta ecos exactos de los fragmentos completos proporcionados; no es un filtro semántico ni una garantía de que ningún motor pueda emitir subfragmentos, paráfrasis o datos sensibles en campos arbitrarios de `payload`. Los motores deben continuar evitando registrar o devolver texto fuente. No se registran textos reales en pruebas ni logs.

## Validación

La compilación y las pruebas del cambio quedan pendientes de la CI activada por los commits de código. No se declara validado hasta que finalice.
