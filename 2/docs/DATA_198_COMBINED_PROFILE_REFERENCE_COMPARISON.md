# DATA-198 — comparación de escritos entrantes con el perfil DATA-197

**Fecha:** 5 de diciembre de 2026.  
**Estado:** implementación y pruebas añadidas; validación CI pendiente.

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

## Próximos pasos

1. Pasar las regresiones y suite completa de Área 2.
2. Probar el comparador con escritos de desarrollo independientes del material que entrenó el perfil.
3. Revisar puntuaciones atípicas manualmente y nunca promoverlas a detección automática o cobertura regional.
