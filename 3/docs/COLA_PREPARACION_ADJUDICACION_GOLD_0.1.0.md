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
