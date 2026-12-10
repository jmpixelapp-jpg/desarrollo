# DATA-186 — selección de checkpoints con validación equilibrada por locale

**Fecha:** 2026-12-09  
**Área:** DATA-30 / entrenamiento neuronal auxiliar  
**Estado:** implementación añadida; entrenamiento real MASSIVE 1.1 completado en CI y resultados agregados auditados. CI de la revisión aún en curso.

## Problema

El entrenador MASSIVE ya calculaba macro-F1 por locale y aplicaba pesos de muestreo por locale durante el entrenamiento, pero seleccionaba el checkpoint mediante macro-F1 global. Esa métrica agregada puede seguir favoreciendo los locales con más ejemplos, aunque los locales pequeños reciban mayor peso durante las actualizaciones.

## Cambio

- Se añade `summarizeLocaleBalancedF1`: calcula la media aritmética del macro-F1 de cada locale representado, sin ponderar por cantidad de ejemplos.
- Los locales sin ejemplos en una partición se excluyen del promedio y se cuentan explícitamente como `missingLocales`; no se les asigna una puntuación artificial de cero.
- La selección del checkpoint de validación usa, en este orden, `macroLocaleF1`, macro-F1 global y cross-entropy como desempates.
- La calibración del exponente de corrección posterior utiliza el mismo criterio primario equilibrado.
- El informe privado registra `checkpointSelectionMetric`, `bestValidationMacroLocaleF1`, `macroLocaleF1` y el número de locales evaluados en el historial/calibración.
- El conjunto test permanece separado y no participa en selección ni calibración.

## Pruebas

Se añaden regresiones que comprueban que dos locales con F1 0,90 y 0,30 reciben el mismo peso incluso si uno tiene 1.000 ejemplos y el otro 10; el resultado debe ser 0,60, no un promedio dominado por el locale grande. También se validan entradas vacías, conteos negativos y métricas fuera de [0,1].

Prueba focal:
`node --test tests/massive-intent-neural-head.test.mjs`

Suite de Área 2:
`npm --prefix 2 test`

## Resultado del entrenamiento real MASSIVE 1.1

El workflow público de adquisición y entrenamiento terminó correctamente. Se descargó el archivo original de 40.251.390 bytes y se verificó SHA-256 4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577. Licencia declarada: CC-BY-4.0, con atribución a FitzGerald et al. (2023), ACL 2023 y Amazon.

| Métrica | Validación | Test reservado |
|---|---:|---:|
| Ejemplos | 58.957 | 86.246 |
| Accuracy | 42,58 % | 43,44 % |
| Macro-F1 global | 39,05 % | 39,30 % |
| Macro-F1 equilibrado por locale | 38,62 % | 38,94 % |
| Cross-entropy | 2,2194 | 2,1872 |

El baseline trivial de clase mayoritaria en test obtuvo 7,03 % de accuracy y 0,22 % de macro-F1. El MLP entrenado superó ampliamente ese baseline en clasificación de intenciones. El mejor checkpoint se seleccionó en epoch 10 por macro-F1 medio por locale; el test no se usó para optimización. **Auditoría posterior:** en esta primera ejecución, el registro de los candidatos de calibración omitía el campo macroLocaleF1, por lo que la ordenación de la corrección posterior cayó al desempate por macro-F1 global. El código se corrigió después y ahora valida explícitamente el campo y tiene pruebas de regresión; las cifras de esta tabla pertenecen a la ejecución anterior a esa corrección y deben repetirse antes de aceptar el nuevo pipeline. El modelo del artefacto agregado pesa 4.068.506 bytes y no conserva frases originales ni identificadores de trabajadores.

Cobertura real de MASSIVE 1.1: 479.109 registros, 29 locales exactos y 28 idiomas base. No incluye checo (cs) ni ucraniano (uk); estos dos idiomas siguen pendientes de otra fuente compatible. Los locales más débiles en test fueron tamil (31,3 % macro-F1), árabe (31,8 %), hindi (31,9 %) y urdu (32,4 %). Esto define la prioridad de siguientes experimentos.

## Interpretación y límites

El resultado demuestra aprendizaje útil para **clasificación auxiliar de intenciones**, no comprensión narrativa, razonamiento, generación ni dominio de 30 idiomas/97 variantes. El baseline comparado es la clase mayoritaria, no un modelo anterior equivalente; por ello no debe presentarse como mejora sobre el modelo neuronal previo. El test mide las 29 etiquetas de locale representadas en MASSIVE, no la totalidad del objetivo DATA-30.

El informe del entrenamiento narrativo DATA-77 (ejecutado en otra área y no modificado aquí) registra cero ejemplos externos: no se debe confundir el éxito del entrenamiento MASSIVE de intenciones con el entrenamiento narrativo del motor. La incorporación de corpus externos a modelado narrativo requiere una fuente autorizada y un objetivo de aprendizaje compatible, con licencia y procedencia verificadas; no se deben convertir traducciones o textos sin anotación en ejemplos gold de causalidad/personajes.

No se altera el MLP de referencia ni se declara superioridad frente a un Transformer. El benchmark comparativo debe conservar la misma partición por obra, tokenizer, presupuesto de pasos/tiempo, semilla y evaluación por locale; el test se consulta una sola vez tras seleccionar la configuración.
## Próximos experimentos priorizados

1. Ejecutar baseline anterior y versión locale-balanced con los mismos datos, semilla y presupuesto; comparar macro-F1 por locale, peor locale, cross-entropy y dispersión entre locales.
2. Auditar cobertura de train/validation/test por locale y clases antes del entrenamiento; no ocultar locales ausentes.
3. Incorporar tokenización subléxica UTF-8/byte fallback como experimento independiente frente a n-gramas de caracteres, con vocabulario y hashes versionados.
4. Probar un Transformer pequeño como candidato A/B sin retirar el baseline, usando particiones por documento/obra y el mismo presupuesto.
5. Extender la supervisión narrativa de memoria y causalidad: los positivos disponibles en el último informe del RNN (16 y 5, respectivamente) son insuficientes para conclusiones estables. No reciclar anotaciones débiles como gold ni aumentar artificialmente sus conteos.

## Trazabilidad

La rama de trabajo es `codex/data30-locale-balanced-training`. Los cambios quedan dentro de `2/`; no se modifica ni fusiona ninguna otra carpeta. La aceptación final queda pendiente de repetir el entrenamiento MASSIVE tras la corrección de calibración y de completar la CI de esta revisión.
