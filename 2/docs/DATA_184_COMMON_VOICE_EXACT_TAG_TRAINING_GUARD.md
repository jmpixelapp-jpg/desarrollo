# DATA-184 — guardia de tags exactos en el límite de entrenamiento Common Voice

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en rama de trabajo; CI y revisión pendientes.

## Problema corregido

El validador del conjunto preparado Common Voice comprobaba release, licencia CC0, tipo de texto, exclusión de audio/metadatos de hablantes, URL oficial y SHA-256 del texto, pero aceptaba cualquier cadena no vacía como `languageTag`. Tampoco exigía que el tag procediera de una etiqueta exacta del catálogo ni que la fuente declarada coincidiera con ese tag.

Eso permitía que un registro manipulado después del preflight conservara un tag inventado o una asignación por fallback y aun así alcanzara la frontera de entrenamiento.

## Cambio implementado

- El guard de entrenamiento ahora exige la allowlist completa de exactamente 97 tags únicos extraída del catálogo DATA-30 (30 idiomas base).
- Cada registro debe pertenecer exactamente a esa allowlist completa; no se acepta una allowlist parcial o fabricada por el llamador.
- Se exige `languageTagWasExplicit=true` y coincidencia literal entre `sourceLanguageCode` y `languageTag`.
- Se comprueba la correspondencia entre el tag y el idioma base, incluyendo `nb`/`nn` → `no`.
- El pipeline entrega la lista real de tags del catálogo al validador antes de entrenar el perfil privado.
- Se añadieron regresiones para tag válido, tag inventado, fallback no explícito, ausencia de allowlist y allowlist parcial.

## Alcance y privacidad

El cambio afecta únicamente a la frontera de validación de Common Voice v27.0 CC0 en DATA-30. No descarga ni publica corpus, no altera el inventario de escritos propios, no cambia los gates DATA-30/EXTRACT-30 y no declara cobertura de ningún tag. Los datos preparados y perfiles permanecen en el workspace privado; CI debe exponer únicamente métricas agregadas.

## Validación pendiente

1. Ejecutar la suite completa de Área 2 y el typecheck/build; comprobar el guard con el catálogo real de 97 tags.
2. Ejecutar el preflight de Common Voice con un manifiesto privado real y confirmar rechazo de tags fuera de catálogo.
3. Verificar la ruta de entrenamiento sobre registros privados ya preparados, sin publicar textos ni perfiles.
4. Registrar los resultados reales de CI antes de integrar en `main`.

## Próximo paso

Abrir/revisar el PR de esta rama, corregir cualquier regresión y ejecutar los workflows de Área 2 e integración 2→3.