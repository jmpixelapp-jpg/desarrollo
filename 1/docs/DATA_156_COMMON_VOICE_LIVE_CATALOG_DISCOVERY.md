# DATA-156 — descubrimiento live del catálogo Common Voice 27.0

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha registra una operación, adquisición, auditoría, métrica o procedimiento anterior para material externo. La política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue una restricción histórica y quedó supersedida como prohibición general por la autorización transversal de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) del 2026-12-06. Esta ficha registra una exploración anterior; no habilita automáticamente Common Voice ni modifica las restricciones específicas de entrenamiento RUNTIME-30. Los archivos y cifras históricas no son corpus activo ni recursos reutilizables. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha de activación:** 2026-12-03  
**Estado:** descubrimiento del catálogo completado; 27 fichas exactas localizadas, sin descargas ni importaciones.

## Objetivo

Consultar el catálogo público de Mozilla Data Collective para localizar paquetes oficiales de Common Voice Scripted Speech 27.0 con licencia CC0-1.0, comparando locale exacto con los 30 idiomas base del proyecto.

## Resultado live — 2026-12-03

Workflow [Área 1 #349](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47034515352): **success**. La suite de Área 1, build, typecheck, auditoría de paquetes propios y verificación de muestras también pasaron antes de la consulta.

- Catálogo comunicado y leído: **410 / 410 fichas**.
- Coincidencias exactas release 27.0 + ASR + CC0-1.0 + locale base: **27 / 30 idiomas**.
- Idiomas con paquete exacto: `ar, bn, cs, da, de, el, en, es, fa, fr, he, hi, id, it, ja, ko, nl, pl, pt, ro, ru, ta, th, tr, uk, ur, vi`.
- Candidatos regionales separados: **4** — `sv-SE` para sueco y `zh-CN`, `zh-HK`, `zh-TW` para chino.
- Sin coincidencia exacta en esta consulta: `no, sv, zh`.
- Archivos descargados: **0**. Registros adquiridos/importados/auditados/entrenados desde Common Voice: **0**.

El resultado no prueba que no existan paquetes en otras releases o plataformas. En particular, no se convierte `sv-SE` en sueco base ni los tres locales chinos en un paquete `zh` unificado. Tampoco se atribuye al noruego `nb` sin una coincidencia presente y revisión explícita.

### Fichas exactas encontradas

| Idioma | Ficha pública | Estado |
|---|---|---|
| `ar` | [cmu5wom3z00ceo107guxtg4xa](https://mozilladatacollective.com/datasets/cmu5wom3z00ceo107guxtg4xa) | Candidato; descarga pendiente |
| `bn` | [cmu5kut0d00pomh07yay2f34r](https://mozilladatacollective.com/datasets/cmu5kut0d00pomh07yay2f34r) | Candidato; descarga pendiente |
| `cs` | [cmu5wz04e00eenq07xy4d6rhz](https://mozilladatacollective.com/datasets/cmu5wz04e00eenq07xy4d6rhz) | Candidato; descarga pendiente |
| `da` | [cmu5unqiw008jnq079btgdfgm](https://mozilladatacollective.com/datasets/cmu5unqiw008jnq079btgdfgm) | Candidato; descarga pendiente |
| `de` | [cmu5ktqhe00pgmh07p1xamabd](https://mozilladatacollective.com/datasets/cmu5ktqhe00pgmh07p1xamabd) | Candidato; descarga pendiente |
| `el` | [cmu62fru800nko107kvyi4hrc](https://mozilladatacollective.com/datasets/cmu62fru800nko107kvyi4hrc) | Candidato; descarga pendiente |
| `en` | [cmu5jplf300nwmh07iqvk9leo](https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo) | Candidato; descarga pendiente |
| `es` | [cmu5kitx700pemi073feoiqqu](https://mozilladatacollective.com/datasets/cmu5kitx700pemi073feoiqqu) | Candidato; descarga pendiente |
| `fa` | [cmu5xazgy00finq074vaqo1b3](https://mozilladatacollective.com/datasets/cmu5xazgy00finq074vaqo1b3) | Candidato; descarga pendiente |
| `fr` | [cmu5kub4600pkmh078n7n5ogl](https://mozilladatacollective.com/datasets/cmu5kub4600pkmh078n7n5ogl) | Candidato; descarga pendiente |
| `he` | [cmu5pryjm010xmi07rcfd1gs1](https://mozilladatacollective.com/datasets/cmu5pryjm010xmi07rcfd1gs1) | Candidato; descarga pendiente |
| `hi` | [cmu5vlext009to107ev1s9lk8](https://mozilladatacollective.com/datasets/cmu5vlext009to107ev1s9lk8) | Candidato; descarga pendiente |
| `id` | [cmu5wcato00cknq07yjnu14e0](https://mozilladatacollective.com/datasets/cmu5wcato00cknq07yjnu14e0) | Candidato; descarga pendiente |
| `it` | [cmu5xagm300dyo1075qdhf20m](https://mozilladatacollective.com/datasets/cmu5xagm300dyo1075qdhf20m) | Candidato; descarga pendiente |
| `ja` | [cmu5xbhnf00fmnq07z9p3aa70](https://mozilladatacollective.com/datasets/cmu5xbhnf00fmnq07z9p3aa70) | Candidato; descarga pendiente |
| `ko` | [cmu5rwtaf003dnq07e7n3q6tf](https://mozilladatacollective.com/datasets/cmu5rwtaf003dnq07e7n3q6tf) | Candidato; descarga pendiente |
| `nl` | [cmu62gjbl00nso107n7ct8dyl](https://mozilladatacollective.com/datasets/cmu62gjbl00nso107n7ct8dyl) | Candidato; descarga pendiente |
| `pl` | [cmu5wsxwp00e0nq07m8v0274j](https://mozilladatacollective.com/datasets/cmu5wsxwp00e0nq07m8v0274j) | Candidato; descarga pendiente |
| `pt` | [cmu5wui2w00e8nq07idithpm6](https://mozilladatacollective.com/datasets/cmu5wui2w00e8nq07idithpm6) | Candidato; descarga pendiente |
| `ro` | [cmu5w65wf00ccnq07n7jxral6](https://mozilladatacollective.com/datasets/cmu5w65wf00ccnq07n7jxral6) | Candidato; descarga pendiente |
| `ru` | [cmu5x45pn00dao107j4o9w2yv](https://mozilladatacollective.com/datasets/cmu5x45pn00dao107j4o9w2yv) | Candidato; descarga pendiente |
| `ta` | [cmu5x7cbc00dqo1071wdidlpf](https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf) | Candidato; descarga pendiente |
| `th` | [cmu5x5tj000f2nq0755h8qcy5](https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5) | Candidato; descarga pendiente |
| `tr` | [cmu5wkah500c2o10719lem8m8](https://mozilladatacollective.com/datasets/cmu5wkah500c2o10719lem8m8) | Candidato; descarga pendiente |
| `uk` | [cmu5wgebl00d0nq07ktip1i6c](https://mozilladatacollective.com/datasets/cmu5wgebl00d0nq07ktip1i6c) | Candidato; descarga pendiente |
| `ur` | [cmu5x1w3400cyo107st8cgsoq](https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq) | Candidato; descarga pendiente |
| `vi` | [cmu5vci3w00agnq07hy4nbauv](https://mozilladatacollective.com/datasets/cmu5vci3w00agnq07hy4nbauv) | Candidato; descarga pendiente |

## Alcance de la ejecución

- Leer metadatos públicos del catálogo mediante paginación controlada.
- Aceptar como coincidencia exacta solo paquete oficial, tarea ASR, release 27.0, licencia CC0-1.0 y locale igual al código base del proyecto.
- Registrar los locales regionales como candidatos separados; nunca convertirlos automáticamente en paquetes del idioma base.
- Registrar ID, URL de ficha, tamaño publicado, checksum disponible y fecha del catálogo, si la ficha los proporciona.
- No iniciar sesión, aceptar términos, pedir enlaces de descarga ni descargar archivos.

## Puertas antes de cualquier importación

Un resultado de catálogo no equivale a corpus. Antes de importar se debe descargar manualmente el paquete exacto desde el portal oficial, verificar SHA-256, release, locale, licencia y partición `train`; pasar el auditor del importador; conservar solo las transcripciones y procedencia mínima; descartar identificadores de hablantes, audio, rutas de clips y datos demográficos. `dev` y `test` permanecen excluidos del entrenamiento.

## Contabilidad

Los resultados de esta consulta se contabilizan como candidatos encontrados. No suman registros adquiridos, importados, auditados ni entrenados y no aumentan la cobertura real 30/30. Los resultados exactos y regionales se informarán por separado.

## Separación de fuentes

Common Voice contiene transcripciones de habla espontánea/leída y no representa por sí solo prosa literaria. Se mantiene separado de Tatoeba y de los borradores originales asistidos por IA. La importación futura debe conservar la licencia/procedencia individual del paquete.

## Revalidación del catálogo — 2026-12-03 (DATA-169)

La consulta se repitió con el workflow [Área 1 #47051714428](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47051714428) en el commit que también actualizó el snapshot de catálogo. Resultado: **410/410** metadatos leídos, **27** coincidencias exactas, **4** candidatos regionales y **3** códigos sin coincidencia exacta (`no`, `sv`, `zh`). El archivo `data/external-corpus/common-voice-v27-availability.json` quedó fechado el 3 de diciembre de 2026. No se descargaron paquetes ni se importaron transcripciones. El resultado no altera la contabilidad de corpus Common Voice, que permanece en cero hasta la importación local del propietario.
