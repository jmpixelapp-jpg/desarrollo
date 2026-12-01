# Registro operativo por variante BCP 47 — adquisición auténtica (30 idiomas)

**Versión del catálogo:** 97 etiquetas objetivo / 30 idiomas.  
**Fecha de corte:** 2026-12-01.  
**Estado global:** seguimiento preparado; no acredita contacto, encargo, recepción ni adquisición.  
**Fuente del catálogo:** `src/multilingual-corpus-target-variants.ts`; reconciliar con los 30 manifiestos de Área 1 antes de cada recepción.

## Reglas del registro

- Una fila equivale a una variante objetivo, no a un idioma entero.
- El mínimo estructural se aplica a cada fila/variante: 3 documentos originales distintos, 3 fuentes independientes, 2 titulares/creadores, 2 géneros y presencia en development, validation y test. Para las 97 variantes son 291 documentos mínimos; no extrapolar entre tags.
- `NOT_REQUESTED` significa que no existe evidencia de solicitud/encargo. No equivale a «brief enviado».
- No introducir nombres, correos, contratos ni datos personales en GitHub. Usar referencias seudónimas y mantener los expedientes legales en custodia privada.
- Solo marcar `RECEIVED_PRIVATE` cuando exista archivo original auténtico en almacenamiento autorizado y ficha privada asociada.
- Solo registrar hash después de calcularlo sobre bytes originales; nunca usar valores de ejemplo.
- Una variante no se considera aceptada por compartir código base, escritura o país con otra.
- La aceptación requiere fuente original/encargo, derechos y privacidad aprobados, revisión lingüística independiente, evidencia de integridad y particiones sin fuga.
- Los documentos sintéticos de pruebas no cuentan como datos reales.

## Estados permitidos

`NOT_REQUESTED` → `BRIEF_READY` → `CREATOR_IDENTIFIED` → `COMMISSION_AGREED` → `RIGHTS_REVIEWED` → `RECEIVED_PRIVATE` → `PRIVACY_REVIEWED` → `STAGED_PENDING_REVIEW` → `LINGUISTIC_REVIEW_APPROVED` → `HASH_VERIFIED` → `READY_OFFLINE`.

No saltar estados ni inferirlos. Los bloqueos se anotan en la columna de observaciones con evidencia y fecha.

## Tablero de las 97 variantes

| Idioma | Nombre | Variante | Estado | Documentos originales | Creadores independientes | Derechos | Privacidad | Archivo/hash | Revisión lingüística | Observaciones |
|---|---|---|---|---:|---:|---|---|---|---|---|
| en | Inglés | `en` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| en | Inglés | `en-US` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| en | Inglés | `en-GB` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| en | Inglés | `en-CA` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| en | Inglés | `en-AU` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-Hans` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-Hant` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-Hans-CN` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-Hant-TW` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-Hant-HK` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-CN` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-TW` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| zh | Chino mandarín | `zh-HK` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| es | Español | `es` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| es | Español | `es-ES` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| es | Español | `es-MX` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| es | Español | `es-AR` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| es | Español | `es-419` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| fr | Francés | `fr` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| fr | Francés | `fr-FR` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| fr | Francés | `fr-CA` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| fr | Francés | `fr-BE` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| de | Alemán | `de` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| de | Alemán | `de-DE` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| de | Alemán | `de-AT` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| de | Alemán | `de-CH` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ru | Ruso | `ru` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ru | Ruso | `ru-RU` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ru | Ruso | `ru-UA` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ja | Japonés | `ja` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ja | Japonés | `ja-JP` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| pt | Portugués | `pt` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| pt | Portugués | `pt-BR` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| pt | Portugués | `pt-PT` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| it | Italiano | `it` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| it | Italiano | `it-IT` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| it | Italiano | `it-CH` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ar | Árabe | `ar` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ar | Árabe | `ar-EG` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ar | Árabe | `ar-SA` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ar | Árabe | `ar-MA` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ar | Árabe | `ar-AE` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ko | Coreano | `ko` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ko | Coreano | `ko-KR` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ko | Coreano | `ko-KP` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| nl | Neerlandés | `nl` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| nl | Neerlandés | `nl-NL` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| nl | Neerlandés | `nl-BE` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| hi | Hindi | `hi` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| hi | Hindi | `hi-IN` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| bn | Bengalí | `bn` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| bn | Bengalí | `bn-BD` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| bn | Bengalí | `bn-IN` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ur | Urdu | `ur` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ur | Urdu | `ur-PK` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ur | Urdu | `ur-IN` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| tr | Turco | `tr` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| tr | Turco | `tr-TR` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| pl | Polaco | `pl` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| pl | Polaco | `pl-PL` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| sv | Sueco | `sv` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| sv | Sueco | `sv-SE` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| sv | Sueco | `sv-FI` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| fa | Persa | `fa` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| fa | Persa | `fa-IR` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| fa | Persa | `fa-AF` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| id | Indonesio | `id` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| id | Indonesio | `id-ID` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| vi | Vietnamita | `vi` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| vi | Vietnamita | `vi-VN` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| el | Griego | `el` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| el | Griego | `el-GR` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| el | Griego | `el-CY` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| he | Hebreo | `he` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| he | Hebreo | `he-IL` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| uk | Ucraniano | `uk` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| uk | Ucraniano | `uk-UA` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ro | Rumano | `ro` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ro | Rumano | `ro-RO` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ro | Rumano | `ro-MD` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| cs | Checo | `cs` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| cs | Checo | `cs-CZ` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| th | Tailandés | `th` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| th | Tailandés | `th-TH` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| da | Danés | `da` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| da | Danés | `da-DK` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| no | Noruego | `no` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| no | Noruego | `no-NO` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| no | Noruego | `nb` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| no | Noruego | `nb-NO` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| no | Noruego | `nn` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| no | Noruego | `nn-NO` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ta | Tamil | `ta` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ta | Tamil | `ta-IN` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ta | Tamil | `ta-LK` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
| ta | Tamil | `ta-SG` | NOT_REQUESTED | 0 | 0 | No iniciado | No revisada | No recibido | — | Pendiente |
## Resumen inicial

- Idiomas objetivo: **30/30**.
- Variantes objetivo: **97/97**.
- Variantes con creador identificado: **0**.
- Variantes con encargo acreditado: **0**.
- Variantes con original recibido: **0**.
- Variantes con derechos revisados: **0**.
- Variantes con hash verificado: **0**.
- Variantes READY_OFFLINE: **0**.

## Primera tanda operativa

La prioridad de coordinación propuesta es piloto de escrituras distintas: `es-ES`, `zh-Hans-CN` / `zh-Hant-TW`, y `ar` (con variante dialectal explícita). Esta selección sirve para probar la cadena de custodia y las particularidades de escritura; **no** es una declaración de disponibilidad, representatividad ni adquisición. Los contactos y encargos siguen pendientes de ejecución por el responsable de Área 1.

### Evidencia requerida por cada recepción

1. Identificador seudónimo del creador y referencia de obra.
2. Declaración de originalidad y cadena de titularidad.
3. Instrumento de derechos firmado/aceptado y revisado fuera del repositorio.
4. Revisión de privacidad y confirmación de ausencia de datos personales no autorizados.
5. Archivo original inalterado, formato real, bytes y SHA-256.
6. Texto canónico, hash, longitudes y reporte de extracción/cobertura.
7. Etiqueta BCP 47, escritura ISO 15924, dirección y revisión lingüística.
8. Partición asignada por documento completo; mismo origen nunca aparece en particiones distintas.
9. Para gold: dos revisores independientes y adjudicación trazable.

El contenido privado y los archivos no deben subirse a este repositorio público. La integración Área 1→Área 3 acepta únicamente la evidencia serializada aprobada y referencias recuperables bajo permisos autorizados.


## Regla de procedencia exclusiva — aplicación al tablero (2026-12-01)

Este tablero solo admite documentos nuevos creados específicamente para el proyecto por el equipo o por creadores humanos bajo encargo expreso. Quedan fuera todos los textos/corpus preexistentes de terceros, aun si son públicos, CC0 o de licencia abierta, y toda traducción/adaptación/paráfrasis de obras ajenas. Las muestras compuestas por el asistente se mantienen fuera de los contadores de adquisición. La regla completa y la evidencia exigida constan en `docs/REGLA_ORIGEN_EXCLUSIVO_Y_PROCEDENCIA.md`.

**Corte:** las 97 filas permanecen `NOT_REQUESTED`, con 0 documentos originales humanos recibidos, 0 creadores acreditados, 0 expedientes de derechos revisados, 0 revisiones lingüísticas y 0 hashes de originales. No se ha demostrado contacto, encargo ni recepción en esta sesión. No se modifica ningún estado sin evidencia privada verificable. Las referencias a candidatos externos en documentación histórica no son fuentes elegibles ni tareas activas.
