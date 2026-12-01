# Semilla léxica original — 30 idiomas (v0.1.0)

**Fecha:** 2026-11-30  
**Política:** PROPIO-01 / originalidad estricta  
**Estado:** creada y registrada en los 30 paquetes; revisión independiente pendiente.

## Alcance

Se redactaron 16 entradas léxicas por cada uno de los 30 idiomas: **480 entradas originales**. Cada registro contiene identificador conceptual interno, lema, categoría gramatical inicial, glosa y definición española escrita para este proyecto. Conceptos: hogar, agua, árbol, río, libro, escribir, leer, noche, amistad, luz, camino, memoria, lluvia, ventana, voz y viaje.

Los archivos son JSONL UTF-8, un registro por línea. No se copiaron ni importaron corpus, diccionarios, ejemplos o datasets externos. Cada paquete conserva el recurso y su manifiesto con byteLength y SHA-256 calculados sobre el contenido UTF-8 exacto.

## Idiomas incorporados

1. `en` — Inglés: 16 entradas
2. `zh` — Chino mandarín: 16 entradas
3. `es` — Español: 16 entradas
4. `fr` — Francés: 16 entradas
5. `de` — Alemán: 16 entradas
6. `ru` — Ruso: 16 entradas
7. `ja` — Japonés: 16 entradas
8. `pt` — Portugués: 16 entradas
9. `it` — Italiano: 16 entradas
10. `ar` — Árabe: 16 entradas
11. `ko` — Coreano: 16 entradas
12. `nl` — Neerlandés: 16 entradas
13. `hi` — Hindi: 16 entradas
14. `bn` — Bengalí: 16 entradas
15. `ur` — Urdu: 16 entradas
16. `tr` — Turco: 16 entradas
17. `pl` — Polaco: 16 entradas
18. `sv` — Sueco: 16 entradas
19. `fa` — Persa (farsi): 16 entradas
20. `id` — Indonesio: 16 entradas
21. `vi` — Vietnamita: 16 entradas
22. `el` — Griego: 16 entradas
23. `he` — Hebreo: 16 entradas
24. `uk` — Ucraniano: 16 entradas
25. `ro` — Rumano: 16 entradas
26. `cs` — Checo: 16 entradas
27. `th` — Tailandés: 16 entradas
28. `da` — Danés: 16 entradas
29. `no` — Noruego: 16 entradas
30. `ta` — Tamil: 16 entradas

## Límites explícitos

- Es una semilla léxica inicial, no un diccionario completo ni un corpus literario.
- Los lemas son propuestas originales redactadas para el proyecto a partir del conocimiento lingüístico del modelo; no proceden de un dataset externo.
- Los recursos tienen `review.status=pending`. La forma, el sentido, el uso y la adecuación regional requieren revisión por hablantes competentes.
- Solo se cubre el tag base de cada paquete: 30 de 97 variantes.
- Solo se cubre la familia `lexicon`: las otras 13 familias siguen pendientes.
- La referencia de autorización identifica la instrucción del propietario para crear material original; no sustituye una revisión jurídica formal de titularidad.
- Los hashes y tamaños fueron recalculados en el proceso de publicación y las filas JSON se validaron antes de escribir. La auditoría local `npm --prefix 1 run audit:own-data` sigue pendiente; no se afirma que haya sido ejecutada.

## Continuación

Ampliar los léxicos con formas flexionadas, variantes, expresiones multipalabra y sentidos; crear después las familias de ortografía/Unicode, segmentación, morfología y sintaxis con recursos originales. No promover ningún paquete a READY_OFFLINE sin revisión y auditoría. G-DATA-30 permanece bloqueada.

## Verificación remota posterior a la publicación — 2026-11-30

Se volvieron a leer los 30 JSONL y sus 30 manifiestos desde la rama `main`, y se recalcularon los digests sobre los bytes UTF-8 obtenidos:

- Archivos presentes: **30/30**.
- Entradas JSONL por archivo: **16/16**; total **480/480**.
- SHA-256 declarado igual al SHA-256 recalculado: **30/30**.
- byteLength declarado igual al número de bytes UTF-8 recalculado: **30/30**.
- Ejemplos de control multiescritura (inglés y tamil): ambos pasaron; la comprobación completa posterior también pasó para los otros 28 idiomas.
- El contenido recuperado por GitHub puede tener longitud distinta en unidades UTF-16 que en bytes UTF-8; la comparación se hizo correctamente en bytes UTF-8.

**No ejecutado:** `npm --prefix 1 run audit:own-data` ni la suite completa TypeScript. Esta verificación remota confirma los archivos publicados y sus hashes, pero no sustituye la ejecución del auditor propio. Los 30 recursos continúan en revisión lingüística `pending`; G-DATA-30 sigue bloqueada.
