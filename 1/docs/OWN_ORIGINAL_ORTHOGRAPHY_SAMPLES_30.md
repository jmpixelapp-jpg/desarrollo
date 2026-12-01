# Muestras originales de escritura y Unicode — 30 idiomas (v0.1.0)

**Fecha:** 2026-11-30  
**Familia:** `orthography-unicode`  
**Procedencia:** muestras redactadas para el proyecto; no se importaron tablas, corpus ni archivos externos.  
**Estado:** 30 recursos incorporados; revisión competente pendiente.

## Alcance

Se incorporaron **6 muestras por idioma**, 180 en total. Cada registro preserva el texto exacto, la lista de puntos de código Unicode calculada desde la cadena, el tipo de muestra y una nota de revisión. Los tipos son escritura básica, secuencia distintiva, combinación/composición, puntuación, cifras y mezcla de escritura.

## Cobertura por idioma

1. `en` — Inglés: 6 muestras
2. `zh` — Chino mandarín: 6 muestras
3. `es` — Español: 6 muestras
4. `fr` — Francés: 6 muestras
5. `de` — Alemán: 6 muestras
6. `ru` — Ruso: 6 muestras
7. `ja` — Japonés: 6 muestras
8. `pt` — Portugués: 6 muestras
9. `it` — Italiano: 6 muestras
10. `ar` — Árabe: 6 muestras
11. `ko` — Coreano: 6 muestras
12. `nl` — Neerlandés: 6 muestras
13. `hi` — Hindi: 6 muestras
14. `bn` — Bengalí: 6 muestras
15. `ur` — Urdu: 6 muestras
16. `tr` — Turco: 6 muestras
17. `pl` — Polaco: 6 muestras
18. `sv` — Sueco: 6 muestras
19. `fa` — Persa (farsi): 6 muestras
20. `id` — Indonesio: 6 muestras
21. `vi` — Vietnamita: 6 muestras
22. `el` — Griego: 6 muestras
23. `he` — Hebreo: 6 muestras
24. `uk` — Ucraniano: 6 muestras
25. `ro` — Rumano: 6 muestras
26. `cs` — Checo: 6 muestras
27. `th` — Tailandés: 6 muestras
28. `da` — Danés: 6 muestras
29. `no` — Noruego: 6 muestras
30. `ta` — Tamil: 6 muestras

## Preservación técnica

- JSONL UTF-8, seis registros por archivo.
- `codePoints[]` se deriva directamente de cada cadena mediante iteración por puntos de código (no por unidades UTF-16).
- Se conservan secuencias precompuestas y descompuestas exactamente como fueron redactadas; no se normalizan ni se declaran equivalentes automáticamente.
- SHA-256 y byteLength se calculan sobre los bytes UTF-8 exactos del recurso.
- Los archivos se guardan como `resources/own-orthography-unicode-0.1.0.jsonl` en cada paquete.
- Los manifiestos pasan a `0.0.3` y conservan los dos recursos léxicos anteriores.

## Límites

- Las muestras son material propio inicial, no una tabla exhaustiva de caracteres, reglas ortográficas ni especificación normativa.
- No se declara que todas las secuencias cubran todos los grafemas, diacríticos, ligaduras o convenciones regionales.
- Las secuencias con marcas combinantes, vocalización o jamo deben revisarse por especialistas; una secuencia visualmente parecida no se etiqueta automáticamente como canónicamente equivalente.
- Solo se cubre el tag base de cada paquete (30/97 variantes).
- Todos los recursos permanecen `review.status=pending`. No se abre G-DATA-30.

## Auditoría

Se validaron seis muestras por cada idioma, se calcularon puntos de código y se comprobó SHA-256/byteLength antes de la publicación. La recuperación remota y el auditor local deben registrarse después; no se considera que una muestra pase revisión lingüística por haber superado controles técnicos.

## Verificación remota posterior a LNG-011B.7 — 2026-11-30

Se recuperaron los 30 recursos JSONL de escritura/Unicode y sus manifiestos desde `main`:

- Recursos presentes: **30/30**.
- Muestras JSON por archivo: **6/6**; total **180/180**.
- SHA-256 declarado igual al recalculado: **30/30**.
- byteLength declarado igual a bytes UTF-8 recalculados: **30/30**.
- Los arreglos `codePoints[]` se generaron y comprobaron por puntos de código en la preparación del lote; la recuperación remota confirmó que los seis registros de cada archivo se publicaron intactos.
- Status checks consultados para el commit de datos `9a868fb225077b6d597688a335cc98062d0fc43e`: no se devolvieron checks; no se afirma CI ejecutada.
- No ejecutado en esta sesión: `npm --prefix 1 run audit:own-data`, typecheck/build ni suite completa.

Esta comprobación valida integridad y estructura remota, no la corrección lingüística o normativa de las muestras. Los 30 recursos siguen `review.status=pending`; G-DATA-30 no está cerrada.
