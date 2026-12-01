# Registro operativo de recepción de datos originales — 30 idiomas

**Fecha de apertura:** 2026-11-30  
**Fase:** LNG-011B.2 — preparación de recepción local y encargos  
**Estado:** tablero de trabajo; no acredita contacto, recepción ni adquisición.  
**Herramienta de recepción:** `1/scripts/stage-own-language-resource.mjs`  
**Auditor:** `npm --prefix 1 run audit:own-data`

## 1. Estados normalizados

Cada lote por idioma debe avanzar con evidencia independiente por cada recurso:
`NOT_REQUESTED` → `BRIEF_READY` → `CREATOR_IDENTIFIED` → `COMMISSION_AGREED` → `RIGHTS_REVIEWED` → `RECEIVED_PRIVATE` → `PRIVACY_REVIEWED` → `STAGED_PENDING_REVIEW` → `LINGUISTIC_REVIEW_APPROVED` → `HASH_VERIFIED` → `READY_OFFLINE`.

Un paso no se marca como completado por haber escrito el procedimiento. La firma de contrato y los datos personales se conservan fuera del repositorio. La adquisición de un recurso externo no se transforma en paquete propio por ingresarlo en el CLI: el origen debe ser `project-authored` o `project-commissioned`.

## 2. Tablero por idioma

| Código | Idioma | Brief | Creador(es) | Encargo/derechos | Recepción | Recursos | READY_OFFLINE |
|---|---|---|---|---|---|---:|---|
| en | Inglés | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| zh | Chino mandarín | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| es | Español | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| fr | Francés | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| de | Alemán | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| ru | Ruso | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| ja | Japonés | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| pt | Portugués | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| it | Italiano | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| ar | Árabe | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| ko | Coreano | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| nl | Neerlandés | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| hi | Hindi | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| bn | Bengalí | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| ur | Urdu | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| tr | Turco | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| pl | Polaco | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| sv | Sueco | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| fa | Persa | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| id | Indonesio | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| vi | Vietnamita | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| el | Griego | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| he | Hebreo | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| uk | Ucraniano | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| ro | Rumano | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| cs | Checo | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| th | Tailandés | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| da | Danés | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| no | Noruego | LISTO | No localizado | No iniciado | No recibido | 0 | No |
| ta | Tamil | LISTO | No localizado | No iniciado | No recibido | 0 | No |

## 3. Primer lote de ejecución

El primer lote no se elige por facilidad técnica, sino por disponibilidad demostrable de creadores, variantes y derechos. Orden de preparación de la hoja de trabajo: es, en, pt, fr, de, zh, hi, ar, ur, bn, ta, ja, ko, ru, tr, id, vi, fa, he, uk, ro, cs, pl, nl, sv, da, no, el, it, th. Este orden no modifica el catálogo oficial ni constituye un ranking de calidad.

Por cada idioma se abre un expediente privado, pero la cobertura se mide por cada una de las 97 variantes BCP 47. El mínimo técnico de arranque es de tres documentos originales distintos, tres fuentes independientes, dos titulares/creadores, dos géneros y las tres particiones por variante (development, validation y test): 291 documentos mínimos en total. Este piso no sustituye la cobertura ampliada de familias lingüísticas. Ver el plan operativo actualizado y la matriz de mínimos por idioma.

## 4. Control de integridad y seguridad

- No subir manuscritos, contratos, identificadores ni datos de autores a GitHub público.
- No colocar corpus en `3/docs`; los archivos propios se reciben localmente en Área 1 bajo las rutas que establece su intake.
- No copiar Common Voice, Leipzig, UD, OPUS, Wikipedia ni CLDR a `own-language-packs`.
- No aceptar traducciones automáticas como originales.
- No marcar `READY_OFFLINE` hasta que el auditor local haya verificado los bytes y la cobertura completa por variante.
- Un archivo recibido con revisión pendiente no aumenta el contador de paquetes completos.

## 5. Estado medido en el repositorio al abrir este registro

Se consultaron los 30 manifiestos del registro `OWN-LANGUAGE-PACKS-30`: todos existen y todos declaran `resources: []`. Resultado: 30/30 fichas vacías, 0 recursos registrados, 0 paquetes READY_OFFLINE. El registro maestro conserva `status: tracking-only`.

No se ejecutó el auditor local porque esta sesión no dispone de los archivos locales del repositorio ni de los documentos de los autores. La lectura de manifiestos remotos no sustituye la verificación local de hashes.

## Extensión de control — cobertura de 97 variantes (actualización 2026-12-01)

El catálogo reconciliado contiene 97 etiquetas BCP 47 en 30 idiomas, incluidas `nb` y `nn` como variantes noruegas diferenciadas. El mínimo de recepción se aplica a cada etiqueta: 3 documentos, 3 fuentes independientes, 2 titulares y 2 géneros por variante (291 documentos para el catálogo actual). El tablero por idioma no sustituye el seguimiento por variante. El registro operativo completo está en `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md`. Estado medido: 0/97 variantes con originales aceptados. Los recursos deben declarar la etiqueta observada; no inferirla por país o por idioma base. El campo BRIEF=LISTO indica que existe una plantilla preparada, no que se haya enviado ni que exista un creador contactado.
