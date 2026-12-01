# Puerta de admisión estricta de evidencia de corpus — Área 3

**Versión inicial documentada:** 0.2.0; versión vigente: 0.6.0  
**Fecha:** 2026-11-30  
**Alcance:** contrato de consumo de evidencias serializadas de Área 1.  
**Estado de adquisición:** 0/30 idiomas acreditados con corpus real completo; Puerta A abierta; Fase B bloqueada.

## Objetivo

Evitar que una plantilla vacía, una muestra sintética, un documento traducido o un manifiesto incompleto cuente como adquisición real para un idioma. El evaluador examina declaraciones recibidas; no descarga ni abre originales, no recalcula hashes, no autentica revisores y no decide legalmente si una licencia es suficiente.

## Controles 0.2.0

- `recordKind = single-language` y `goldBaseLanguages = [language]`; registros mixtos o de idioma desconocido no cuentan como corpus monolingüe.
- `rightsBasis` y `dataClassification` no pueden ser `synthetic`.
- `owned-nonpersonal` requiere `author-owned` o `direct-permission`; `public-nonpersonal` requiere `public-domain` u `open-license`.
- `deidentified` exige `piiDisposition = redacted`.
- La variante debe tener forma sintáctica BCP 47 y empezar por el código base del registro.
- Cada escritura debe tener forma canónica ISO 15924; no se admiten duplicados.

El umbral anterior permanece: tres documentos originales independientes, dos titulares/fuentes independientes, dos géneros/registros, tres particiones sin fuga documental, original recuperable, derechos y privacidad aprobados, dos revisores gold, adjudicación, digests verificados y extracción completa.

## Relación con el manifiesto de Área 1

LNG-003D 1.1.0 contiene `kind`, `goldBaseLanguages`, `rightsBasis`, `dataClassification` y `piiDisposition`; estos campos deben transportarse al DTO de Área 3. Los campos `sourceOrigin` y `goldAdjudicated` no se expresan independientemente en el manifiesto consultado: Área 1 debe emitir attestations explícitas, versionadas y verificables. No inferir originalidad por idioma ni adjudicación por mera presencia de dos revisores.

Separar proveedor de fuente y titular de derechos cuando sean entidades distintas.

## Límites

- BCP 47 se comprueba sintácticamente, no contra el registro IANA.
- ISO 15924 se comprueba por forma canónica, no contra una versión oficial del registro.
- Los estados de derechos, privacidad, originalidad, hash, gold y disponibilidad siguen siendo declaraciones del productor. `candidate-ready` solo significa preparado para revisión independiente.
- Los fixtures sintéticos prueban el flujo de control; no son corpus ni evidencia de adquisición.

## Siguiente paso

Solicitar a Área 1 un DTO versionado con todos los campos requeridos y paquetes serializados de evidencia vinculados a corpus auténticos y producidos por el lector real. Contrastar originales y custodia sin imports entre áreas, y repetir el procedimiento para cada idioma. No pasar a interpretación hasta 30/30.


## Validación CI observada — readiness 0.2.0

La primera ejecución del evaluador falló en typecheck por límites de índices potencialmente indefinidos. Se corrigió con el helper local `at(position)`; no se modificó ni relajó el perfil TypeScript.

**Commit validado:** `adef76233c454a95fdf99d9af959792a18fa0cf2`.

| Workflow | Resultado |
|---|---|
| Área 3 quality #46552439233 | SUCCESS — typecheck/build, 1120/1120 |
| Área 2→3 #46552439047 | SUCCESS — Área 2 699/699, Área 3 1120/1120, integración 15/15 |
| Global 1→2→3 #46552439067 | SUCCESS — Área 1 892/892, Área 2 699/699, Área 3 1120/1120, integración 21/21 |

Estas suites validan el software y sus fixtures, no los originales, su custodia, licencias ni gold labels. La cobertura de corpus reales sigue siendo 0/30; no se abre interpretación.


## Cobertura de variantes — readiness 0.4.0

La preparación por idioma ya no debe ocultar la falta de variantes regionales o de escritura. El productor puede declarar `targetVariantTagsByLanguage` a partir del `targetVariantTags` real del manifiesto de paquete de Área 1. El consumidor valida BCP 47, rechaza registros fuera del alcance y enumera variantes objetivo, cubiertas y ausentes.

Un idioma solo supera la comprobación de variantes si cada tag declarado aparece en al menos un documento independiente aceptado. Si no se entrega el mapa, la cobertura queda `not-scoped`, nunca se presume completa. Este control mide presencia documental por variante; no sustituye la revisión humana de representatividad, calidad gold ni diversidad dialectal.


## Política exclusiva de originales del proyecto — readiness 0.6.0

La política de adquisición del propietario excluye obras preexistentes de terceros, incluso si son de dominio público o tienen licencia abierta. El evaluador estructural ya no acepta `public-domain`, `open-license` ni `public-nonpersonal` como base de corpus propio.

Solo se admiten estructuralmente:
- `author-owned` con clasificación `owned-nonpersonal` o `deidentified`;
- `direct-permission` con clasificación `owned-nonpersonal` o `deidentified`.

La clasificación `deidentified` sigue exigiendo `piiDisposition = redacted`. Esta puerta no acredita que una declaración de titularidad o permiso sea auténtica: requiere revisión documental privada y verificación independiente. Los fixtures de prueba continúan siendo sintéticos y no cuentan como corpus.

La implementación incrementa `MULTILINGUAL_CORPUS_READINESS_VERSION` a `0.6.0`. El contrato serializado no cambia; sí cambia la política de admisión del consumidor.


## Regresión detectada y corrección — 2026-12-01

La primera ejecución de CI tras endurecer la admisión encontró:
- una aserción de regresión que esperaba los identificadores históricos de diagnóstico para derechos/clasificación; se conservaron esos identificadores para compatibilidad, manteniendo además el nuevo motivo específico de exclusión de terceros;
- una prueba preexistente de expansión regional que infería incorrectamente el idioma base de etiquetas chinas con subtag de escritura (`zh-Hans`, `zh-Hant`). La prueba ahora reconoce `zh` como idioma base, sin cambiar los textos ni su estado.

El typecheck de Área 3 pasó. La suite detectó inicialmente 2 fallos de prueba; las dos causas se corrigieron en commits posteriores. Pendiente una nueva ejecución completa de CI sobre el último HEAD para certificar el resultado.


## Segunda revisión de regresiones CI — 2026-12-01

La segunda ejecución de la suite volvió a señalar dos expectativas incorrectas, no fallos de compilación: (1) el test de exclusión de terceros esperaba códigos diagnósticos que no eran los códigos históricos conservados por el evaluador; se alinearon las aserciones con `rights-basis-invalid-or-synthetic` y `data-classification-invalid-or-synthetic`; (2) la prueba de longitud mínima aplicaba 40 puntos de código a todos los idiomas, lo que rechazaba un microtexto chino breve aunque su cobertura Unicode fuera correcta. La prueba ahora usa un umbral explícito menor para `zh`, manteniendo el mínimo original para los demás idiomas. Esta corrección solo ajusta la prueba; no aumenta ni promueve textos semilla a corpus humano.


## CI del HEAD correctivo — 2026-12-01

Para el HEAD `44f773c58280b9ecd49d654e2e4dcdadd341af9a`:
- Área 3: **SUCCESS**, typecheck y build correctos; suite **1162/1162**.
- Integración Área 2→3: typecheck/build correctos; suite de Área 3 **1162/1162** e integración real **15/15**; el workflow global de esa ruta termina FAILURE por tres tests unitarios de Área 2 (`area1-live-lexicon-ingestion`, `area1-local-corpus-scan`, `source-orthography-unicode-jsonl-ingestion`).
- Integración global 1→2→3: typecheck/build de las tres áreas correctos; Área 3 **1162/1162** e integración real **21/21**. Las suites de Área 1 y Área 2 fallan con 3 pruebas cada una, fuera del alcance de esta rama.

Estos resultados acreditan validación técnica de Área 3 y de los puentes de integración, no adquisición empírica ni validación lingüística humana. Repetir CI tras cualquier cambio posterior.
