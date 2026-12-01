# Interpretación superficial multilingüe — 30 idiomas

**Estado:** primera implementación técnica; no equivale a comprensión lingüística completa.  
**Implementación:** `src/multilingual-surface-analysis.ts`  
**Pruebas:** `tests/multilingual-surface-analysis.test.mjs`

## Qué hace

El analizador propio recibe un `DocumentSnapshot` exacto y devuelve:
- perfil declarado del idioma entre los 30 códigos;
- escrituras Unicode observadas y conteos de letras;
- compatibilidad superficial entre etiqueta y escritura;
- señal de mezcla de escrituras o incompatibilidad para revisión;
- dirección base declarada (LTR/RTL);
- modelo de tokenización esperado y recuento por espacios solo cuando es una aproximación explícitamente aceptada;
- conteo literal de terminadores y párrafos;
- limitaciones y abstención explícitas.

## Qué no hace

- No detecta la lengua: scripts como árabe, latín o cirílico son compartidos por varias lenguas.
- No separa chino simplificado/tradicional ni variantes de idioma desde el bloque Han.
- No identifica dialectos, variantes regionales, idioma de un segmento, ni code-switching de manera semántica.
- No segmenta palabras en chino, japonés o tailandés; por eso no entrega un recuento de palabras basado en espacios.
- No interpreta morfología, sintaxis, significado, sentimiento, pragmática, calidad literaria ni corrección ortográfica.
- No sustituye la anotación gold humana ni la validación con corpus auténtico.

## Diseño y seguridad epistemológica

- Todo el análisis se realiza localmente sobre el snapshot recibido; no hay servicios, modelos, paquetes ni APIs externos.
- No modifica ni normaliza el texto.
- Los resultados son observaciones de superficie, no hallazgos de error.
- Una escritura adicional se informa como mezcla que requiere revisión, no como error.
- Una etiqueta incompatible con el script se marca para revisar la anotación/origen, no se reemplaza automáticamente.
- Para `und` no se inventa perfil: la evaluación específica se abstiene.
- El conteo de signos es literal y no pretende resolver abreviaturas, citas o elipsis.

## Cobertura actual

Los 30 perfiles tienen metadatos iniciales de script, dirección, modelo de tokenización y terminadores. Esto acredita que el código puede inspeccionar señales de superficie de esos perfiles, no que los 30 idiomas tengan corpus real, segmentación validada o gramática implementada.

## Próximas fases de interpretación

1. Recibir snapshots auténticos con manifest/digest/procedencia y anotación gold.
2. Comparar scripts/segmentos observados con las etiquetas gold y registrar falsos positivos/negativos.
3. Implementar segmentadores específicos de escritura con algoritmos propios y corpus de evaluación real.
4. Desarrollar recursos morfológicos internos por lengua/variante con procedencia y licencia verificadas.
5. Implementar sintaxis y semántica solo cuando existan datos gold representativos y evaluaciones por fenómeno.
6. Publicar precisión/recall, cobertura, abstenciones y límites por idioma; no extrapolar métricas entre lenguas.


## Mejora 2026-12-01 — secuencias mixtas de puntuación

El analizador de puntuación versión 0.2.0 agrupa secuencias adyacentes de signos, incluso cuando son distintos (por ejemplo, `?!` o `؟!`). Las secuencias convencionales `...`, `…` y `……` se preservan sin hallazgo. Las demás se notifican como candidatos editoriales, nunca como errores confirmados ni como correcciones automáticas.

La detección conserva offsets UTF-16 del texto original y no altera el manuscrito. Se añadieron pruebas sintéticas propias para español, inglés, árabe e hindi, incluyendo texto suplementario Unicode y preservación de elipsis. Estas pruebas son regresión técnica; no constituyen corpus humano ni validación lingüística de los 30 idiomas.


### Ampliación de regresión — 30 idiomas base

La suite añade una muestra sintética original con signos propios o frecuentes de cada uno de los 30 códigos oficiales. La prueba comprueba que cada muestra activa al menos un hallazgo tipográfico y que todos los spans devueltos corresponden exactamente al texto de entrada. Esto verifica ejecución y offsets por código; no acredita reglas normativas, calidad gramatical ni validación por hablantes nativos.
