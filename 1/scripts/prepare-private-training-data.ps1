[CmdletBinding()]
param()

$ErrorMessage = @"
OPERACION BLOQUEADA POR LA POLITICA VIGENTE DEL PROYECTO.
Los materiales externos solo pueden consultarse legalmente como referencia
para desarrollar implementaciones y recursos originales independientes.
No se autoriza adquirir, importar, preparar, incorporar ni entrenar con corpus externos.
Consulte PROJECT_PERMISSIONS.md: OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03.
"@
[Console]::Error.WriteLine($ErrorMessage)
exit 9
