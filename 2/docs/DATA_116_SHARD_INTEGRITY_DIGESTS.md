# DATA-116 — huellas SHA-256 por shard del corpus

**Área:** 2 — adquisición y preparación de datos  
**Estado:** CI aprobada en la PR #123; se registran las ejecuciones del HEAD de código `90c28ed803cdea5601a21b0f6a91d358a8c8b2ee`.  
**Alcance:** exclusivamente el auditor global de escritos originales.

## Objetivo

Hacer verificable la integridad de cada archivo JSONL inspeccionado por el auditor global. El recibo agregado ya informaba ruta relativa, número de registros y tamaño en bytes; ahora incluye una huella SHA-256 calculada sobre los bytes exactos del archivo leído.

## Cambio implementado

- `readJsonl` calcula SHA-256 directamente sobre el búfer UTF-8 original, después de leer el archivo y antes de procesar sus registros.
- Cada elemento de `files` publica `sha256`, junto con `path`, `documents` y `bytes`.
- El informe declara `fileDigestAlgorithm: "SHA-256"`.
- La prueba automatizada calcula de nuevo el hash de los bytes exactos de una fixture JSONL y compara el resultado con el recibo del auditor.

## Privacidad y procedencia

La huella se refiere al **archivo completo**, no a un manuscrito individual. El informe sigue sin incluir texto fuente, IDs de documento, IDs de fuente ni hashes individuales de texto. No se modifica la clasificación de autoría: los escritos generados con asistencia de IA siguen siendo originales sintéticos del proyecto, no escritura humana certificada ni gold.

## Verificación

Desde la raíz del repositorio:

```bash
npm --prefix 2 run build
node --test 2/tests/audit-owned-written-corpus.test.mjs
npm --prefix 2 run audit:owned-written-corpus -- --acquire --no-report
```

La última orden vuelve a ejecutar la adquisición de todos los archivos `original-written-*` encontrados bajo `2/data`, sin guardar un informe nuevo. Para conservar el recibo agregado en su ruta predeterminada, omitir `--no-report`.

## CI confirmada

La implementación de código y su prueba se validaron en el HEAD indicado arriba:

- Área 2→3, workflow [47168403594](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47168403594): **success**; Área 2 **1.144/1.144**, Área 3 **2.303/2.303**, integración **16/16**.
- Transversal 1→2→3, workflow [47168403645](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47168403645): **success**; las tres compilaciones, suites, auditorías y la integración transversal finalizaron en success.
- El nuevo caso de DATA-116 forma parte de la suite de Área 2 aprobada.

## Criterios de aceptación

1. Cada JSONL inspeccionado tiene una huella SHA-256 reproducible desde sus bytes exactos.
2. Alterar cualquier byte del archivo cambia su huella.
3. Las pruebas comprueban el hash calculado, la ruta, el tamaño y la ausencia de texto fuente y hashes por manuscrito en el informe.
4. No se acepta esta mejora como evidencia de revisión nativa, autenticidad humana, calidad literaria, comprensión semántica ni cobertura dialectal.
5. No cambia ninguna puerta G-DATA-30/G-EXTRACT-30 ni habilita la fase de interpretación.

## Límite de la entrega

Esta mejora hace auditable la integridad de los shards inspeccionados; no descarga por sí misma fuentes humanas ni elimina las brechas de corpus humano autorizado y revisión lingüística. Es un incremento técnico de trazabilidad, no un cierre de DATA-30.
