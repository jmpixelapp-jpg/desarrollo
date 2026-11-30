# Adaptador editorial de lagunas de contexto narrativo

**Módulo:** `src/narrative-context-gap-finding-adapter.ts`  
**API:** `adaptNarrativeContextGapReportToEditorialFindings`  
**Versión:** 0.1.0  
**Auditoría fuente:** `auditNarrativeContextGaps` 0.1.0

## Propósito y frontera

Convierte señales de una auditoría de dependencias de contexto ya anotadas en hallazgos editoriales normalizados mediante `createEditorialFinding`. No identifica por sí mismo qué necesita saber el lector, no vuelve a extraer eventos o entidades y no decide si una revelación debe anticiparse. La auditoría fuente sigue siendo responsable de clasificar las dependencias y aportar evidencias.

## Correspondencias

| Señal fuente | Dominio/categoría | Severidad | Interpretación |
|---|---|---|---|
| `required-context-marked-missing` | `omission / missing-information` | `moderate` | Información marcada como ausente dentro del alcance examinado; no prueba ausencia en todo el libro. |
| `context-introduced-after-dependent-passage` | `omission / missing-information` | `minor` | El contexto aparece después en el orden textual; puede ser una revelación deliberada o una estructura no lineal. |
| `context-intentionally-withheld` | `omission / missing-information` | `info` | Retención intencional informada por la fuente; no se clasifica como defecto confirmado. |

Todos los hallazgos conservan `status=candidate` y `reviewState=unreviewed`. El usuario decide si existe un problema editorial.

## Evidencia

- La evidencia del pasaje dependiente siempre se conserva.
- Cuando la fuente aporta `prerequisiteEvidence`, también se conserva; esto permite revisar lado a lado el pasaje y la presentación posterior o relacionada del dato.
- `createEditorialFinding` valida proyecto, documento, revisión, offsets UTF-16 y coincidencia literal del extracto contra el snapshot exacto.
- Una evidencia de otra revisión o con extracto alterado provoca rechazo explícito; no se corrige ni se inventa evidencia.

## Límites y protección

- Se aceptan hasta 10.000 señales por informe.
- `auditId` debe ser un identificador no vacío de hasta 160 caracteres.
- Señales desconocidas o incompletas se cuentan como omitidas; no se crean hallazgos sin evidencia fiable.
- Las dependencias ambiguas y desconocidas ya se excluyen/no generan señal en la auditoría fuente.
- El adaptador no modifica el manuscrito, no aplica recomendaciones y no inicia operaciones autónomas.
- La salida y sus colecciones quedan congeladas; el orden de entrada del informe determina el sufijo de cada ID, por lo que el mismo informe produce el mismo resultado.

## Pruebas

Suite: `tests/narrative-context-gap-finding-adapter.test.mjs`.

Cubre correspondencias, estados candidatos, evidencia simple y doble, retención intencional, metadatos de escena, señales desconocidas/malformadas, evidencia de revisión incorrecta, requisito de evidencia posterior, validación de entrada, límite de 10.000, determinismo/inmutabilidad y distinción de estados en la auditoría fuente.

La ejecución de CI de este snapshot se registra en `ESTADO_Y_PROGRESO.md` y `BITACORA_DE_DESARROLLO.md`; hasta que termine no se considera validado.
