# DATA-157 — evidencia CI de corpus original e ingreso de fuentes humanas

**Área:** 2 — DATA-30  
**Ejecución de evidencia:** workflow [47264106859](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47264106859)  
**Alcance:** solo métricas agregadas; no contiene escritos, datos personales, IDs de documentos ni hashes individuales.

## 1. Resultado de DATA-110: 30 escritos originales sintéticos

La ejecución preparó y procesó un escrito original de QA por cada idioma base:

| Métrica | Resultado |
|---|---:|
| Idiomas base completos | 30/30 |
| Documentos nuevos | 30 |
| Completos / parciales | 30 / 0 |
| Discrepancias de escritura | 0 |
| Discrepancias de dirección | 0 |
| Documentos antes / después | 3.046 / 3.076 |
| Bytes del lote DATA-110 | 59.670 |
| SHA-256 del lote | `f4d37ad196301d2e1fda42ab256e55ae0b879608a863176c8a3e772742ba1c81` |
| Puntos de código | 24.854 |
| Grafemas | 23.706 |
| Unidades de texto | 8.074 |
| Grafemas/unidades no resueltos | 900 |

Distribución exacta de los 900 grafemas/unidades no resueltos:

- Chino (`zh`): 230.
- Japonés (`ja`): 232.
- Tailandés (`th`): 438.
- Los otros 27 idiomas: 0 en este lote.

**Clasificación:** son textos sintéticos originales creados para QA por el proyecto. No son respuestas humanas, no están revisados por hablantes nativos, no son gold ni corpus humano empírico. El resultado 30/30 de este lote demuestra recorrido técnico del extractor, no dominio lingüístico total ni cierre de DATA-30.

## 2. DATA-149: recepción de escritos humanos todavía vacía

El workflow preparó el inventario de recepción y publicó una cola privada CSV. La cola tiene exactamente 194 filas: 97 tags de destino × 2 familias (`dialogue-corpus` y `literary-corpus`).

**Resultado de la auditoría del CSV:** 194/194 filas siguen en `not-received`, con `documentsReceived=0` y `meetsStructuralMinimum=false`.

Cada fila exige, antes de cumplir el mínimo estructural:

- al menos 3 documentos humanos originales;
- al menos 3 fuentes distintas;
- al menos 2 propietarios/autores de fuente;
- al menos 2 géneros;
- separación en particiones `development`, `validation` y `test`.

La cola solo identifica trabajo pendiente. No crea autores, documentos, permisos, fuentes ni revisiones, y no se cuenta como adquisición realizada. En el CSV actual no hay manuscritos ni textos de origen; se conserva únicamente el estado de cada slot y la siguiente acción necesaria.

## 3. Verificación automatizada asociada

En el mismo workflow quedaron completados:

| Comprobación | Resultado |
|---|---:|
| Typecheck/build de Área 2 | Correcto |
| Typecheck/build de Área 3 | Correcto |
| Suite de Área 2 | 1.269/1.269 correctas |
| Auditoría DATA-110 | 30/30, 0 colisiones |
| Auditoría de disponibilidad/integridad de intake | Correcta |
| Exportación de cola DATA-149 | 194/194 slots sin inventar |
| Auditoría de corpus original y casi duplicados | Correcta |
| Auditoría de solapamientos externos | Correcta |
| Auditoría del corpus sintético asistido por IA | Correcta |
| Suite de Área 3 | 2.579/2.579 correctas |
| Integración real Área 2 → Área 3 | 16/16 correctas |

La integración demuestra que los paquetes intercambian hallazgos/evidencias reales de las pruebas, preservan ambigüedades y rechazan evidencia alterada. No convierte el contenido sintético en validación humana.

## 4. Separación de la adquisición externa de prueba

El flujo Wikisource DATA-154 se mantiene separado del corpus original DATA-30 y de la recepción humana. Su ejecución anterior registró 19 documentos de 19 idiomas, con 17 observaciones completas y 2 parciales; 11 idiomas no quedaron representados. Los derechos de las transcripciones seguían pendientes de revisión humana.

La corrección DATA-156 (PR [#324](https://github.com/jmpixelapp-jpg/desarrollo/pull/324)) comparte el estado de limitación de solicitudes entre metadatos y HTML y añade una regresión que mide el intervalo real. La ejecución [47264106861](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47264106861) completó correctamente build, suite de Área 2, descarga, auditoría y publicación del informe agregado privado.

Resultado exacto del segundo intento:

| Métrica | Resultado |
|---|---:|
| Documentos reales en staging privado | 21 |
| Idiomas base representados | 21/30 |
| Observaciones completas | 19 |
| Observaciones parciales | 2 |
| Puntos de código descargados | 1.038.176 |
| Idiomas ausentes | 9 |

Idiomas ausentes: `zh`, `it`, `hi`, `ur`, `tr`, `sv`, `fa`, `id`, `cs`. La fila china falló por extracción inferior al mínimo de 120 puntos de código; italiano, sueco y checo finalizaron con timeout; hindi, urdu, turco, persa e indonesio continúan pendientes de fuente/edición/licencia comprobables. Todos los textos aceptados capturaron pageId, revisión exacta y licencia declarada CC BY-SA 4.0; la certificación de derechos permanece **false** y la revisión humana pendiente.

Los textos de Wikisource de este flujo están autorizados por el propietario **solo para pruebas**, y deben seguir siendo privados, separados, atribuibles y pendientes de revisión independiente de la obra y de la transcripción. No alimentan entrenamiento, gold, corpus original ni cierre de las puertas DATA-30.

## 5. Decisión de estado

- **DATA-110 (escritos originales sintéticos):** lote técnico 30/30 adquirido, procesado y trazable; quedan 900 unidades no resueltas, concentradas en `zh`, `ja`, `th`.
- **DATA-149 (corpus humano):** 0 de 194 slots recibidos; intake preparado, pero la recepción real continúa pendiente.
- **DATA-154 (obras externas de prueba):** segunda ejecución completada con 21/30 idiomas, 19 observaciones completas y 2 parciales; 9 idiomas ausentes; derechos no certificados.
- **DATA-30 global:** no cerrar la puerta ni declarar corpus humano 30/30. Mantener contadores separados por tipo de dato, idioma, variante y estado de revisión.

## 6. Evidencia fuente

- Workflow de integración Área 2→3: [47264106859](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47264106859).
- Workflow de repetición Wikisource de prueba: [47264106861](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47264106861).
- Corrección de pacing y candidatos externos: [PR #324](https://github.com/jmpixelapp-jpg/desarrollo/pull/324).
- Autorización específica de textos externos solo para pruebas: [DATA-155](DATA_155_OWNER_AUTHORIZED_TEST_ONLY_CORPUS_AND_GAP_RECOVERY.md).
