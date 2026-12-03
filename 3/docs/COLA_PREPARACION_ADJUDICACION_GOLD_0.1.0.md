# Cola de preparación para adjudicación gold (0.1.0)

Área: COMPRENSIÓN-30 (`3/`).

## Función

`buildMultilingualGoldAdjudicationReadinessQueue` transforma el informe de desacuerdos en una cola operativa sin adjudicar automáticamente. Las unidades con un solo anotador requieren otro juicio independiente; las unidades con acuerdo o desacuerdo entre referencias distintas pasan a revisión/adjudicación humana.

## Salvaguardas

- El acuerdo entre revisores no se convierte en gold.
- Se conservan todos los IDs, referencias y etiquetas observadas.
- No se selecciona etiqueta ganadora ni se modifica la anotación fuente.
- La independencia real de los revisores no se autentica mediante referencias textuales.
- La salida no reemplaza los validadores de snapshot, variante ni aprobación de guía.

## Pruebas

Cinco pruebas sintéticas cubren juicio insuficiente, desacuerdo, acuerdo no adjudicado, cola vacía y unidades duplicadas. La ejecución y CI deben comprobarse por separado.

### Validación defensiva de entradas

La cola rechaza referencias, etiquetas o IDs vacíos o duplicados, tareas y spans inválidos, y estados de acuerdo incompatibles con el número de anotadores o etiquetas reportados. Esta consistencia estructural no autentica a los revisores ni convierte las etiquetas en gold.

### Conflictos dentro de una misma referencia

La cola conserva `conflictingAnnotatorReferences` y `hasWithinAnnotatorLabelConflict` que aporta la auditoría de desacuerdos. Así el adjudicador puede distinguir un caso en el que una misma referencia produjo etiquetas incompatibles de un desacuerdo exclusivamente entre referencias diferentes. Las referencias en conflicto deben pertenecer al panel de anotadores de la unidad y la bandera debe coincidir con la lista.

Esta señal no permite concluir si hubo corrección, cambio de criterio o error de anotación; solo preserva una condición que requiere inspección humana. Se añaden pruebas sintéticas para la propagación del conflicto y el rechazo de referencias ajenas al panel.
