# Adquisición y perfilado privado de corpus externos

**Alcance:** una ejecución de hasta 4.000 registros Tatoeba por cada uno de los 30 idiomas base.  
**Activación:** commit en `main` cuyo mensaje incluya `[live-private-external-training-data-4000]`.

## Flujo ejecutado

1. Descarga temporal de los registros admitidos por el registro de fuentes y licencias.
2. Auditoría de integridad y licencias antes de crear el manifiesto.
3. Creación de un manifiesto con procedencia, cantidades, licencias y SHA-256.
4. Lectura en streaming con verificación del manifiesto y de cada archivo.
5. Análisis de calidad con partición de evaluación retenida del 20%.
6. Cálculo de perfiles estadísticos de frecuencias de n-gramas de caracteres Unicode (órdenes 1, 2 y 3), uno por idioma.
7. Recomputación independiente del SHA-256 del modelo y verificación de cobertura.

## Privacidad y límites

- Los archivos adquiridos, manifiestos y perfiles se guardan exclusivamente en `RUNNER_TEMP`; no se suben como artefactos ni se incluyen en commits.
- Las frases originales se procesan en streaming y no se guardan en el perfil ni se imprimen en los logs.
- El perfil almacena conteos de n-gramas hasheados, no frases ni código de terceros.
- El entrenamiento corresponde a un perfil estadístico ortográfico; **no** es un modelo neuronal ni un validador lingüístico gold.
- La evaluación retenida es automática y no sustituye la revisión por hablantes nativos.
- Si algún idioma no alcanza cobertura o falla la auditoría de licencia/integridad, la ejecución falla o informa la brecha; no se declarará cobertura completa.

## Evidencia que debe reportarse

La ejecución debe comprobar 30/30 idiomas con datos, cero errores de adquisición, cero incidencias de auditoría, igualdad entre registros descargados/leídos/entrenados más holdout, evaluación de 30 idiomas, y coincidencia del SHA-256 del perfil recomputado. Cualquier condición no satisfecha debe quedar explícita como parcial/fallida.
