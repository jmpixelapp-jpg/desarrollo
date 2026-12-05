# Puente entre cronología global y conocimiento de personajes

**Módulo:** `src/narrative-knowledge-chronology-bridge.ts`

Conecta observaciones longitudinales de conocimiento con eventos del índice cronológico solo cuando existe un `sourceEventId` explícito. Valida proyecto, documento de origen y consistencia de los extremos temporales. Expone relaciones entrantes/salientes y alerta si el evento participa en un ciclo de precedencia. Las observaciones sin vínculo explícito quedan enumeradas.

No infiere adquisición, comprensión, creencia ni recuerdo a partir de la proximidad temporal. No convierte hipótesis en hechos ni mezcla orden editorial con cronología diegética.

Las pruebas cubren enlaces explícitos, ciclos, proyectos distintos, eventos ausentes, referencias a otro documento y separación de memoria.

## Integridad del índice y de ciclos temporales — 2026-12-05

El puente entre facetas de estado de personaje y cronología valida ahora que las listas entrantes/salientes del índice de eventos coincidan exactamente con las aristas. Los ciclos declarados deben ser rutas cerradas, con una relación por tramo, IDs únicos y cada arista debe conectar los eventos consecutivos indicados. Así se evita marcar facetas como participantes de ciclos a partir de metadatos incompletos o fabricados. Se añadieron regresiones para ciclos abiertos, relaciones duplicadas, aristas inexistentes y discrepancias del índice.
