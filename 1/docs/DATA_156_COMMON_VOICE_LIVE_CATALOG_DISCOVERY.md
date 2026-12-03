# DATA-156 — descubrimiento live del catálogo Common Voice 27.0

**Área:** Carpeta 1  
**Rama:** `main`  
**Fecha de activación:** 2026-12-03  
**Estado al activar:** consulta de metadatos solicitada; resultados aún no observados.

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
