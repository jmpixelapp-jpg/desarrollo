# DATA-30 — cierre de auditoría de integración nativa (2026-12-16)

## Alcance y snapshot consultado

Auditoría remota de `main` y de los dos PR de integración, sin modificar ramas colaborativas ni archivos fuera de `2/`.

- Repositorio: `jmpixelapp-jpg/desarrollo`.
- HEAD de `main`: `246cd01148c7ffecf0d11181a17943dd51df8d12`.
- CI de ese HEAD:
  - [Cross-area contract integration #49845352234](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49845352234): completed / success.
  - [Area 2-3 narrative integration #49845351946](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49845351946): completed / success.
- Ambos jobs finalizaron correctamente. Esto valida el código de `main` en esos workflows; no equivale a entrenar el modelo con una nueva descarga pública.

## Hallazgo principal: el pipeline de adquisición no entrena el motor BPE standalone

El workflow existente `.github/workflows/area2-external-corpus-intake.yml` descarga/prepara Tatoeba CC0 y luego invoca `2/scripts/train-neural-character-language-model.mjs`. Ese ejecutable no es el motor DATA-30 standalone `2/scripts/train-data30-neural-motor.mjs` (MLP + Transformer subword/BPE).

El paso Wikisource de ese workflow también utiliza un adaptador de otra ruta, no el intake BPE nativo de DATA-30. Por eso, una ejecución exitosa de adquisición o del entrenador de caracteres no demuestra que el optimizador DATA-30 haya consumido esos textos.

No se modificó el workflow porque está fuera del alcance explícito `2/`.

## Integración nativa disponible en PR

### PR #875 — intake nativo Wikisource

- Estado consultado: open, unmerged, mergeable=true, mergeable_state=clean.
- Head: `69a12f96a5db722e9dad109e75b04ade2ef3c97a`.
- Autor: `Methos48`.
- Añade validación de manifiesto, pins de página/revisión, edición, idioma/tag, licencias, revisión asistida por IA, SHA-256, NFC y partición train-only.
- Conecta el intake a la alimentación de entrenamiento de Área 2 sin transferir textos al puente de COMPRENSIÓN-30.

### PR #904 — integración Wikisource al optimizador BPE

- Estado consultado: open, unmerged, mergeable=true, mergeable_state=clean.
- Head: `918d06d8e313c6433581dd256663fa27db5d5e99`.
- Autor: `Methos48`.
- Depende expresamente de #875.
- Añade el entrenador nativo MLP/Transformer subword que consume Wikisource con IndicCorpV2 y el split train propio, conserva procedencia/calidad, deduplica y exige muestras positivas por fuente en ambos optimizadores.
- La auditoría de su manifiesto informa 50 páginas / 39 obras en 30 idiomas base; 20 idiomas con menos de dos páginas, 22 con menos de dos obras, 49 páginas sin estado de calidad registrado y una explícitamente no corregida. No cubre 97 variantes.

### CI de los heads consultados

Para #875 (`69a12f9`): Area 2-3 narrative integration y Cross-area contract integration terminaron success. Para #904 (`918d06d`): los mismos dos workflows terminaron success. En ambos heads, el smoke autoregresivo que también pasó ejecuta la ruta DATA-77/caracteres; no debe presentarse como entrenamiento BPE DATA-30 con Tatoeba/Wikisource/IndicCorpV2 reales.

## Qué se puede afirmar ahora

1. El entrenador standalone DATA-30 existe y tiene entrenamiento/evaluación de referencia documentados: 1.940 documentos propios, particiones 1.164/194/582, 30 idiomas/97 tags, 1.920 muestras por optimizador, bits/byte 5,5600068632 y perplejidad 262,6345119762 en el test registrado.
2. Esa referencia se entrenó únicamente con escritos originales asistidos por IA del proyecto; no es corpus humano gold.
3. El intake Tatoeba CC0 ha tenido ejecuciones de descarga/preparación en Actions, pero no hay en esta auditoría un recibo que pruebe muestras de ese snapshot consumidas por MLP y Transformer standalone.
4. La ejecución con fuentes externas y su comparación pareada sobre el mismo fingerprint held-out siguen pendientes.
5. No se declara comprensión general, fluidez, calidad nativa ni finalización DATA-30.

## Próxima acción de máximo impacto

La ruta de código más directa está en #875 → #904. Mantener ese orden: integrar/revisar #875 primero y luego #904, sin forzar el orden ni alterar sus ramas. Tras incorporar ambos, ejecutar el comando nativo documentado por #904 con staging privado oficial y exigir en el recibo:

- `samplesBySource` positivo para Wikisource, Tatoeba e IndicCorpV2 en MLP y Transformer;
- `samplesByLocaleAndSource` y recuentos por idioma/tag;
- test propio sin contaminación externa y fingerprint idéntico al baseline;
- checkpoints privados recuperables;
- comparación pareada por 30 idiomas y 97 variantes, registrando mejoras y regresiones.

La conexión GitHub disponible en esta sesión permite leer y escribir archivos, pero no expone una acción para despachar manualmente workflows. No se inventa una ejecución ni se afirma que un entrenamiento haya ocurrido cuando no hay recibo del optimizador.

## Estado

**CI de main: PASS. CI de los dos PR: PASS en los heads consultados. Integración nativa BPE en main: pendiente. Entrenamiento externo BPE real y comparación pareada: pendiente. DATA-30: abierto.**
