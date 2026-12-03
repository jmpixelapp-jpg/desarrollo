# Integridad del estado de revisión gold en evaluación (0.1.1)

Área: COMPRENSIÓN-30 (`3/`). Fecha: 2026-12-03.

## Cambio

La evaluación de interpretación ahora exige coherencia entre la adjudicación de cada fila gold y el estado de revisión de su unidad: una anotación marcada como adjudicada no puede pertenecer a una unidad cuyo estado siga pendiente.

Las referencias de revisores de unidades y filas gold deben ser no vacías, válidas y únicas. No se aceptan listas con referencias repetidas ni entradas vacías aunque otras dos referencias parezcan independientes.

## Pruebas

Tres pruebas sintéticas cubren gold adjudicado en unidad pendiente, referencias vacías/repetidas en unidades y referencias vacías/repetidas en filas gold.

## Límites

Estas comprobaciones garantizan coherencia estructural de los datos de evaluación, no identidad real ni independencia efectiva de las personas. No validan lingüísticamente las anotaciones ni cambian el estado de cobertura humana de los 30 idiomas.
## Consistencia del panel revisor

La evaluación exige ahora que las referencias de revisores declaradas en cada anotación gold estén incluidas en el panel de revisores de la unidad correspondiente. Así se evita aceptar una fila como adjudicada cuando sus revisores no están representados en el registro de revisión de esa unidad. Se conserva la distinción entre la lista del panel de la unidad y los revisores concretos consignados en cada anotación; no se autentican identidades ni independencia real.

Se añaden pruebas sintéticas para el rechazo de referencias ajenas al panel y la aceptación de anotaciones revisadas por miembros del panel declarado.
