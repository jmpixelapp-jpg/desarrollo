# Aislamiento de cronologías en alineación diálogo-conocimiento

## Cambio 2026-12-05

La alineación de una respuesta o revelación con una adquisición de conocimiento se realiza mediante IDs explícitos de información, destinatario y línea temporal. Se corrigió el orden de evaluación para que las adquisiciones de una cronología alternativa no contaminen la selección de candidatos de la línea de la intervención.

Reglas actuales:

1. Se buscan adquisiciones explícitas por destinatario e ID de información.
2. Se filtran por la línea temporal declarada en la intervención.
3. Si no hay adquisiciones en esa línea, el resultado es `timeline-mismatch`.
4. Si hay varias en esa misma línea, se conserva `multiple-acquisition-candidates`.
5. Si hay una, se evalúa el orden temporal, la ambigüedad y la fuente declarada.

La regresión combina una adquisición posterior en la línea principal y otra adquisición del mismo ID en una línea alternativa. Solo la adquisición de la línea principal puede respaldar la alineación.

No se infiere causalidad, transferencia efectiva ni comprensión. Los enlaces de cronología e información siguen siendo anotaciones explícitas que requieren validación.
