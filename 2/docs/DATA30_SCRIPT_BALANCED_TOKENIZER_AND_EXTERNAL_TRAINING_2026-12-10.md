# DATA-30 — corrección de sesgo de escritura y evidencia de entrenamiento externo

**Fecha:** 2026-12-10  
**Ámbito:** exclusivamente `2/`  
**Objetivo:** reducir la dependencia del respaldo de bytes en escrituras no latinas y dejar trazabilidad de una ejecución real con corpus externos autorizados.

## Evidencia real previa a esta corrección

Ejecución de entrenamiento externo completada: [GitHub Actions 48448988202](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48448988202).

La ejecución completó adquisición, validación de derechos, preparación privada, entrenamiento, evaluación y eliminación de artefactos privados.

| Fuente / métrica | Resultado |
|---|---:|
| Tatoeba CC0-1.0 fijado 2026-12-08 | 86.954 frases / 20 idiomas |
| Wikisource con revisión por obra | 35 páginas / 33 obras / 30 idiomas base |
| Ejemplos externos Wikisource para supervisión débil | 2.465 |
| Documentos únicos Wikisource | 1.436 |
| Documentos originales DATA-30 incorporados | 457 |
| Muestras usadas por el LM | 10.023 |
| Cobertura del conjunto de entrenamiento | 30 idiomas / 97 variantes |
| Evaluación retenida | 5.000 muestras |
| Cross-entropy retenida | 4,1957 |
| Perplejidad retenida | 66,40 |
| Exactitud siguiente carácter | 18,84 % |
| Macro exactitud por idioma | 17,53 % |
| Macro exactitud por variante | 19,20 % |

La métrica de generación confirma ejecución del mecanismo, no calidad lingüística. La evaluación narrativa externa usa etiquetas débiles, no gold humano. No se afirma comprensión ni preparación para producción.

## Problema cuantificado del tokenizador anterior

En la misma ejecución, el tokenizador de 2.048 entradas tuvo cero fallos de round-trip, pero un uso elevado del respaldo UTF-8 en escrituras CJK:

| Idioma | Caracteres retenidos | Tasa de tokens de respaldo byte |
|---|---:|---:|
| Chino | 16.088 | 60,52 % |
| Japonés | 3.048 | 37,33 % |
| Coreano | 6.617 | 36,78 % |

Esto significa que el texto se conserva sin pérdida, pero demasiados caracteres de esas escrituras no tienen una entrada directa en el vocabulario. El problema no es de integridad; es de eficiencia y representación subléxica.

## Corrección implementada

Se cambió la asignación de caracteres directos a un presupuesto estratificado por grupos Unicode aproximados:
- 55 % para escrituras no latinas.
- 35 % para caracteres latinos.
- 10 % para caracteres comunes/heredados, incluidos espacios y puntuación.

Las cuotas no utilizadas se rellenan con los caracteres restantes de mayor puntuación normalizada. Las fusiones BPE mantienen el voto normalizado por idioma base. Se conserva el respaldo de 256 bytes y el round-trip sin pérdida.

El informe ahora expone:
- `tokenizerBudgetPolicy`;
- `characterAllocationByScript`;
- `subwordTokenizer.training.characterAllocationByScript`.

La clasificación es deliberadamente conservadora y aproximada por rangos Unicode; no equivale a un analizador lingüístico completo de grafemas ni de escrituras. La nueva política es experimental hasta que la evaluación retenida muestre una reducción real del byte fallback sin regresiones importantes en otras escrituras.

## Commits de esta iteración

- `699ead1b4b1792cf863c0731088cab1fe161b389` — reservar capacidad del vocabulario entre escrituras.
- `a4b0d35aacf089d133a374b3e2492bcbfa3cb89b` — pruebas de asignación por grupo Unicode y round-trip.
- `97864d3364c8c414b95491bf4f9ed9ca634d0812` — incluir la asignación por escritura en el informe del entrenamiento.

## Validación y límites

- [x] Entrenamiento real previo con Tatoeba CC0 y Wikisource revisado por obra.
- [x] 30 idiomas y 97 variantes en las particiones del LM.
- [x] Evidencia previa de perplejidad, cross-entropy y exactitud retenidas.
- [x] Cambio de asignación por escritura y prueba automatizada añadida.
- [ ] La nueva asignación debe superar pruebas unitarias e integración CI.
- [ ] Repetir el entrenamiento con la misma semilla, particiones y configuración para comparar tasas de byte fallback por idioma/variante.
- [ ] Confirmar que el nuevo tokenizador mejora CJK sin empeorar de forma inaceptable los otros 27 idiomas.
- [ ] El LM autoregresivo sigue aprendiendo puntos de código, no IDs BPE: el tokenizador se entrena y evalúa, pero aún no está integrado como entrada del optimizador neuronal.
- [ ] No existe todavía un Transformer pequeño conectado al mismo protocolo de evaluación.

## Próximos pasos inmediatos

1. Completar CI y el smoke training activado por el cambio del script de entrenamiento.
2. Comparar las métricas de byte fallback antes/después por idioma y variante; revertir la política si no mejora.
3. Integrar un candidato de LM subléxico separado que aprenda IDs del tokenizador; no sustituir el baseline.
4. Implementar el Transformer experimental pequeño en paralelo, con la misma división train/calibration/test.
5. Mantener los corpus externos en train-only y conservar licencia, procedencia, versión y hashes; no contar candidatos sin derechos verificados como corpus admitido.
