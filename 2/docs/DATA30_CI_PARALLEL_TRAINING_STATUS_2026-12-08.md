# DATA-30 — estado de CI y entrenamiento paralelo

**Fecha de corte:** 2026-12-08  
**Rama:** `feature/data30-massive-training-integration-test-20261208`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/548

## Ejecuciones verificadas

### MASSIVE 1.1
Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47998197308

- Pruebas de adquisición: SUCCESS.
- Prueba de extracción de características y entrenamiento end-to-end con fixture: SUCCESS.
- Descarga y preparación real MASSIVE 1.1: SUCCESS.
- Registros preparados: 479.109.
- Locales exactos: 29.
- Idiomas base: 28.
- Licencia declarada por fuente: CC BY 4.0.
- Entrenamiento neuronal auxiliar con split train real: EN EJECUCIÓN en el último chequeo.
- Validación del modelo, métricas test y publicación de artefactos: pendientes de completar.

### Tatoeba CC0
Workflow push: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47998110495

- Instalación de dependencias: SUCCESS.
- Pruebas de política externa y parser: SUCCESS.
- Descarga oficial y preparación del export CC0: EN EJECUCIÓN en el último chequeo.
- Validación de conteos, licencias, cobertura y publicación de informe agregado: pendientes.

### Integración
- Se ejecuta en una rama separada y mediante PR #548.
- No se modificó `main` directamente.
- Los workflows de otras ramas siguen siendo independientes.
- Los documentos de esta intervención están bajo `2/docs/`.

## Interpretación correcta

La preparación de 479.109 filas MASSIVE es adquisición real, no evidencia por sí misma de entrenamiento neuronal. La prueba end-to-end usa un fixture sintético y solo valida el software. La evidencia de entrenamiento real exige que el paso `Train auxiliary neural intent head on the real train split` termine SUCCESS y que el control posterior confirme los artefactos, validation/test y el baseline.

Tatoeba aporta datos de frases CC0 y perfiles de n-gramas auxiliares. No se contabiliza como corpus narrativo largo ni como gold de comprensión.

## Próximo paso inmediato

Comprobar las dos ejecuciones, registrar sus informes agregados y corregir cualquier fallo en la misma rama. Después ampliar fuentes licenciadas independientes, empezando por las lagunas lingüísticas del catálogo de 30 idiomas y manteniendo separadas las 97 variantes.
