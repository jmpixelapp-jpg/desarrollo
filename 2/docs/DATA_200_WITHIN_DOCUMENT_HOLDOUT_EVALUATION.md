# DATA-200 — evaluación interna 80/20 por límites estructurales

**Fecha:** 5 de diciembre de 2026.
**Estado:** implementación y regresiones añadidas; validación CI pendiente en el commit de esta rama.

## Objetivo

Comprobar si el segmento final de cada documento mantiene consistencia ortográfica cuando el perfil se entrena únicamente con el segmento inicial del mismo documento aprobado por DATA-197.

## Protocolo

1. Reauditar DATA-197, manifiestos, hashes y perfil combinado.
2. Leer únicamente documentos que ya forman parte del perfil entrenado.
3. Dividir cada documento por párrafos; si no hay párrafos, usar líneas y luego límites de oración.
4. Usar un prefijo aproximado del 80% para construir un perfil temporal y reservar el sufijo aproximado del 20% para puntuar.
5. Observar ambos segmentos por separado. Excluir cualquier segmento incompleto, con omisiones o con ajuste mixto/no verificable.
6. Auditar el perfil temporal de prefijos; puntuar los sufijos en memoria; calcular top-1, rango esperado medio, MRR y métricas por idioma.
7. Eliminar el perfil temporal y todos los prefijos en un bloque finally. No escribir, devolver ni registrar el texto reservado.

## Interpretación y límites

Este protocolo es un **holdout interno del mismo documento**. El segmento de prueba pertenece a la misma obra/autor que aportó el segmento de entrenamiento. Por tanto, no es un holdout independiente de obra ni autor; tampoco mide generalización a otros géneros, períodos, dialectos o variantes.

No es gold, validación nativa, validación de comprensión ni estimación de probabilidad calibrada. Solo sirve para detectar inconsistencias ortográficas o de segmentación dentro de los documentos ya incorporados.

## Uso local

```bash
npm --prefix 2 run evaluate:combined-authorized-development-holdout -- \
  --workspace=2/.private-combined-development-corpus
```

El reporte contiene únicamente métricas agregadas, conteos y códigos de exclusión. Nunca incluye fragmentos o texto del holdout.

## Pruebas y siguientes pasos

- La prueba sintética valida el ciclo de entrenamiento temporal, auditoría del perfil, puntuación y privacidad del sufijo.
- La prueba negativa altera una fuente tras la auditoría original y comprueba que DATA-200 la rechaza por SHA-256.
- Pasar build, regresiones y suite completa de Área 2.
- Ejecutar el protocolo en CI después de cada perfil combinado.
- Obtener una obra independiente por idioma para una futura prueba de generalización real.


## Resultado real DATA-200 (5 de diciembre de 2026)

Run [#47509345265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47509345265): **success**. Build y 9 regresiones específicas DATA-197/199/200 pasaron; la suite completa de Área 2 terminó con **1.320/1.320 pruebas, 0 fallos**. Las adquisiciones de DATA-185 (5 fuentes), DATA-196 (1) y DATA-199 (1) se repitieron; el perfil principal se reconstruyó y volvió a auditar, y DATA-200 se ejecutó antes de eliminar los workspaces temporales.

| Métrica interna | Resultado |
|---|---:|
| Fuentes evaluadas | 5 |
| Idiomas | da, en, fr, pt, ro |
| Puntos de código reservados | 201.936 |
| Fuentes excluidas del holdout | 0 |
| Advertencias agregadas en ambos segmentos | 288 |
| Top-1 esperado | 5/5 |
| Exactitud top-1 interna | 100% |
| Rango esperado medio | 1 |
| MRR | 1 |
| Auditoría del perfil temporal | `profile-audit-passed` |

SHA-256 del perfil temporal: `57804c8aa747c192a716052286cf7f6ccf571b0beca4a060a8f1e8284ea0f249`.

**Interpretación obligatoria:** una muestra por idioma y cada sufijo procede de la misma obra/autor cuyo prefijo entrenó el perfil temporal. El 100% top-1 es solamente una señal de continuidad dentro de los cinco documentos usados; no demuestra generalización a otra obra, autor o variante. El run declara `independentWorkHoldout=false`, `independentAuthorHoldout=false`, `goldEvaluation=false` y `nativeValidation=false`. Ningún sufijo se guardó, imprimió ni devolvió, y el perfil/prefijos temporales se eliminaron.
