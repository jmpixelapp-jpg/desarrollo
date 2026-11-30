# Auditoría de subtramas y líneas narrativas

**Versión:** 0.2.0  
**Estado:** consumidor de eventos narrativos tipados; integración upstream pendiente.

## Propósito

Revisar la trayectoria de subtramas, misterios, objetivos, conflictos y otras líneas narrativas a través de una obra. Permite distinguir una línea en pausa, una línea deliberadamente abierta, una resolución, un abandono anotado y una reanudación posterior.

## Contrato de entrada

Cada evento contiene:
- `eventId`, `threadId` y `timelineId` estables.
- `threadKind`: subplot, mystery, goal, conflict, relationship, other o unknown.
- `eventKind`: introduced, advanced, obstructed, paused, resumed, resolved, intentionally-open, abandoned o unknown.
- `status`: supported o ambiguous.
- `chronologyOrder`: entero no negativo suministrado por la fuente.
- `evidence`: fragmento literal de la revisión exacta del documento.

La entrada declara `coverage`: complete-document o partial. Solo una cobertura completa permite señalar una pausa que llega al final del documento.

## Informes y señales

El resumen por línea y cronología conserva cantidad de eventos, primer y último evento, resolución, pausa, reanudación y abandono explícito.

- `thread-paused-at-document-end`: la línea termina en estado paused y la fuente declara cobertura completa. No significa abandono.
- `thread-explicitly-abandoned`: reproduce un abandono anotado por la fuente.
- `thread-resumed-after-resolution`: hay avance, obstáculo o reanudación posterior a una resolución explícita.
- `thread-reopened-after-abandonment`: hay actividad posterior a un abandono explícito.

Cada evento de abandono y cada evento de resolución se evalúan individualmente; no se limita la auditoría al primero de cada tipo. Para cada abandono se informa el primer evento posterior compatible con reapertura; para cada resolución, el primer avance, obstáculo o reanudación posterior. Las señales son motivos de revisión, no errores automáticos. Una secuela, un giro o una reinterpretación pueden justificar reabrir una línea.

## Validaciones

Máximo 10.000 eventos y 2.000.000 unidades UTF-16. Valida snapshot/revisión, evidencia exacta, identificadores, enumeraciones, orden cronológico, duplicados y consistencia del tipo de hilo dentro de cada cronología. Excluye eventos ambiguos. Ordena por chronologyOrder de la fuente, procesa todos los ciclos de abandono y resolución y devuelve colecciones congeladas.

## Límites y responsabilidad entre carpetas

Este módulo no descubre subtramas ni deduce que dos pasajes pertenezcan al mismo hilo. Carpeta 2 debe proporcionar identidades estables, eventos, cronología y clasificación de estado. La cobertura debe describir el alcance real de la extracción. La ausencia de eventos en una entrada parcial no prueba que una línea haya sido olvidada. No infiere causalidad, intención autoral ni mérito artístico, y no modifica el manuscrito.

La auditoría se ejecuta únicamente como parte de una solicitud explícita del usuario.
