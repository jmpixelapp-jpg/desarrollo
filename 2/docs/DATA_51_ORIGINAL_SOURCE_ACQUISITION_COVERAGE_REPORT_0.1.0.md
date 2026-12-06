> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** la columna histórica `pending-human-review` no debe convertirse en una puerta de revisión lingüística humana. El asistente de IA realiza la evaluación por idioma/variante según DATA-189. La revisión de autoría, derechos, privacidad y autenticidad de firmas se registra por separado. Este informe y su CLI todavía requieren migración de estados/campos para distinguir: recibido, estructuralmente íntegro, derechos/privacidad verificados y evaluación IA completada. No inferir calidad lingüística del estado estructural.

# DATA-51 — informe operativo de brechas de adquisición original (0.1.0)

**Área:** 2 — adquisición original en 30 idiomas  
**Paquete:** 0.16.0  
**Implementación:** `scripts/report-original-source-coverage.mjs`  
**Pruebas:** `tests/report-original-source-coverage.test.mjs`  
**Entrada:** `auditOriginalSourceIntake` de `scripts/audit-original-source-intake.mjs`

## Objetivo

Convertir la auditoría del workspace privado en una cola operativa legible por idioma, variante y familia. El informe reconstruye los 30 idiomas base, los 97 tags del catálogo y los 194 slots independientes (97 × literatura/diálogo). Para cada slot muestra estado, cantidad de documentos, mínimo estructural, requisitos pendientes y siguiente acción.

DATA-51 no crea textos, no traduce, no llena espacios, no autentica autores y no aprueba recursos. Utiliza únicamente los estados calculados por el preflight existente.

## Ejecución

Desde la raíz del repositorio:

```sh
npm --prefix 2 run report:original-coverage -- --project-id motor-literario-local
```

Guardar un informe Markdown privado:

```sh
npm --prefix 2 run report:original-coverage -- --project-id motor-literario-local --format markdown --output ./reports/original-acquisition-coverage.md
```

Formato JSON para procesamiento:

```sh
npm --prefix 2 run report:original-coverage -- --project-id motor-literario-local --format json --output ./reports/original-acquisition-coverage.json
```

Formato TSV para hojas de cálculo:

```sh
npm --prefix 2 run report:original-coverage -- --project-id motor-literario-local --format tsv --output ./reports/original-acquisition-coverage.tsv
```

La ruta predeterminada del workspace es `2/.private-source-intake`; puede cambiarse con `--workspace RUTA`. La salida `--output` se crea de forma exclusiva y no sobrescribe informes existentes. Los formatos contienen una fila por slot/familia y un resumen por idioma.

## Lectura de estados

| Estado | Significado | Acción |
|---|---|---|
| `not-received` | No hay payload en el slot. | Recibir originales propios para esa variante y familia. |
| `partial` | Hay payload pero falla uno o más requisitos estructurales. | Resolver exactamente los requisitos pendientes del preflight. |
| `blocked` | Existe un problema de integridad o coherencia. | Resolver el bloqueo sin sobrescribir los bytes recibidos. |
| `pending-human-review` | Se alcanzó el mínimo estructural, pero la revisión sigue pendiente. | Obtener revisión competente real y evidencia de dos revisores independientes. |
| `pending-signature-verification` | La revisión declara aprobación, pero falta completar la verificación criptográfica. | Ejecutar el flujo de firmas del proyecto. |

Una variante solo se considera con dos familias estructuralmente completas cuando literatura y diálogo alcanzan ambos mínimos. Eso sigue siendo un resultado de preflight, no acreditación de autoría, calidad lingüística o gold.

## Privacidad y procedencia

El reporte excluye texto fuente, IDs internos, hashes de los recursos, referencias personales y contenido de manuscritos. Incluye solo códigos de idioma/tag, familia, estado, conteos, requisitos genéricos y acciones. No cambia los archivos del workspace.

Las cifras son datos efectivamente observados por el preflight local. Un slot vacío sigue como `not-received`; fixtures sintéticos, traducciones de una semilla o borradores asistidos por IA no se presentan como corpus humano original. El informe declara explícitamente:

- `humanAuthorshipAuthenticated: false`
- `rightsReviewAuthenticated: false`
- `signatureVerificationPerformed: false`
- `productIntakeEligible: false`
- `gateEffect: none`
- G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.

Los códigos de salida conservan el comportamiento del preflight: 0 íntegro, 2 bloqueado, 3 vacío, 4 parcial o pendiente. El informe puede haberse escrito correctamente aunque el resultado indique que no hay datos.

## Pruebas

La suite comprueba el workspace vacío 30/97/194, la separación de las dos familias, resumen de 30 idiomas, cola TSV de 194 filas, salida Markdown, slot recibido con revisión humana pendiente, variantes parcialmente cubiertas, rechazo de cobertura incompleta/slots duplicados, validación de argumentos y protección contra sobrescritura.

Los fixtures del test solo verifican el comportamiento del reporte. No son documentos de adquisición y no se almacenan en el repositorio como corpus productivo.

## Límite explícito

DATA-51 mejora la observabilidad y priorización de la recepción, pero no aporta por sí solo ningún documento original. No eleva la cobertura humana. El siguiente trabajo consiste en incorporar material auténtico creado por el proyecto y revisar las brechas concretas que devuelva el informe, primero por variante y luego por las 30 lenguas. No comenzar interpretación hasta superar las puertas P0.
