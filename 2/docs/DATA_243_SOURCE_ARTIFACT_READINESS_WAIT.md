# DATA-243 — espera robusta de artefactos de adquisición para el preentrenamiento conjunto

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Estado:** corrección implementada; CI en ejecución; adquisición y entrenamiento aún no acreditados.

## Hallazgo reproducible

La ejecución de GitHub Actions [47760863727](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760863727) completó correctamente las 1.342 pruebas del Área 2. El trabajo falló en el gate de cinco artefactos externos, antes de construir el conjunto mixto y antes de entrenar el motor.

El registro final fue: ausencia de una adquisición exitosa o activa para `data30-acquire-wikidata-language-tags.yml`. El log no permite concluir si el workflow aún no había comenzado o si había terminado sin éxito; por tanto, no se atribuye una causa más específica.

## Corrección

En `.github/workflows/data30-mixed-nine-objective-training.yml`:

1. Si no hay ejecución exitosa, activa ni fallida para una fuente requerida, el gate espera el inicio del workflow en lugar de fallar inmediatamente.
2. Si existe una ejecución completada sin éxito y no existe una ejecución exitosa posterior, el gate conserva el fallo rápido e informa workflow, ID de ejecución y conclusión.
3. Se añade la rama aislada de corrección al disparador del workflow para permitir validar el cambio sin modificar `main` ni la rama base de trabajo.

El límite existente de espera permanece acotado a 120 intentos de 30 segundos. Los controles de derechos, artefactos, manifiestos, limpieza privada y validación posterior no se relajan.

## Alcance y seguridad

- No se descargó corpus en esta corrección.
- No se generó conjunto de entrenamiento.
- No se ejecutó ni se acredita entrenamiento neuronal.
- No se alteraron datos, checkpoints ni ramas de otros colaboradores.
- La corrección está aislada en `fix/data30-source-artifact-readiness-wait-20261208`, PR [#517](https://github.com/jmpixelapp-jpg/desarrollo/pull/517), apilada sobre `work/data30-neural-engine-main-20261206`.

## Validación pendiente

Workflow de validación: [47980737839](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47980737839).

Comprobar:
- sintaxis y tests del workflow/Área 2;
- que el gate espera si una fuente todavía no inició;
- que falla con diagnóstico explícito si una fuente concluyó sin éxito;
- que adquiere y verifica los cinco artefactos requeridos;
- que construye/audita el conjunto mixto antes del entrenamiento;
- que el entrenamiento solo se declara si produce checkpoint y evaluación held-out válidos.

## Próximo paso

Revisar el resultado de CI. Si el gate funciona, ejecutar o reintentar las adquisiciones faltantes, verificar sus artefactos y continuar con el conjunto mixto y el entrenamiento experimental de los nueve objetivos. Mantener separada la cobertura piloto de los gates finales de 30 idiomas y 97 variantes.


## Segunda corrección — adquisición de etiquetas exactas

La inspección de la ejecución fallida de Wikidata [47760524724](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760524724) reveló la causa técnica concreta que faltaba: numerosas consultas SPARQL individuales terminaron por timeout, HTTP 502 y HTTP 429. El script aun así escribía el estado de adquisición como completado aunque el conjunto no tuviera ejemplos de entrenamiento; el gate posterior detectó correctamente cero filas train.

Correcciones añadidas en la misma rama:
- Agrupar etiquetas BCP-47 por idioma base en una consulta SPARQL, reduciendo hasta 97 consultas independientes a un máximo de 30 grupos.
- Solicitar solo etiquetas cuyo literal RDF contiene exactamente el tag pedido; nunca inferir una variante regional a partir del idioma base.
- Aplicar un límite de hasta 30 etiquetas por tag después de recibir cada grupo.
- Aumentar a cuatro intentos con backoff acotado y timeout renovado por petición para errores de transporte, 408, 425, 429, 5xx y 509.
- No escribir un manifiesto de éxito cuando no exista ninguna fila de entrenamiento.
- Añadir pruebas para los VALUES exactos y el límite de respuesta por grupo.
- Habilitar el workflow de adquisición en esta rama aislada para ejecutar la validación real.

Ejecución nueva de adquisición: [47981070947](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981070947). Al momento de esta actualización estaba en ejecución. Los cambios no acreditan todavía corpus adquirido; se actualizará el estado solo con el artefacto y el manifiesto producidos por una ejecución exitosa.
