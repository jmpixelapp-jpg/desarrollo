# Expansión léxica original — 30 idiomas (v0.2.0)

**Fecha:** 2026-11-30  
**Política:** PROPIO-01 — contenido original, sin incorporación de datasets o textos de terceros.  
**Estado:** segunda entrega creada y registrada en los 30 paquetes; revisión independiente pendiente.

## Alcance de la entrega

Se añadieron **32 conceptos léxicos por idioma**, distintos de la primera semilla. Total de esta entrega: **960 registros**. Cada fila contiene ID estable, concepto, lema, categoría gramatical inicial, glosa en español y definición de alcance. Se incluyeron sustantivos y verbos básicos, con notas de alcance para tierra/campo/corazón.

Conceptos: `SKY`, `SUN`, `MOON`, `STAR`, `FIRE`, `EARTH`, `STONE`, `FLOWER`, `LEAF`, `SEED`, `MOUNTAIN`, `SEA`, `ISLAND`, `FIELD`, `ANIMAL`, `BIRD`, `FISH`, `HAND`, `EYE`, `HEART`, `BODY`, `CHILD`, `FAMILY`, `HOUSE`, `SPEAK`, `LISTEN`, `WALK`, `COME`, `GIVE`, `TAKE`, `THINK`, `SEE`.

## Cobertura

1. `en` — Inglés: 32 registros nuevos
2. `zh` — Chino mandarín: 32 registros nuevos
3. `es` — Español: 32 registros nuevos
4. `fr` — Francés: 32 registros nuevos
5. `de` — Alemán: 32 registros nuevos
6. `ru` — Ruso: 32 registros nuevos
7. `ja` — Japonés: 32 registros nuevos
8. `pt` — Portugués: 32 registros nuevos
9. `it` — Italiano: 32 registros nuevos
10. `ar` — Árabe: 32 registros nuevos
11. `ko` — Coreano: 32 registros nuevos
12. `nl` — Neerlandés: 32 registros nuevos
13. `hi` — Hindi: 32 registros nuevos
14. `bn` — Bengalí: 32 registros nuevos
15. `ur` — Urdu: 32 registros nuevos
16. `tr` — Turco: 32 registros nuevos
17. `pl` — Polaco: 32 registros nuevos
18. `sv` — Sueco: 32 registros nuevos
19. `fa` — Persa (farsi): 32 registros nuevos
20. `id` — Indonesio: 32 registros nuevos
21. `vi` — Vietnamita: 32 registros nuevos
22. `el` — Griego: 32 registros nuevos
23. `he` — Hebreo: 32 registros nuevos
24. `uk` — Ucraniano: 32 registros nuevos
25. `ro` — Rumano: 32 registros nuevos
26. `cs` — Checo: 32 registros nuevos
27. `th` — Tailandés: 32 registros nuevos
28. `da` — Danés: 32 registros nuevos
29. `no` — Noruego: 32 registros nuevos
30. `ta` — Tamil: 32 registros nuevos

## Integridad y procedencia

- Cada archivo es JSONL UTF-8, un registro por línea.
- Cada recurso tiene SHA-256 y byteLength calculados sobre los bytes UTF-8 exactos.
- Se conserva la entrega anterior como recurso separado; no se reescribe ni pierde su historial.
- Los registros fueron redactados para este proyecto en esta sesión; no se consultaron ni copiaron corpus, diccionarios ni archivos de terceros.
- Los 30 recursos se mantienen con `review.status=pending`.

## Límites

- Esta expansión amplía el vocabulario de base; no es un diccionario exhaustivo ni una anotación lexicográfica profesional.
- Se cubren únicamente las etiquetas base (30/97 variantes); las variantes regionales deben recibir lotes propios, sin suponer equivalencia.
- No se declaran formas flexivas, frecuencia, pronunciación, transcripción fonética, acepciones completas, colocaciones ni restricciones de registro.
- La categoría gramatical y el lema son propuestas iniciales que deben comprobarse por idioma.
- No se promueve ningún paquete a READY_OFFLINE; G-DATA-30 permanece bloqueada.

## Validación registrada

La creación incluyó control de vectores SHA-256, validación de 32 filas JSON por idioma y verificación de que el digest/byteLength calculado coincide con el declarado antes de publicar. Tras la publicación debe comprobarse la recuperación remota de los 30 archivos y luego ejecutar `npm --prefix 1 run audit:own-data` en el entorno Node del proyecto. No se afirma que el auditor local se haya ejecutado en esta sesión.

## Verificación remota de custodia — 2026-11-30

Se recuperaron los 30 archivos desde la rama `main` junto con sus manifiestos. El recálculo sobre UTF-8 confirmó 30/30 SHA-256, 30/30 byteLength y 32 líneas JSON por archivo (960 registros). La verificación no sustituye la revisión lingüística; todos los recursos siguen `pending`. El auditor local `npm --prefix 1 run audit:own-data` no se ejecutó en esta sesión y la consulta de status checks del commit no devolvió resultados.
