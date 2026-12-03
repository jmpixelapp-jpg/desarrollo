# DATA-107 — fijación verificable de versión para Tatoeba CC0

**Área:** 2 — adquisición y preparación de datos  
**Fecha:** 2026-12-03  
**Estado:** descarga y preparación verificadas por CI; artefacto agregado publicado; datos crudos no incorporados al repositorio.  
**Separación:** entrenamiento auxiliar privado; no modifica DATA-30 ni sus puertas.

## Brecha corregida

El descargador anterior aceptaba una versión suministrada por el operador, pero no comprobaba que el fichero recibido correspondiera a esa versión. Era posible guardar un CSV de una semana posterior bajo una carpeta con fecha antigua. También se necesitaba una cifra de tamaño verificable para detectar un cambio del export durante la descarga.

## Fuente oficial y snapshot observado

Tatoeba publica exportaciones semanales. Su página oficial indica que los exportes semanales se actualizan los sábados a las 06:30 UTC y documenta una colección separada de frases disponibles bajo CC0 1.0. El archivo CC0 tiene cuatro campos tabulados: ID de frase, código de idioma ISO 639-3, texto y fecha de última modificación.

- Índice oficial: https://downloads.tatoeba.org/exports/
- Página de descargas y descripción del formato: https://tatoeba.org/en/downloads
- Archivo único autorizado por este flujo: `sentences_CC0.csv`
- Snapshot observado en el índice el 2026-12-03: `28-Nov-2026 06:13`, 41.873.338 bytes.

La descarga estricta del workflow 47058612410 verificó la misma longitud y el SHA-256 del archivo. El CSV crudo permaneció en el workspace privado efímero del runner; el artefacto publicado contiene únicamente el informe agregado y los perfiles auxiliares.
La misma página oficial enumera los idiomas disponibles bajo CC0. Al contrastar esos nombres con los 30 idiomas base del catálogo del proyecto, Tatoeba aporta una fuente potencial para aproximadamente 20; el listado no presenta coreano (`ko`), urdu (`ur`), turco (`tr`), persa (`fa`), indonesio (`id`), vietnamita (`vi`), griego moderno (`el`), rumano (`ro`), tailandés (`th`) ni tamil (`ta`). Esta comparación se basa en los nombres publicados, y el número final de registros admitidos por idioma debe salir del informe generado tras descargar y filtrar el fichero real. Tatoeba CC0 no puede cerrar por sí solo la adquisición de los 30 idiomas.

## Fuente complementaria identificada — Common Voice Scripted Speech v27.0

El catálogo oficial de Mozilla Data Collective publica paquetes Scripted Speech v27.0 bajo CC0-1.0. La búsqueda del catálogo confirma los diez locales que faltan en el listado CC0 de Tatoeba:

| Idioma base | Locale publicado | Licencia | Tamaño publicado del paquete |
|---|---|---|---:|
| Coreano | `ko` | CC0-1.0 | 208,48 MB |
| Urdu | `ur` | CC0-1.0 | 5,79 GB |
| Turco | `tr` | CC0-1.0 | 2,79 GB |
| Persa | `fa` | CC0-1.0 | 10,46 GB |
| Indonesio | `id` | CC0-1.0 | 1,43 GB |
| Vietnamita | `vi` | CC0-1.0 | 462,06 MB |
| Griego | `el` | CC0-1.0 | 772,78 MB |
| Rumano | `ro` | CC0-1.0 | 1,08 GB |
| Tailandés | `th` | CC0-1.0 | 8,38 GB |
| Tamil | `ta` | CC0-1.0 | 8,58 GB |

Los tamaños son los que muestra el catálogo para los paquetes completos de cada locale, no el tamaño del archivo de texto `validated.tsv`. No se deben descargar ni retener los MP3 para esta tarea: la ruta de Área 2 lee exclusivamente la columna `sentence` de `validated.tsv` y descarta rutas, IDs de hablante y campos demográficos.

La disponibilidad de los diez locales es evidencia de catálogo, no evidencia de que los TSV hayan sido descargados o ingeridos. El siguiente procedimiento de importación ya existe:

```bash
npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root
```

Extrae los paquetes CC0 seleccionados en un directorio común conservando `<locale>/validated.tsv`. El escáner usa solo los tags del catálogo de 30 idiomas/97 variantes, e informa idiomas y tags presentes/faltantes. No cuenta los diez idiomas como adquiridos hasta aceptar filas reales de sus TSV.

Además, el campo de idioma es ISO 639-3, no un tag BCP 47 regional. Por ello el listado tampoco acredita las 67 variantes regionales; el importador deja esos tags como no demostrados salvo evidencia explícita exacta.

## Implementación

En `scripts/prepare-external-training-corpus.mjs`:

1. `parseTatoebaExportIndex(html)` exige una única fila válida para `sentences_CC0.csv`, convierte la fecha de modificación a `YYYY-MM-DD` y lee el tamaño esperado.
2. `--dataset-version latest` fija la carpeta de salida con la fecha observada en el índice. Una fecha explícita solo se acepta cuando coincide exactamente con el export disponible; no se permite etiquetar datos nuevos con una fecha antigua.
3. Antes de descodificar, la longitud HTTP anunciada, cuando existe, y la longitud real descargada deben coincidir con el tamaño del índice.
4. Después de transferir los bytes, se vuelve a consultar el índice. Si cambió la fecha o el tamaño mientras se descargaba, el lote se rechaza para evitar mezclar versiones.
5. Solo se utiliza el export CC0. No se sustituye por `sentences.csv`, `sentences.tar.bz2` ni otros exportes que incluyan material CC BY.
6. El informe privado conserva versión solicitada/efectiva, hora del índice, tamaño esperado/real, cabecera `Last-Modified`, `ETag`, host final, SHA-256, cobertura de 30 idiomas/97 tags y métricas holdout. El informe no incluye el texto fuente.
7. Los datos preparados y el modelo permanecen bajo `2/.private-training-corpus/`, fuera del repositorio.

## Cobertura lingüística y regional

El export usa códigos ISO 639-3. El mapeo a un idioma base no prueba por sí solo una variante BCP 47. El informe separa idiomas base presentes, tags presentes y variantes regionales probadas. Un alias como `por` solo prueba portugués base; no prueba `pt-BR`. Un idioma sin filas aceptadas permanece ausente. La presencia de frases tampoco significa volumen suficiente para entrenar un perfil.

## Ejecución

Descargar la versión que figure en el índice oficial y preparar el lote privado:

```bash
npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version latest
```

Para una repetición con versión fijada:

```bash
npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version 2026-11-28
```

El segundo comando falla deliberadamente cuando la fecha solicitada ya no coincide con el export oficial publicado.

## Pruebas añadidas

- Lectura de la fecha y tamaño desde una fila del índice oficial.
- Rechazo de filas ausentes, duplicadas, fechas imposibles y tamaños fuera de límite.
- Fijación automática de `latest` y rechazo de fechas solicitadas que no coinciden.
- Cobertura base y regional sin inferencia de dialecto.
- Los fixtures verifican el parser y las reglas; no cuentan como descarga de corpus real.

## Resultado real de adquisición y evaluación provisional

La ejecución estricta de GitHub Actions **47058612410** completó la descarga, validación y preparación del snapshot oficial **2026-11-28**. El índice oficial registró `sentences_CC0.csv` con 41.873.338 bytes; el archivo descargado coincidió con esa longitud y con el SHA-256 registrado.

- Registros aceptados: **86.952**; rechazados: **475.361**; textos duplicados: **0**.
- Cobertura observada: **20 idiomas base**; todos los registros admitidos son CC0-1.0.
- Perfiles entrenados provisionalmente por volumen suficiente: `bn`, `en`, `fr`, `ru`, `uk`.
- Los otros 15 idiomas con registros se conservan como bajo volumen; no se declara un perfil fiable para ellos.
- Sin audio, identificadores de hablante ni metadatos demográficos; el informe no contiene texto fuente.
- Evaluación holdout determinista del 10%: 8.921 documentos puntuados, 8.743 aciertos top-1, exactitud global **98,0047%** y macro-promedio **98,1121%**, solo en los cinco idiomas con perfil evaluable. Resultado provisional, no gold ni prueba de comprensión semántica.

Artefacto CI publicado: `tatoeba-cc0-auxiliary-model-and-report-2026-11-28` (workflow 47058612410). Incluye solo `preparation-report.json` y `character-ngram-profiles.json`; no contiene el CSV crudo.

El SHA-256 verificado es `57c16a549ae0d3edf9f9adb3a2a45adeb8eb1e9c664f7cfcfd68ea17989d1460`. La adquisición no modifica DATA-30 ni acredita variantes regionales. Tatoeba sigue siendo una fuente auxiliar de frases, no un corpus narrativo ni un sustituto de los escritos propios.
