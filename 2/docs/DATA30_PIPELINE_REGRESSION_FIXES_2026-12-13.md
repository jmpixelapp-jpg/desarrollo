# DATA-30 — regresiones de adquisición y entrenamiento (2026-12-13)

## Alcance

Esta nota registra dos fallos reproducidos en GitHub Actions y las correcciones aplicadas en la rama `data30/tatoeba-freshness-guard-20261213`. No modifica `main` ni declara mejoras de calidad del modelo.

## 1. Wikisource: ruta de staging privada

**Fallo observado:** las 35 páginas fijadas se descargaron y prepararon, pero el entrenador terminó con `ENOENT` al buscar `prepared-training.jsonl` bajo `$RUNNER_TEMP/area2-wikisource-private`.

**Causa:** `run-wikisource-pinned-public-seed.mjs` no propagaba `DATA148_PRIVATE_ROOT` a `prepareWikisourceTrainingCorpus`. El preparador utilizaba su ruta predeterminada en vez del staging temporal configurado por el workflow.

**Corrección:** el runner ahora propaga `outputRoot` desde `DATA148_PRIVATE_ROOT` y calcula `privateTextPath` a partir de esa misma raíz. Se amplió `run-wikisource-pinned-public-seed.test.mjs` para verificar la ruta entregada al preparador y la ruta privada resultante. El workflow también se dispara cuando cambia esa prueba.

**Seguridad:** el staging sigue fuera del repositorio, con permisos privados y eliminación al finalizar el job. El informe público no incluye texto, IDs individuales ni hashes de documentos.

## 2. MOT v1.11: exclusión de URLs de origen inválidas

**Fallo observado:** la auditoría identificó 2.490 registros con URL de origen inválida. La primera corrección ya permitía excluirlos en la auditoría de cada directorio, pero una comprobación posterior por asset todavía exigía que el contador de documentos inválidos fuese cero.

**Causa:** política incoherente entre la auditoría de directorio y el gate agregado de los nueve assets.

**Corrección:** se añadió `assertMotAssetAdmissionIntegrity`. Un asset solo puede continuar cuando:
- tiene documentos article válidos;
- cada documento inválido contabilizado corresponde exactamente a una URL de origen inválida excluida;
- no hay discrepancias de idioma ni URLs ausentes;
- el SHA-256 del archivo coincide con el pin esperado.

Los JSON inválidos, los tipos de contenido no admitidos, los idiomas incorrectos, las URLs ausentes y cualquier fallo de integridad siguen bloqueando la fuente. No se reescribe ninguna URL ni se admite un registro inválido. Se añadieron pruebas positivas y negativas para este gate.

## 3. Ejecuciones que verifican las correcciones

- Tatoeba/MOT, run [49111077817](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49111077817): incluye la corrección del gate por asset; entrenamiento en curso al redactar esta nota.
- Tatoeba/MOT, run [49111094611](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49111094611): ejecución posterior que incluye también la nueva prueba unitaria; en cola al redactar esta nota.
- Wikisource, run [49111108558](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49111108558): incluye la propagación de la ruta privada; adquisición en curso al redactar esta nota.
- Wikisource, run [49111200626](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49111200626): incluye además el disparador de la prueba de regresión; en cola al redactar esta nota.

Los resultados de estas ejecuciones deben consultarse antes de marcar las correcciones como validadas en CI. La adquisición de Tatoeba (86.970 documentos, 20 idiomas base) no equivale a muestras consumidas por el optimizador. Tampoco se atribuye cobertura de variantes regionales a etiquetas base.

## 4. Criterio de derechos para nuevas fuentes

HPLT v3 declara que CC0 cubre el empaquetado del corpus, no la titularidad ni los derechos de cada texto subyacente. Por ello no se incorpora automáticamente como corpus de entrenamiento DATA-30: cada documento necesitaría una base de uso compatible y trazable.

Fuentes consultadas:
- https://hplt-project.org/datasets/v3.0
- https://opus.nlpl.eu/datasets/SUMMA

OPUS SUMMA declara CC0 y contiene un par inglés-ucraniano; la página consultada informa 88.229 tokens ucranianos y advierte que OPUS no es titular del contenido subyacente. Queda como candidato de evaluación de procedencia, no como adquisición ni entrenamiento completados.

## Estado de afirmaciones

- No se declara que Wikisource haya sido consumido por los tres optimizadores.
- No se declara que MOT haya superado la auditoría corregida.
- No se declara mejora de bits/byte, perplejidad, exactitud o robustez por variante.
- Los textos externos siguen siendo train-only y no pasan a ser corpus propio DATA-30.
