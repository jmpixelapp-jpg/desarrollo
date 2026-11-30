# Evidencia candidata de variantes regionales — LNG-003F

**Propietaria:** Área 1 · **API:** `collectLanguageVariantEvidenceCandidates` · **Estado inicial:** implementada sin validar.

## Objetivo y alcance

Este módulo recoge marcadores ortográficos o léxicos curados para seis etiquetas regionales iniciales:

- Inglés: `en-US`, `en-GB`.
- Portugués: `pt-BR`, `pt-PT`.
- Español: `es-ES`, `es-MX`.

No asigna idioma ni variante. El campo de idioma siempre permanece en `und`. Una ocurrencia puede proceder de una cita, un diálogo, un ejemplo, un topónimo o texto que describe una región distinta de la variante del autor.

## Contrato

La entrada requiere proyecto, documento, revisión, bloque, offset UTF-16 y texto. Se valida el origen con el perfil Unicode existente y se preservan los fragmentos literales y sus offsets absolutos.

La salida expone la etiqueta regional candidata y su idioma base; tipos de marcador; marcadores distintos y ocurrencias; spans de evidencia; omisiones por presupuesto; parcialidad; ambigüedad cuando aparecen marcadores de más de una variante de la misma lengua; y una lista explícita de variantes no evaluadas.

No hay score, probabilidad, confianza, umbral ni decisión automática. El orden de candidatos es determinista para reproducir resultados, no para priorizar una decisión lingüística.

## Marcadores cubiertos

Los marcadores ingleses son contrastes ortográficos comunes (color/colour, center/centre, organize/organise, etc.). Portugués y español usan un conjunto reducido de lexemas regionales curados.

Se excluyen contrastes demasiado generales o que necesitan más contexto, como voseo, vocabulario panhispánico común y simples diferencias de tratamiento. No se infiere es-AR, es-419, en-CA, en-AU ni otras variantes por pertenecer al catálogo.

## Ambigüedad, límites y revisión

Si un texto contiene marcadores de dos variantes de la misma lengua, se exponen ambas y una entrada de ambigüedad; no se elige una. El límite de tokens, candidatos o spans produce `partial` y conserva contadores de omisiones. Las variantes no incluidas se enumeran en `notEvaluatedVariantTags`; no producir candidato no constituye evidencia contra ellas.

## Limitaciones y siguiente validación

La capacidad es preclasificación de evidencia, no detector de variante. Para ampliarla se necesita corpus con derechos y privacidad revisados, gold adjudicado por hablantes competentes y evaluación de recall/precision por variante, región, género, formato, longitud y texto mixto. El recolector no debe activar locale ni umbrales automáticos.
