# Segmentación multilingüe propia — primera implementación

**Versión:** 0.1.0  
**Fecha:** 2026-12-01  
**Clasificación de pruebas:** ejemplos sintéticos escritos para pruebas internas; no son datos humanos ni corpus auténtico.

## Qué se implementó

`src/multilingual-segmentation.ts` introduce una API determinista propia para los 30 códigos base:
- división de bloques de párrafo conservando offsets UTF-16;
- segmentación heurística de oraciones con terminadores por idioma y cierres de comillas/paréntesis;
- tokens separados por espacios como línea base en 27 idiomas;
- abstención explícita de tokenización léxica en chino, japonés y tailandés: no se fingen límites de palabra;
- límite configurable de unidades UTF-16 y validación de entradas;
- conservación exacta del texto original, sin normalización ni mutación.

## Decisiones técnicas

Los offsets usan unidades UTF-16 para mantener compatibilidad con los contratos JS/TS del área. La iteración de caracteres de la segmentación respeta puntos de código suplementarios, pero los offsets se mantienen como índices UTF-16. Los párrafos se separan por saltos de línea. Las oraciones se cortan después de terminadores configurados y sus signos de cierre inmediatos.

## Límites conocidos

- La segmentación de oraciones es heurística y puede confundir abreviaturas, decimales, iniciales, elipsis y puntuación expresiva.
- La tokenización por espacios no equivale a palabras lingüísticas ni separa clíticos, contracciones o morfemas.
- Para zh/ja/th la tokenización de palabras está deliberadamente sin implementar; el sistema se abstiene en vez de devolver fragmentos de caracteres como si fueran palabras.
- No hay análisis morfológico, sintáctico, semántico, detección de idioma, dialecto ni evaluación de calidad.
- Los 30 perfiles aceptados no equivalen a 30 idiomas validados.

## Pruebas añadidas

`tests/multilingual-segmentation.test.mjs` cubre los 30 códigos, offsets con emoji, párrafos CRLF, puntuación específica (CJK/Devanagari/árabe), abstención léxica, tokenización base, cierres tipográficos y entradas inválidas.

**Ejecución en este cambio:** no ejecutada en el entorno GitHub remoto. El workflow de CI debe confirmar typecheck/build/test para el commit correspondiente; no se declara éxito anticipado.

## Procedencia y dependencias

Código escrito específicamente para este proyecto. No incorpora texto de terceros, corpus, diccionarios, paquetes ni servicios. Usa únicamente TypeScript/JavaScript y capacidades estándar ya presentes en el proyecto.
