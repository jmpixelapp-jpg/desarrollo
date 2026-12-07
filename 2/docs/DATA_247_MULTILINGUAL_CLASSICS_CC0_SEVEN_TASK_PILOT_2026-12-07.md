# DATA-30 — Corpus literario multilingüe CC0 + dominio público y piloto de siete tareas

Fecha: 2026-12-07  
Rama: `work/data30-tatoeba-cc0-multilingual-pilot-20261207`

## Objetivo

Ejecutar una tercera adquisición/entrenamiento independiente en paralelo con ELTeC/MOT/Tamil y Tatoeba. Esta fuente aporta textos literarios largos y locales exactos del catálogo DATA-30.

## Fuente y autorización

- Repositorio fijado: `tideswellgroup/multilingual-classics-markdown`.
- Revisión fijada: `9b46e42725b2a7409d057eed93498682a3801099`.
- Se verifica el texto legal CC0 del repositorio, su declaración de contenido CC0 y el inventario de corpus.
- Cada libro debe declarar individualmente dominio público en Estados Unidos, coincidir con el frontmatter y con el manifiesto fijado.
- Se excluyen locales fuera del catálogo, documentos con indicadores de calidad/ruido, textos sagrados marcados y fuentes con notas de licencia incompatibles.
- Se retienen URL original, autoría, hash y revisión para trazabilidad.

## Entrenamiento

Se preparan siete tareas con el generador de ejemplos ya probado:
- reconocimiento del idioma base y etiqueta regional exacta (metadatos del documento);
- generación por continuación;
- reconstrucción de forma léxica enmascarada (proxy débil, no análisis morfológico);
- recuperación de orden de palabras (proxy débil, no análisis sintáctico experto);
- recuperación de fragmento tipo cloze (no comprensión profunda);
- predicción de oración adyacente (contexto local, no discurso profundo).

Semántica y traducción permanecen bloqueadas por falta de anotaciones/pares autorizados y validados. No se inventan etiquetas gold.

## CI y artefactos

El workflow:
1. instala dependencias;
2. ejecuta pruebas de selección y derechos;
3. adquiere los documentos a revisión fija;
4. entrena un piloto de siete tareas con particiones por documento;
5. evalúa en dev/test cuando existen esos splits;
6. publica checkpoint privado y resumen sin texto bruto.

La cobertura se reporta por locale exacto. No se infieren variantes ni se declara 30/30 o 97/97 por la mera presencia del catálogo.

## Límites

Es un piloto de referencia CPU con pesos inicializados desde cero; no es un modelo de producción ni demuestra competencia lingüística. Los proxies automáticos no equivalen a anotación experta. La evaluación teacher-forced no sustituye pruebas libres humanas.

## Próximos pasos

- Ejecutar CI y revisar manifiesto, cobertura por locale, splits y métricas.
- Incorporar más textos PD/CC0 para cada locale ausente.
- Obtener anotaciones humanas/nativas para semántica, traducción y análisis lingüístico.
- Mantener evaluación independiente por fuente y por variante.

## Auditoría de la primera ejecución

La prueba de selección y derechos y la adquisición fijada terminaron correctamente. El entrenamiento llegó a iniciarse, pero la ejecución #47768210240 fue cancelada por una actualización posterior de la rama antes de generar el resultado JSON final. El paso de resumen falló porque intentó analizar ese archivo vacío. Se corrigió el resumen para tratar archivos inexistentes, vacíos o JSON incompletos como entrenamiento no completado, sin ocultar la cancelación.

La nueva configuración reduce el piloto CPU a dos épocas, embedding 8 y vocabulario 256. El checkpoint y la evaluación solo se declararán cuando la nueva ejecución termine y su artefacto sea inspeccionado.
