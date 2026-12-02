# Puente entre cadenas de acontecimientos y evolución epistemológica

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Objetivo
Relacionar observaciones de conocimiento ya anotadas con los nodos de acontecimientos y las cadenas temporales/causales existentes, y ubicar comparaciones epistemológicas longitudinales dentro de esos acontecimientos.

## API
Módulo: `src/narrative-event-epistemic-bridge.ts`

Función:
`integrateNarrativeEventEpistemicBridge({ evolution, trajectories, eventChains })`

Los tres informes deben compartir `projectId` y versión 0.1.0.

## Regla estricta de enlace
Una observación epistemológica se enlaza a un acontecimiento solo si coincide exactamente:
- projectId
- documentId
- revision
- start y end
- excerpt

No se usa similitud textual, proximidad, orden documental ni IDs parecidos. Si dos eventos tienen exactamente la misma evidencia, el módulo rechaza la entrada por ambigüedad en lugar de escoger arbitrariamente.

## Resultado
- `observations`: anotaciones de conocimiento asociadas a un nodo de evento, con estado supported/ambiguous y grupos de continuidad.
- Cada observación conserva IDs de aristas temporales y causales entrantes/salientes del evento.
- `comparisons`: checkpoints de trayectorias cuyos dos tramos de evidencia enlazan exactamente a eventos.
- `unmatchedEntryIds`: anotaciones sin un evento con evidencia idéntica.

## Límites
La coincidencia de evidencia no demuestra que el evento haya causado adquisición, olvido o cambio de conocimiento. No se propagan estados mentales a través de una cadena causal. La continuidad de personajes conserva su estado upstream y no certifica identidad real. Las comparaciones reproducen etiquetas existentes, no interpretan pensamientos ni verdad. Las entradas sin enlace no prueban ausencia de conocimiento o acontecimientos.

## Pruebas
Ocho grupos de pruebas con fixtures originales marcados `fixtureOrigin: "synthetic_test"`: enlace exacto, conservación de aristas, ambigüedad, entradas no enlazadas, checkpoints parciales, proyecto incompatible, evidencia duplicada y IDs de evento duplicados. No se han ejecutado.
