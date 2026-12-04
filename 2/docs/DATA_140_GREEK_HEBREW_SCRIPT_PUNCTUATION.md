# DATA-140 — límites de puntuación griega y hebrea en adquisición (3 de diciembre de 2026)

**Área:** 2 — adquisición de datos originales.  
**Rama:** `area2/data140-greek-hebrew-punctuation-boundaries-20261203`.  
**Alcance:** `el` y `he`, con regresiones de no-regresión para `ar`, `ur` y `fa`.

## Cambio funcional

El clasificador compartido no reconocía algunos signos específicos de estas escrituras:

- Griego: ano teleia `U+0387`.
- Hebreo: paseq `U+05C0` y sof pasuq `U+05C3`.

Ahora estos signos se aíslan como unidades de puntuación para el idioma correspondiente. El maqaf hebreo `U+05BE` se conserva dentro del candidato ortográfico compuesto cuando aparece entre elementos contiguos. La segmentación sigue conservando niqqud/diacríticos y las superficies originales; no normaliza el texto de salida.

La misma regresión comprueba que la puntuación preexistente en árabe, urdu y persa continúa produciendo spans separados: coma árabe `U+060C`, interrogación árabe `U+061F` y punto final árabe `U+06D4`.

## Pruebas

Se amplía `tests/source-text-units.test.mjs` con un caso ejecutado a través de `observeNarrativeTextUnits`:

- `el`: límites correctos alrededor de ano teleia.
- `he`: maqaf unido al compuesto, paseq y sof pasuq reconocidos como puntuación y niqqud conservado en la unidad.
- `ar`, `ur`, `fa`: puntuación y reconstrucción literal intactas.
- Todos los casos: reconstrucción exacta y `text.slice(start, end) === surface`.

Comandos de verificación:

```bash
npm --prefix 2 run build
node --test 2/tests/source-text-units.test.mjs
npm --prefix 2 test
```

La suite y los workflows de CI deben terminar sobre el HEAD de esta rama antes de considerar validado el cambio.

## Límites

- Es una corrección de adquisición de límites ortográficos; no añade lemas, POS, morfología ni análisis sintáctico.
- Los candidatos siguen siendo unidades ortográficas, no palabras gold ni anotaciones lingüísticas revisadas.
- No cambia el corpus, las fuentes externas, el léxico provisional ni el contenido de otras áreas.
- No modifica PROFILE-30, G-DATA-30 ni G-EXTRACT-30; no demuestra validación integral de `el` o `he` ni desbloquea COMPRENSIÓN-30.


## Estado de integración CI

La rama incorpora el snapshot de `main` actualizado antes de cerrar las regresiones. La ejecución anterior sobre el commit preintegración se detuvo en el typecheck de Área 3 por dos implementaciones duplicadas en `3/src/literary-handler-context.ts`; no alcanzó a validar esta corrección en el nuevo snapshot. Esa incidencia pertenecía a otro frente y se documenta solo para distinguir resultados de CI. La validación de DATA-140 requiere workflows que terminen correctamente sobre el HEAD actual de esta rama.
