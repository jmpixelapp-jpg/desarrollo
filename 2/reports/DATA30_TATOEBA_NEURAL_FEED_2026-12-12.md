# DATA-30 — Tatoeba CC0: incorporación neuronal y auditoría causal

**Fecha:** 2026-12-12  
**Ámbito de cambios de esta rama:** exclusivamente `2/`.  
**Rama de endurecimiento:** `data30/tatoeba-receipt-integrity-20261212`.  
**Estado:** primera ejecución real terminada; ablaciones de Tatoeba en LM de caracteres y Transformer BPE añadidas y pendientes de CI.

## 1. Adquisición y entrenamiento reales

La ejecución [DATA-30 fresh Tatoeba CC0 neural training #48998149646](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48998149646) terminó correctamente el 2026-12-12.

| Evidencia | Resultado |
|---|---:|
| Tatoeba CC0 preparado | 86.970 documentos |
| Idiomas base presentes en Tatoeba | 20 |
| Versión de adquisición | `2026-12-12` |
| SHA-256 de la exportación | `f0638ae2554c98fd1d9ffcd0c0036f1da2c3d38514b25c6d3cf1208b149fa5dc` |
| IndicCorpV2 CC0 preparado | 13.607 documentos |
| Idiomas IndicCorpV2 | bn 3.332; hi 3.730; ta 3.606; ur 2.939 |
| Documentos de entrenamiento combinados | 102.099 |

Los documentos externos permanecieron train-only. No se incorporaron al inventario de escritos originales DATA-30 ni a calibración o test. El job publicó checkpoints y métricas agregadas y eliminó los archivos privados de fuente al terminar.

### Consumo real por optimizador

| Modelo | Muestras totales | Tatoeba CC0 | IndicCorpV2 |
|---|---:|---:|---:|
| LM autoregresivo de caracteres | 94.175 | 976 | 226 |
| BPE-MLP | 48.000 | 11.346 | 2.400 |
| Transformer BPE | 48.000 | 11.346 | 2.400 |

Esto demuestra que Tatoeba llegó a tres optimizadores. No demuestra por sí solo que mejore la generalización.

## 2. Evaluación independiente obtenida

### LM autoregresivo de caracteres

En 5.000 objetivos retenidos DATA-77:

| Métrica | Resultado |
|---|---:|
| Cross-entropy | 3,495155 |
| Perplejidad | 32,955410 |
| Exactitud del siguiente carácter | 19,68 % |
| Bits por byte UTF-8 | 3,031408 |
| Idiomas / variantes evaluados | 30 / 97 |
| Comprobaciones de generación | 30 / 30 |

### Transformer BPE

En 3.840 objetivos retenidos:

| Métrica | Resultado |
|---|---:|
| Cross-entropy | 4,719550 |
| Perplejidad | 112,117839 |
| Exactitud del siguiente token | 5,2865 % |
| Bits por byte UTF-8 | 3,227910 |
| Variantes evaluadas | 97 |

Estos valores son resultados de esta ejecución experimental. No deben compararse con ejecuciones que usen otro tokenizador, configuración, presupuesto o partición.

## 3. Señal negativa detectada en IndicCorp

La ablación emparejada del LM de caracteres mantuvo los mismos hiperparámetros, el mismo test y el mismo presupuesto de 94.175 muestras; solo retiró IndicCorp:

| Métrica | Con IndicCorp | Sin IndicCorp |
|---|---:|---:|
| Cross-entropy | 3,495155 | 3,478908 |
| Bits por byte | 3,031408 | 3,017316 |
| Exactitud siguiente carácter | 19,68 % | 18,26 % |

La contribución de IndicCorp fue negativa en la métrica global de pérdida y bits por byte en esta configuración. Por idioma, bengalí, hindi y urdu retrocedieron; tamil mejoró. En las 97 variantes, 40 mejoraron y 57 retrocedieron.

**Decisión:** no aumentar automáticamente la cuota IndicCorp del LM de caracteres. Las proporciones deben seleccionarse con calibración y volver a probarse en un test retenido intacto. La fuente sigue siendo autorizada, pero su admisión legal no equivale a utilidad demostrada para cada arquitectura.

## 4. Endurecimiento de procedencia Tatoeba en esta rama

Se reforzó la frontera adquisición → entrenamiento:

- El importador registra `retrievedAt` al completar la descarga y conserva los bytes originales exactos en el staging privado.
- El recibo vincula la fecha ISO declarada con el día real de recuperación.
- El entrenador vuelve a leer el archivo privado original y calcula su longitud y SHA-256; no confía solo en el JSON de recibo.
- Se exigen URL oficial exacta, host final `downloads.tatoeba.org`, export CC0, privacidad y ausencia de reconstrucción de snapshots históricos en el camino de entrenamiento fresco.
- El entrenador vuelve a analizar el TSV privado original y reconcilia cada registro preparado con su fila fuente por ID, texto, idioma, URL, licencia y fecha de modificación.
- Cada registro debe conservar el ID numérico original, URL oficial de la frase, versión, licencia CC0 y hash de texto. No se infieren variantes regionales.
- Las fechas futuras siguen un validador ISO real, sin una expresión limitada a diciembre de 2026.

Las pruebas nuevas rechazan fechas inconsistentes, URL falsificada, reconstrucción histórica, bytes alterados y SHA-256 discordante.

## 5. Ablaciones nuevas en ejecución

Se añadieron dos comparaciones controladas, sin modificar el test:

1. **LM de caracteres:** conserva IndicCorp y todos los escritos de proyecto, retira solo Tatoeba y exige idéntico presupuesto y distribución por los 30 idiomas y 97 variantes.
2. **Transformer BPE:** conserva fijo el mismo tokenizador, configuración y test, retira solo Tatoeba del entrenamiento del Transformer y exige idéntico presupuesto y distribución por idioma/locale.

Estas ablaciones permitirán distinguir si Tatoeba aporta valor al modelo de caracteres, al Transformer BPE, a ambos o a ninguno. Sus resultados todavía no están disponibles; no se anticipa ninguna conclusión.

## 6. Límites y estado

- La ejecución inicial demuestra adquisición CC0 y consumo real por tres optimizadores.
- No demuestra todavía que Tatoeba mejore el modelo: falta la ablación causal.
- La ablación de IndicCorp muestra que una fuente autorizada puede perjudicar una configuración concreta.
- `productionEligible=false`, `humanGold=false` y `rawTextPublished=false` se conservaron.
- La rama de endurecimiento cambia solo archivos dentro de `2/`; no modifica ni integra desarrollos de otras carpetas.

**CI de la rama:** [DATA-30 fresh Tatoeba CC0 neural training #49000330465](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49000330465).
