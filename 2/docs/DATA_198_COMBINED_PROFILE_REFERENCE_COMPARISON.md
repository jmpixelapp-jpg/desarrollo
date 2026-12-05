# DATA-198 — comparación de escritos entrantes con el perfil DATA-197

**Fecha:** 5 de diciembre de 2026.  
**Estado:** implementación, pruebas específicas y suite completa validadas en GitHub Actions el 5 de diciembre de 2026.

## Objetivo

Dar uso práctico al perfil estadístico privado DATA-197 para comparar un escrito entrante con las distribuciones ortográficas de los idiomas que sí superaron el filtro de entrenamiento. La comparación solo emite puntuaciones de referencia. No detecta ni asigna idioma, no infiere variantes o dialectos, no estima probabilidades calibradas y no sustituye una validación humana.

## Implementación

- Script: `scripts/compare-combined-authorized-development-text.mjs`.
- Reutiliza: `scoreAuthorizedDevelopmentText()` de DATA-195.
- Antes de puntuar llama a `auditCombinedAuthorizedDevelopmentProfile()`, que verifica el índice, las fuentes privadas y el SHA-256 del perfil.
- La entrada se lee de forma transitoria con UTF-8 estricto, sin BOM, y límite de 2 MiB.
- No imprime ni persiste el texto entrante, no guarda fragmentos y no modifica el perfil entrenado.
- Pruebas: ampliación de `tests/combined-authorized-development-profile.test.mjs`.

## Uso

```bash
npm --prefix 2 run compare:combined-authorized-development-text -- \
  --text-file=/RUTA/PRIVADA/escrito.txt \
  --workspace=2/.private-combined-development-corpus \
  --alpha=0.1
```

El resultado contiene la auditoría del perfil, las cantidades de fuentes/idiomas entrenados, el número de puntos de código de entrada y las puntuaciones por idioma presente en el perfil. El orden de puntuación es una señal de similitud ortográfica estadística, no una etiqueta.

## Límites

- Solo compara con los idiomas del perfil combinado verificado; en su primer entrenamiento: danés, inglés, francés y portugués.
- No devuelve etiqueta lingüística, tag BCP 47 regional, dialecto ni probabilidad.
- No demuestra gramática, comprensión semántica, fidelidad a la obra, calidad literaria ni naturalidad nativa.
- Un documento muy breve, multilingüe, con nombres propios, citas o transcripción OCR puede producir puntuaciones engañosas.
- El comparador no debe decidir la admisión al corpus ni corregir texto automáticamente.
- El escrito entrante es transitorio; el perfil no cambia. Si la entrada es un texto original del proyecto, sus reglas de privacidad y procedencia siguen aplicando.

## Resultado de validación real

Run [#47506465378](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506465378) y check de PR [#47506468683](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506468683): ambos `success`. Build correcto; cinco pruebas DATA-197/198 (incluidas las dos regresiones nuevas DATA-198) pasaron; suite completa Área 2: **1.316/1.316 tests, 0 fallos**. El workflow reacquirió las cinco fuentes DATA-185 y la fuente DATA-196, reconstruyó el perfil combinado, verificó su hash y auditoría, publicó solo agregados y eliminó los workspaces temporales.

El perfil combinado resultante se mantuvo con 6 fuentes candidatas, 4 fuentes entrenadas en `da`, `en`, `fr`, `pt`, 961.912 puntos de código, dos exclusiones trazadas y estado `profile-audit-passed`. SHA-256: `79825d3f96eeaad05471b96841d6088dbb359bf0da448336e1c351db88330f07`.

Las dos pruebas DATA-198 confirmaron: (a) comparación de entrada después de reauditar el perfil, con salida solo de scores y metadatos; (b) rechazo de un perfil modificado antes de puntuar. No se guardó el texto entrante ni se alteró el modelo/perfil.

## Próximos pasos

1. Probar el comparador con escritos de desarrollo independientes del material que entrenó el perfil, separando muestras de calibración y evaluación.
2. Revisar puntuaciones atípicas manualmente y nunca promoverlas a detección automática o cobertura regional.
3. Ampliar el corpus externo autorizado con nuevas obras individualmente revisadas para idiomas todavía no representados.


## Evaluación interna DATA-200

El pipeline DATA-197 añadirá una prueba estructural 80/20 de los mismos documentos. El evaluador reaudita los hashes, vuelve a observar ambos segmentos, entrena solo con el prefijo y puntúa el sufijo en memoria. Los sufijos largos se procesan por bloques Unicode. Esta prueba no es independiente de obra/autor ni gold; el resultado no se presenta como generalización lingüística. Véase [DATA-200](DATA_200_WITHIN_DOCUMENT_HOLDOUT_EVALUATION.md).


## DATA-200 validado dentro de obra

El run [#47509345265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47509345265) pasó build, 9 regresiones y 1.320/1.320 tests. El holdout interno obtuvo top-1 5/5 y MRR 1 con 201.936 puntos reservados en cinco obras (una muestra por idioma). Como sufijo y prefijo son de la misma obra/autor, esta cifra no es generalización independiente ni validación gold/nativa.
