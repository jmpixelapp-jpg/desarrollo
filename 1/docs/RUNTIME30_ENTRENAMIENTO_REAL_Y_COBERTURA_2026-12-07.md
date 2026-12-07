# RUNTIME-30 — informe de entrenamiento real y avance paralelo

**Fecha:** 2026-12-07  
**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Carpeta:** `1/`  
**Ejecución de referencia:** [workflow #47738179735](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47738179735)  
**Commit evaluado:** `be934aaf1a11ed97fdb0842f36e9336e8e35d97a`

## 1. Evidencia comprobada

El workflow privado terminó con éxito. Verificó la allowlist y adquirió/validó 136 entradas del registro autorizado, con cobertura de los 30 idiomas base. Se generaron perfiles/checkpoints temporales de los motores estadístico, neuronal y especialista; los datos fuente, OCR y artefactos derivados se eliminaron al terminar.

### Motor estadístico
- Entrenamiento ejecutado en 30/30 idiomas base con 136 entradas autorizadas.
- Modo reportado: reconstrucción completa del perfil.
- El perfil se verificó mediante el runtime durante la ejecución.
- El log público no conserva texto fuente ni n-gramas literales.
- No atribuir al perfil una capacidad semántica ni una probabilidad calibrada.

### Motor neuronal propio
- Arquitectura vigente en el corte: `runtime30-position-aware-char-context-v4`, predictor de siguiente punto de código con ventana contextual de ocho puntos y embeddings de idioma/posición.
- 1.426.353 ejemplos de entrenamiento, una época.
- Pérdida final de entrenamiento: 3,5991867.
- 2.907.088 ejemplos de holdout interno; NLL: 3,3919186.
- 30/30 idiomas base entrenados.
- Vocabulario: 4.096 entradas; cobertura por ocurrencia 99,80 % y cobertura de caracteres distintos 77,54 % en el holdout.
- El modelo no es un LLM ni un parser semántico/sintáctico.

### Motor lingüístico especializado
- Preentrenamiento autosupervisado completado en 30/30 idiomas base.
- 1.632 documentos/secuencias de entrenamiento.
- Nueve capas con señales: morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, idiomatismos y ambigüedad.
- Las señales son distribucionales e hipotéticas; no equivalen a etiquetas gold, reglas gramaticales adjudicadas ni análisis lingüístico revisado.

### Integración y evaluación
- El workflow de integración cruzada #47738179681 terminó con éxito.
- El workflow de Área 1 #47738179715 terminó con éxito.
- El workflow de regresiones y política #47738179673 terminó con éxito.
- Esto acredita compilación/regresiones técnicas del commit, no aceptación lingüística de 30 idiomas ni de 97 variantes.
- La evaluación interna por IA debe registrarse por idioma, variante, capa y escenario. No presentar esa evaluación como validación humana independiente.

## 2. Limitación crítica de persistencia

El workflow #47738179735 confirmó literalmente que el almacén privado de checkpoints no estaba configurado. El checkpoint neuronal (1.445.043 bytes) y el bundle multi-motor (70.789.717 bytes) se generaron en un directorio temporal; el job eliminó el directorio al finalizar.

Por tanto:
- **Entrenamiento real:** confirmado para el ciclo indicado.
- **Checkpoint generado y consumido durante el job:** confirmado.
- **Persistencia privada duradera:** no configurada/no demostrada.
- **Recuperación incremental entre ejecuciones:** no demostrada; el ciclo entrenó desde cero.
- No se debe afirmar entrenamiento continuo con retención de pesos hasta verificar el almacén remoto cifrado y una restauración posterior.

## 3. Mejora de vocabulario iniciada

La medición del vocabulario 4.096 reveló cobertura de caracteres distintos inferior al 80 % en griego (71,9 %), japonés (75,6 %), coreano (64,2 %) y chino (72,1 %). Se elevó el límite del motor y el presupuesto del entrenador a 8.192, con pruebas de aceptación/rechazo del límite. Los commits de código y pruebas ya están en `main`; la nueva compilación, suite y entrenamiento 30/30 están pendientes de sus workflows posteriores. No anticipar una mejora hasta medirla.

## 4. Alcance de corpus y trazabilidad

- Se usó el registro versionado `1/data/external-corpus/authorized-literature-sources-v1.json`, con 136 entradas verificadas individualmente por el pipeline.
- Se mantuvieron las restricciones CC0 1.0/dominio público verificable, procedencia, hashes, idioma y validación de cada entrada.
- No se amplió la allowlist en este avance.
- No se incorporó código, modelo ni pesos neuronales de terceros.
- No se guardaron textos brutos, OCR ni pesos en Git, logs públicos o artefactos públicos.
- Las 136 entradas no equivalen a 136 libros: incluyen 31 recolectores de frases CC0, 102 obras MCM, dos obras de Project Gutenberg y un escaneo indonesio; el detalle por obra permanece en la allowlist y el informe de auditoría.

## 5. Cobertura lingüística: estados que no deben confundirse

| Unidad | Entrenamiento real | Aceptación lingüística interna |
|---|---|---|
| 30 idiomas base | 30/30 en el ciclo #47738179735 | No declarada |
| 97 variantes objetivo | No se acredita entrenamiento independiente | No declarada |
| Nueve capas especializadas | Señales autosupervisadas en 30/30 | No declarada como comprensión profunda |
| Integración de motores | Workflow técnico aprobado | No equivale a calidad lingüística |

## 6. Próximas tareas paralelas

1. **Estadístico:** comparar perfiles por idioma, equilibrio de fuentes y diversidad de caracteres; mantener puntuaciones no calibradas como evidencia candidata.
2. **Neuronal:** ejecutar CI y nuevo entrenamiento con vocabulario 8.192; medir cobertura por ocurrencia y caracteres distintos por idioma, NLL y coste de entrenamiento; mejorar después la tokenización para escrituras de gran inventario.
3. **Especialista:** convertir señales distribucionales en hipótesis tipadas con evidencia y abstención; profundizar morfología productiva, estructura sintáctica, roles semánticos, idiomatismos y pragmática sin convertir coocurrencia en hechos.
4. **Integración/evaluación IA:** ampliar casos contrastivos y adversariales por fenómeno; registrar resultados exactos por idioma/variante y regresiones; preservar conflictos y alternativas.

No se declara ninguna capacidad terminada por este informe salvo las ejecuciones técnicas y el ciclo de entrenamiento que están respaldados por el workflow citado.


## Corrección de resolución regional — 2026-12-07

Se corrigió el fallback del motor lingüístico especialista. Antes, si una variante solicitada no tenía perfil exacto, podía seleccionar el primer perfil con el mismo idioma primario, aunque fuera otra variante regional (por ejemplo, usar `pt-PT` como sustituto de `pt-BR`). Aunque se etiquetaba como fallback, esa selección podía mezclar diferencias regionales.

Ahora el runtime solo admite:
1. perfil de la etiqueta exacta solicitada; o
2. perfil de la etiqueta base exacta (por ejemplo, `pt` para `pt-BR`).

Si solo existe un perfil de una variante hermana, el motor especialista se abstiene de usarlo. Se añadieron regresiones que comprueban la selección de `pt` cuando también existe `pt-PT`, y la abstención cuando solo existe `pt-PT` para una solicitud `pt-BR`.

Esto mejora la seguridad de atribución para las 97 etiquetas objetivo, pero no convierte la variante en entrenada ni aceptada. La validación CI y la ejecución de entrenamiento activadas por los commits quedan pendientes.


### Validación posterior de la corrección regional

El workflow de regresiones [#47748811190](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47748811190) terminó con éxito: compilación/type-check, guardas de licencias y suite de regresiones ejecutadas, **355 pruebas aprobadas y 0 fallidas**. Esto incluye los casos nuevos de fallback regional exacto y abstención ante variantes hermanas. El workflow de entrenamiento privado [#47748818200](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47748818200) permanece en cola; todavía no hay una nueva medición real del vocabulario 8.192 ni un nuevo checkpoint de entrenamiento que pueda atribuirse a estos cambios.


## Mejora adicional del motor especialista — retención por evidencia independiente

Se cambió la selección de las 256 características retenidas por capa/idioma: ahora prioriza primero el número de documentos independientes que respaldan una característica y luego su frecuencia total. Antes, un patrón repetido muchas veces dentro de una única obra podía desplazar señales presentes en varias obras. Se agregó una regresión con más de 256 patrones, una secuencia larga y repetitiva de una sola fuente y un patrón repetido en dos fuentes distintas. La prueba exige que el patrón multi-documento sobreviva y que la lista quede ordenada por soporte documental.

Este cambio mejora la diversidad de evidencia retenida en el preentrenamiento especialista; no convierte coocurrencias en análisis gramatical gold. El build y las regresiones activadas por el commit están pendientes de CI.


## Determinismo del preentrenamiento especialista — 2026-12-07

Se eliminó la dependencia de Intl.Segmenter (ICU/CLDR del host) en el preentrenamiento especialista. Aunque ICU ofrece segmentación útil, sus versiones pueden variar entre runners/sistemas y alterar los tokens, las fronteras de oración y, por tanto, los hashes y pesos derivados del mismo corpus.

El preentrenamiento usa ahora heurísticas Unicode propias y explícitas:
- `project-deterministic-letter-number-runs` para secuencias de letras/marcas/números en idiomas con separadores.
- `project-deterministic-codepoint-fallback` para chino, japonés y tailandés; esas unidades se declaran puntos de código de entrenamiento, no palabras léxicas.

Las fronteras de oración usan una heurística de puntuación Unicode del proyecto, no segmentación ICU. Se elevó el esquema de preentrenamiento especialista a `1.3.0` y se sustituyó la prueba que exigía ICU por una regresión de estrategias deterministas en árabe, hindi, bengalí, urdu, tamil, ruso, chino, japonés y tailandés.

Esta corrección mejora la reproducibilidad entre plataformas; no afirma que la heurística sea un segmentador léxico revisado ni que mejore por sí sola la comprensión lingüística. El build y CI de los nuevos commits están pendientes.
