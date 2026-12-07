# RUNTIME-30 — cobertura del vocabulario neuronal por idioma

**Corte de evidencia:** 2026-12-07, workflow [#47738179735](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47738179735), commit evaluado `be934aaf1a11ed97fdb0842f36e9336e8e35d97a`.

## Qué mide y qué no mide

`evaluateRuntime30NeuralVocabularyCoverage` mide, sobre el holdout separado de los gradientes:
- cobertura por ocurrencia de puntos de código Unicode;
- cobertura de caracteres distintos por idioma;
- ocurrencias y caracteres que caen en `<unk>`;
- desglose por etiqueta base exacta.

Se aplica NFC. Esta medición es **ortográfica**, no mide comprensión, morfología, sintaxis, semántica, pragmática ni calidad narrativa. El holdout procede de las mismas obras usadas para entrenamiento, separado por bloques contiguos; no es un conjunto externo independiente ni gold.

## Ejecución real verificada — vocabulario 4.096

El workflow adquirió y validó 136 entradas autorizadas del registro en 30/30 idiomas base, sin publicar textos fuente. El entrenamiento neuronal propio terminó con:
- 1.426.353 ejemplos de entrenamiento, 1 época, pérdida final 3,5991867;
- 2.907.088 ejemplos de holdout, NLL media 3,3919186;
- vocabulario 4.096 entradas, incluyendo `<unk>`;
- cobertura por ocurrencia: 2.901.897 / 2.907.632 = **99,80 %**;
- cobertura de caracteres distintos por pares idioma-caracter: 6.875 / 8.866 = **77,54 %**;
- 5.735 ocurrencias y 1.991 caracteres distintos no representados.

### Desglose por idioma

| Idioma | Cobertura por ocurrencia | Cobertura de caracteres distintos |
|---|---:|---:|
| Árabe (ar) | 99,49 % | 83,1 % |
| Bengalí (bn) | 99,99 % | 96,9 % |
| Checo (cs) | 99,92 % | 92,4 % |
| Danés (da) | 99,96 % | 95,7 % |
| Alemán (de) | 99,99 % | 97,8 % |
| Griego (el) | 99,46 % | 71,9 % |
| Inglés (en) | 99,99 % | 94,9 % |
| Español (es) | 99,99 % | 93,9 % |
| Persa (fa) | 99,97 % | 80,2 % |
| Francés (fr) | 100,00 % | 98,2 % |
| Hebreo (he) | 99,99 % | 96,9 % |
| Hindi (hi) | 99,94 % | 93,4 % |
| Indonesio (id) | 99,99 % | 96,2 % |
| Italiano (it) | 100,00 % | 98,9 % |
| Japonés (ja) | 97,77 % | 75,6 % |
| Coreano (ko) | 96,31 % | 64,2 % |
| Neerlandés (nl) | 100,00 % | 100,0 % |
| Noruego (no) | 100,00 % | 98,7 % |
| Polaco (pl) | 99,99 % | 97,6 % |
| Portugués (pt) | 99,98 % | 95,5 % |
| Rumano (ro) | 99,82 % | 95,5 % |
| Ruso (ru) | 100,00 % | 100,0 % |
| Sueco (sv) | 100,00 % | 100,0 % |
| Tamil (ta) | 99,99 % | 95,9 % |
| Tailandés (th) | 99,97 % | 96,0 % |
| Turco (tr) | 100,00 % | 100,0 % |
| Ucraniano (uk) | 99,95 % | 93,6 % |
| Urdu (ur) | 99,97 % | 85,5 % |
| Vietnamita (vi) | 99,88 % | 90,0 % |
| Chino mandarín (zh) | 96,15 % | 72,1 % |

La brecha más importante no es la cobertura por frecuencia —alta en todos los idiomas— sino la diversidad de caracteres: coreano 64,2 %, chino 72,1 %, griego 71,9 % y japonés 75,6 %. Estos resultados justifican ampliar el presupuesto y volver a medir; no justifican declarar comprensión lingüística.

## Cambio implementado después de esa medición

Se elevó el límite máximo del vocabulario del motor y el presupuesto de entrenamiento de 4.096 a **8.192** entradas. El cambio quedó implementado en:
- `src/runtime30-neural-engine.ts`: validación del límite de arquitectura;
- `scripts/train-approved-literature-runtime30.mjs`: presupuesto real del entrenador;
- `tests/runtime30-neural-engine.test.mjs`: aceptación del nuevo límite y rechazo de 8.193;
- `tests/train-approved-literature-runtime30.test.mjs`: expectativa del presupuesto.

**Estado del cambio 8.192:** código enviado a `main`; compilación, pruebas y reentrenamiento real posteriores todavía pendientes de los workflows disparados por estos commits. No atribuirle todavía una mejora de cobertura.

## Checkpoints y privacidad

En el workflow #47738179735 se creó un checkpoint neuronal de 1.445.043 bytes (SHA-256 `ba3710229da0c6bc92e66a40a971e7359722c3b9fc411b6d8041a68a475d17ec`) y un bundle multi-motor temporal de 70.789.717 bytes. El log confirma que el almacén privado cifrado no estaba configurado: se entrenó desde cero, se usó el checkpoint durante el job y se eliminaron los temporales. **No existe evidencia de persistencia duradera ni de recuperación entre ejecuciones.** No publicar ni versionar pesos.

## Límites de aceptación

- 30/30 idiomas base: entrenamiento real ejecutado.
- 97 variantes objetivo: no se acredita entrenamiento independiente ni aceptación por variante; cualquier fallback al idioma base debe permanecer explícito.
- NLL y cobertura de vocabulario: métricas de predicción/ortografía, no pruebas de comprensión.
- El especialista produce señales autosupervisadas distribucionales, no anotaciones lingüísticas revisadas.
- El runtime debe abstenerse cuando no haya recursos exactos y evidencia suficiente.
