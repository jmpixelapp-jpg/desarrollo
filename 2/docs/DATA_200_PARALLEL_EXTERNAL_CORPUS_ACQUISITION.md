# DATA-200 — adquisición paralela y descubrimiento de corpus externos

**Fecha:** 2026-12-06  
**Área:** exclusivamente DATA-30 (`2/`)  
**Rama de trabajo:** `work/data30-only-20261206`  
**Estado:** implementación y pruebas integradas; CI de build y suite completa de Área 2 aprobados en el HEAD `264ed3f93d173def790140e76d9355073252b395`.  
**Alcance negativo explícito:** este trabajo no modifica RUNTIME-30 (`1/`) ni COMPRENSIÓN-30 (`3/`).

## Objetivo operativo

Avanzar en paralelo en adquisición externa, cobertura lingüística, integridad, preparación, calidad, trazabilidad y documentación de DATA-30. Los corpus externos se mantienen separados del inventario de escritos originales propios, de los datos sintéticos y de los conjuntos históricos en cuarentena.

## Evidencia y decisiones verificadas

1. `PROJECT_PERMISSIONS.md` y DATA-159 autorizan la adquisición, preparación, desarrollo, entrenamiento y evaluación con recursos externos cuando los derechos y términos de cada fuente cubran la operación concreta. Las notas antiguas «reference-only» son históricas y no constituyen una prohibición global.
2. El registro actual de DATA-30 admite:
   - **Mozilla Common Voice Scripted Speech v27.0:** texto de `validated_sentences.tsv` exclusivamente, CC0-1.0, con evidencia y atestación por dataset/locale. No incorporar audio, identificadores de hablantes ni demografía.
   - **Wikisource:** solo tras revisión individual de obra, edición, jurisdicción, transcripción y licencia; el sitio no se considera globalmente de dominio público.
   - **PleIAs Common Corpus:** permanece bloqueado para adquisición full-text hasta resolver el límite técnico del lector Parquet y verificar integridad/hash del shard.
   - Los imports Tatoeba históricos no se reutilizan como autorización vigente para nuevas descargas.
3. Common Voice v27.0 se publicó con conjuntos en 295 idiomas. La documentación de Mozilla identifica `validated_sentences.tsv` y sus columnas de texto/validación. Esto hace que la fuente sea un candidato pertinente para ampliar cobertura, pero no demuestra que cada uno de los 97 tags de DATA-30 tenga un dataset exacto.
4. Mozilla Data Collective ofrece un catálogo REST público de metadatos. La descarga requiere API autenticada, aceptación previa de términos desde la interfaz y cumplimiento de los requisitos de acceso. No se eluden esos controles ni se aceptan términos en nombre del propietario.

## Implementación DATA-200

Se añadió `scripts/discover-common-voice-v27-candidates.mjs` y el comando:

```bash
npm run discover:common-voice-v27
```

El proceso:
- consulta únicamente el endpoint público del catálogo oficial;
- pagina resultados y valida el esquema básico;
- consulta además el endpoint público de detalle de cada candidato y exige coincidencia exacta de ID, nombre de release, locale, licencia y URL canónica;
- acepta como candidato solo nombre de release v27.0, licencia CC0-1.0, ID y URL canónica; solo conserva candidatos cuyo detalle público confirma esos mismos campos;
- compara el locale publicado con los 97 tags exactos del catálogo DATA-30;
- no infiere variantes regionales a partir de un idioma base;
- produce un informe privado en `2/.private-training-corpus/mozilla-common-voice/v27-discovery/`;
- marca todos los resultados como candidatos de metadatos, no como datasets aprobados;
- no descarga archivos, no procesa texto y no afirma cobertura adquirida.

Se añadieron pruebas unitarias para filtrado de licencia/release/URL, verificación cruzada del endpoint de detalle, paginación, deduplicación y ausencia de inferencia de tags regionales. La ejecución CI del PR #392 confirmó build/type-check de Área 2, auditoría de calidad, suite de pruebas de Área 2 y pruebas de integración Área 2→3 en estado SUCCESS. Las auditorías LitBank y StorySparkQA aparecen SKIPPED por sus condiciones de ejecución; no se contabilizan como validadas.

## Estado real al cierre de esta entrada

| Área | Estado comprobado |
|---|---|
| Autorización general de DATA-30 | Documentada y vigente |
| Importador Common Voice v27 texto-only | Ya existía en DATA-30 |
| Descubrimiento automatizado de metadatos | Implementación DATA-200 añadida; build y suite de Área 2 pasan en CI; ejecución real del descubridor pendiente |
| Cobertura exacta de 30 idiomas / 97 tags | Aún no medida por la nueva ejecución |
| Descarga de corpus Common Voice | No realizada en esta sesión |
| Preparación/importación de texto externo | No ejecutada en esta sesión |
| Entrenamiento de perfiles DATA-30 | No ejecutado en esta sesión |
| Wikisource por obra | Importador existente; requiere manifiestos revisados por obra |
| PleIAs | Bloqueo técnico documentado; sigue sin adquisición full-text |

No se declara que DATA-30 haya adquirido ni entrenado con un corpus nuevo. El nuevo script descubre candidatos de metadatos y deja preparado el siguiente paso verificable.

## Validación CI observada — PR #392

- Workflow de integración Área 2→3, ejecución `47631137563`, HEAD `264ed3f93d173def790140e76d9355073252b395`: SUCCESS.
- Build/type-check independiente de Área 2: SUCCESS.
- Auditoría de disponibilidad e integridad del intake original: SUCCESS.
- Auditoría de calidad de escritos originales y QA: SUCCESS.
- Suite de pruebas de Área 2 y suite de Área 3: SUCCESS.
- Pruebas de integración reales Área 2→3: SUCCESS.
- Auditorías LitBank y StorySparkQA: SKIPPED; no equivalen a aprobación de esas fuentes.
- El CI valida código, contratos y pruebas; no ejecuta la consulta del catálogo Common Voice ni demuestra adquisición, cobertura de corpus o entrenamiento externo.

## Próximos pasos — ejecución paralela

1. Ejecutar el descubrimiento público y conservar su informe privado; comparar los resultados contra los 97 tags exactos.
3. Para cada candidato, revisar la ficha específica, licencia, release, jurisdicción aplicable, restricciones de privacidad y presencia del archivo `validated_sentences.tsv`; solo entonces incorporar una atestación por locale al registro.
4. Coordinar la aceptación humana de términos y el acceso autenticado de Mozilla Data Collective. Tras disponer de acceso legítimo, descargar solo los archivos necesarios, validar tamaño/hash y preparar texto bajo el espacio privado.
5. Mejorar en paralelo el lector Parquet acotado de PleIAs: lectura por rangos/row-groups con límites estrictos, verificación del shard completo, atribución/licencia por fila y pruebas de integridad. Mantener el uso bloqueado hasta superar todas las comprobaciones.
6. Completar el inventario de Wikisource con obras candidatas en los idiomas objetivo; importar únicamente entradas con revisión de derechos por obra y tag.
7. Ejecutar preparación, normalización Unicode, segmentación, deduplicación, controles de calidad y reportes por idioma/tag; medir volumen y diversidad por género/dominio sin confundir cantidad de frases con cobertura lingüística.
8. Mantener actualizados el registro, los manifiestos, los reportes privados y la bitácora con commits, pruebas, errores, correcciones y próximos pasos.

## Criterios de aceptación

- No contar candidatos de catálogo como corpus descargados.
- No contar un locale base como cobertura de una variante regional sin evidencia exacta.
- No considerar un paquete descargado como importado hasta validar archivos, licencia, filtros, hashes y registros preparados.
- No incorporar corpus externos al inventario de originales propios ni a los 194 slots de autoría propia.
- No declarar entrenamiento, calidad o cobertura completados sin logs y métricas reproducibles.
- Mantener corpus brutos y artefactos privados fuera del repositorio público, salvo que una licencia permita expresamente redistribuirlos.


## Referencias técnicas públicas consultadas

- Mozilla Data Collective API: catálogo y detalle de datasets son endpoints públicos sin autenticación; la creación de descargas requiere API key y que el usuario haya completado perfil, aceptación de términos y requisitos de acceso: https://mozilladatacollective.com/api-reference/docs
- MediaWiki REST API: la ficha de página expone identificadores de página/revisión y la licencia configurada para la wiki; el HTML de una revisión puede recuperarse por ID: https://www.mediawiki.org/wiki/API:REST_API/Reference/en

Estas referencias describen la interfaz técnica, no sustituyen la revisión legal individual ni la evidencia del contenido de cada archivo.
