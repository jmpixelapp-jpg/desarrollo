# Propuesta coordinada — contrato de idioma para snapshots multilingües

**Área proponente:** 3 — análisis literario  
**Contrato vigente:** 1.0.0  
**Estado:** propuesta pendiente de revisión por Áreas 1 y 2; no modifica el contrato compartido.

## Problema

Las tres copias del contrato y los tipos locales de Área 1/2 declaran `EngineLanguage = "es" | "pt" | "en" | "und"`. El catálogo de Área 1 enumera 30 códigos base, y Área 3 tuvo que ampliar su consumidor local para no rechazar los otros 27. La ampliación local no sincroniza productores ni satisface la consistencia contractual global.

Además, el campo único `language` no puede representar a la vez código base, variante regional, escritura y contenido multilingüe. Reducir tags como `zh-Hans` o `pt-BR` a códigos base pierde información; aceptarlos como códigos base rompe la semántica actual del campo.

## Propuesta de diseño para la siguiente versión coordinada

Mantener compatibilidad semántica y separar conceptos:

- `language`: código base de la lista de 30, o `und` cuando no se ha determinado.
- `languageTag` (opcional): etiqueta BCP 47 validada, por ejemplo `pt-BR`, `zh-Hans`, `zh-Hant`, `no-NO`; nunca inferirla solo por la escritura.
- `script` (opcional): ISO 15924 observado/confirmado, separado de la variante.
- `direction` (opcional): dirección calculada por bloque cuando se necesite; no asumir que un documento mixto tiene una única dirección.
- `languageEvidence` (opcional): método, segmento, evidencia, estado, confianza calibrada o abstención; no guardar un número de confianza no calibrado.
- `mul` debe seguir siendo un estado de contenido multilingüe, no un idioma base; se representa como estado/colección de segmentos con etiquetas propias, no como fallback.

## Catálogo base propuesto

`en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta` + `und`.

## Reglas de migración

1. Acordar los tipos exactos entre las tres áreas antes de modificar cualquier copia del contrato.
2. Actualizar conjuntamente `CONTRATO_INTEGRACION.md` y las tres implementaciones; no cambiarlo unilateralmente desde Área 3.
3. Añadir validación runtime idéntica en productor y consumidor, pruebas de tags válidos/inválidos y preservación de tags sin fallback.
4. Mantener compatibilidad de datos existentes `es`, `pt`, `en`, `und`.
5. Versionar el contrato y documentar migración/fixtures E2E antes de activar el nuevo campo.

## Pruebas de aceptación propuestas

- Todos los 30 códigos base + `und` se aceptan en productor y consumidor.
- Tags regionales/script solo se aceptan cuando aparecen en el catálogo/registro aprobado y se conservan literalmente en `languageTag`.
- `zh-Hans` y `zh-Hant` no se confunden; `ar`, `ur` y `fa` no se deducen por compartir escritura.
- `und` y `mul` no se convierten automáticamente en idioma específico.
- Los segmentos multilingües pueden declarar idiomas distintos dentro de un documento.
- La evidencia conserva offsets UTF-16 contra el snapshot original, sin normalización irreversible.
- Los contratos de las tres áreas y las pruebas E2E usan la misma versión.

## Alcance de este cambio

Esta propuesta se documenta dentro de Carpeta 3. No se modifican archivos de Áreas 1/2 ni el contrato común. La Fase A de adquisición permanece abierta hasta que las pruebas de lectores reales cubran cada idioma y formato.
