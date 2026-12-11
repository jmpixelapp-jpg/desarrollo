# DATA-30 — muestreo jerárquico por idioma, variante, fuente y documento (2026-12-11)

## Problema comprobado

El muestreador anterior recorría todas las etiquetas exactas de variante mediante round-robin global. Esto distribuía de forma relativamente uniforme por etiqueta, pero no por idioma base: un idioma que declaraba más variantes podía recibir más muestras totales que otro con menos variantes. La cuota de fuente se equilibraba dentro de la etiqueta, pero varios documentos de una misma fuente podían consumir muestras consecutivas antes de que participaran los demás documentos.

El problema afecta a la distribución del presupuesto de optimización; no demuestra por sí solo una mejora o regresión de calidad lingüística. La cobertura de etiquetas tampoco equivale a que cada variante disponga de un corpus regional independiente.

## Corrección aplicada en esta rama

Los tres entrenadores —modelo autoregresivo de caracteres, BPE-MLP y Transformer BPE— usan ahora una jerarquía determinista:

1. **Idioma base:** cuota máxima igual, derivada de `ceil(maxSamples / número de idiomas presentes)`. Una lengua con datos insuficientes no transfiere automáticamente su cuota a una lengua sobrerrepresentada.
2. **Variante exacta:** round-robin entre variantes del mismo idioma; no se infiere una variante desde la etiqueta base.
3. **Fuente:** round-robin dentro de cada variante, conservando `sourceId`.
4. **Documento:** round-robin dentro de cada fuente para evitar que una obra larga consuma por adelantado el presupuesto.
5. **Límite de variante:** se mantiene `perLocaleSampleLimit` como techo; el presupuesto total no supera `maxSamples`.

La selección y el orden son deterministas. Los objetivos EOS, las particiones train/calibration/test y los validadores de licencia/procedencia no se alteran.

## Evidencia y diagnóstico

El workflow DATA-30 autoregresivo más reciente inspeccionado (run [48717559867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48717559867)) entrenó el modelo de referencia con 457 escritos DATA-77 originales y evaluó 5.000 objetivos retenidos, con 30 idiomas y 97 etiquetas. El resultado agregado fue cross-entropy 4,2438, perplejidad 69,6742, precisión de siguiente carácter 16,18 % y 3,6807 bits por byte UTF-8. Es un baseline experimental; no es evidencia de comprensión ni de mejora sobre corpus externos.

En ese mismo smoke, el candidato de tercera época fue rechazado por su calibración. La comparación BPE-MLP/Transformer mantuvo BPE-MLP como candidato experimental y rechazó la robustez del Transformer: 3/97 variantes superaron el umbral de regresión por variante, con una regresión máxima aproximada de 0,5149. Ambos permanecen fuera de producción.

## Cambios incluidos

- `scripts/neural-character-language-model.mjs`: muestreo jerárquico y estadísticas `samplesByLanguage` / `perLanguageSampleQuota`.
- `scripts/neural-subword-language-model.mjs`: la misma jerarquía compartida por BPE-MLP y Transformer; estadísticas por idioma base.
- `scripts/train-neural-character-language-model.mjs`: informa cuotas por idioma y exige que ambas variantes BPE/Transformer tengan la misma distribución lingüística, cobertura positiva en 30 idiomas y cumplimiento de la cuota.
- Pruebas adversariales con dos idiomas y número muy diferente de variantes, fuentes y documentos; verifican igualdad del presupuesto por idioma, reparto por variante, fuente y documento.
- El baseline de caracteres no se elimina; no se promueve ningún checkpoint por esta modificación.

## Fuentes externas y separación de datos

La corrección es independiente de la fuente de entrenamiento. Los corpus externos pueden alimentar únicamente el split train cuando la fuente, release, obra, transcripción y licencia concreta están aprobados y fijados en el manifiesto correspondiente. Sus textos permanecen separados de los escritos originales del proyecto, de los datos de calibración y del test. No se usan claves API obligatorias ni se publica texto fuente en los informes.

## Validación pendiente

El cambio y las pruebas se han preparado en una rama separada. La aprobación de los tests unitarios, el typecheck, la integración y el entrenamiento real con los corpus externos debe confirmarse en los workflows de esta rama antes de afirmar que la corrección está validada o que mejoró las métricas. No se fusiona automáticamente.

## Siguiente paso

Ejecutar las pruebas completas; después repetir el entrenamiento con el mismo corpus, seed, vocabulario, contexto, épocas y presupuesto global. Comparar distribución efectiva por idioma/variante/fuente/documento, calibración y test retenido, además de cross-entropy, perplejidad, precisión y bits por byte. En paralelo, continuar adquiriendo/preparando corpus autorizados para idiomas de baja cobertura y mantener separadas las evaluaciones de comprensión narrativa.


## Iteración de calibración y control de regresión (11-12-2026)

La primera ejecución de la rama (run [48727565894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48727565894), commit inicial de esta PR) pasó el entrenamiento técnico, pero su test retenido empeoró frente al baseline DATA-77-only anterior:

| Ejecución | Muestras test | Cross-entropy | Perplejidad | Precisión siguiente carácter |
|---|---:|---:|---:|---:|
| Baseline previo, run [48717559867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48717559867) | 5.000 | 4,2438 | 69,67 | 16,18 % |
| Primer reparto jerárquico, run [48727565894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48727565894) | 5.000 | 4,4836 | 88,55 | 13,94 % |

No se acepta esa primera configuración como mejora. Su informe mostró muestras máximas desiguales por idioma, porque el presupuesto por variante no permitía que todas las lenguas alcanzaran la cuota. La política se corrigió para el siguiente intento:

- Caracteres: el baseline histórico DATA-77-only consumió 13.623 muestras reales. El candidato equilibrado se fija en el mismo total: 454 muestras por cada idioma y una muestra adicional para tres idiomas. La diferencia máxima entre idiomas es una muestra. El muestreador de referencia mantiene `legacyLocaleQuotaBudget=24000`, que reproduce el techo histórico; su presupuesto efectivo sigue siendo 13.623 muestras.
- BPE-MLP y Transformer: presupuesto común 4.980 = 30 × 166; límite 256 por variante para que los idiomas con menos variantes puedan alcanzar su cuota.
- La selección de candidato falla cerrada si un idioma no alcanza la cuota completa o si los dos modelos subléxicos no reciben exactamente la misma distribución.
- Se conserva la misma arquitectura pequeña, semilla, vocabulario, longitud de contexto y número de épocas; no se escala el modelo para ocultar el problema.

La primera CI con 13.500 muestras completó el smoke pero obtuvo CE 4,6089, perplejidad 100,37 y precisión 13,92 % en test; por eso no se conserva ese presupuesto reducido. La iteración de 18.000 muestras exactas por idioma completó smoke, pero obtuvo CE 4,6334, perplejidad 102,86 y precisión 13,74 %, peor que el baseline anterior. No se acepta como mejora. La comparación actual vuelve al mismo presupuesto histórico de 13.623 muestras, con un candidato legacy y otro equilibrado; el último run está pendiente de confirmar ambos resultados.

## Uso externo comprobado y límites de adquisición

Hay evidencia histórica de entrenamiento real con corpus externos, no solo de descarga:

- El run [48464778005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464778005) confirmó 10.023 muestras del LM de caracteres, repartidas en 7.795 muestras originales, 659 Tatoeba CC0 y 1.569 Wikisource. Test retenido de aquella configuración: CE 4,1957; perplejidad 66,40; precisión 18,84 %. Es una ejecución histórica y no se compara directamente con el smoke actual porque los presupuestos/configuraciones no son idénticos.
- El run [48526449121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449121) consumió 88.847 documentos/frases de origen: 457 escritos originales, 86.954 registros Tatoeba CC0 (20 idiomas) y 1.436 documentos Wikisource (30 lenguas base). El LM seleccionó 13.623 contextos de entrenamiento y evaluó 5.000 objetivos retenidos: CE 4,4191; perplejidad 83,02; precisión 14,52 %. Es una evidencia real de uso de las dos fuentes externas, pero el resultado no mejoró el smoke DATA-77-only anterior. Los informes no deben traducir 88.847 documentos de origen en 88.847 muestras de gradiente.
- La familia BPE externa recibió 2.364 muestras comunes: 1.440 originales, 335 Tatoeba y 589 Wikisource. El Transformer tuvo menor CE media en esa ejecución, pero falló la compuerta de robustez por regresiones en variantes; BPE-MLP quedó como candidato experimental, sin promoción a producción.

Política operativa sin secretos obligatorios:

- **Tatoeba CC0**: exportación oficial fijada por versión y SHA-256; train-only; excluir audio, usuarios y metadatos demográficos.
- **Wikisource**: descarga pública sin clave, solo páginas/revisiones fijadas y obras con derechos revisados individualmente; registrar por separado los derechos de la obra y la licencia de transcripción; preservar atribución/share-alike cuando aplique; separar train/calibration/test por obra.
- **MASSIVE 1.1**: descarga pública CC BY 4.0 sin secreto y entrenamiento supervisado auxiliar de intención; conservar atribución y particiones originales. No convertir sus ejemplos de intención en texto literario o evidencia de comprensión narrativa.
- **Common Voice v27**: el catálogo de metadatos se puede consultar sin clave, pero el workflow separado de adquisición de frases requiere `MDC_API_KEY`. No se usará como fuente obligatoria de la ruta sin secretos ni se intentará eludir el control.
- **PleIAs Common Corpus**: la adquisición completa sigue bloqueada por el límite de 300 MB del servicio de lectura de grupos Parquet; la inspección de metadatos/footer no equivale a corpus descargado.
- **FineWeb-2**: en espera de revisión de derechos por documento; no entra al entrenamiento mientras siga en estado hold.

En la ruta sin claves, continuar primero con Tatoeba + Wikisource, ampliar obras individuales especialmente para farsi, tamil, japonés, coreano, chino, vietnamita e hindi, y usar MASSIVE solo en su tarea auxiliar. La cobertura de una lengua base no demuestra corpus regional independiente ni cubre automáticamente los 97 tags.

## Validación del cambio de código y cierre

Los workflows de PR #689 ejecutan en paralelo el smoke DATA-30, las pruebas de integración Área 2–3, los contratos entre áreas y la prueba neuronal DATA-77. La ejecución DATA-77-only valida el cambio de muestreo y el contrato del entrenador, pero no descarga corpus externos. La re-ejecución externa debe realizarse mediante el workflow externo habilitado en la rama por defecto cuando los cambios puedan entrar en el flujo aprobado; no se fusiona esta PR ni se modifican otras carpetas para forzar esa ejecución.


## Comparación de referencia con presupuesto emparejado

Se añadió un control explícito para evitar que el muestreador nuevo desplace al baseline sin demostrar una mejora:

- `baseline-v0.2` ejecuta el muestreador histórico locale→fuente, conservado solo como referencia comparativa.
- `balanced-language-v1` ejecuta idioma base→variante exacta→fuente→documento.
- Ambos deben consumir exactamente 13.623 objetivos reales: la referencia ejecuta el muestreador histórico con límite de salida 24.000 y reproduce 13.623 muestras disponibles; el candidato equilibrado se limita a 13.623, distribuido como 454/455 por idioma. Mantienen la misma semilla, vocabulario 4.096, embedding 8, hidden 16, contexto 8, dos épocas y learning rate 0,035.
- La referencia usa límite histórico 256 por locale; el candidato equilibrado usa hasta 600 por locale y debe aportar 454/455 muestras en cada uno de los 30 idiomas.
- Los dos candidatos se calibran en los mismos 30 idiomas/97 variantes. La selección se hace exclusivamente con calibración y la compuerta de regresión por variante. El test se calcula después y no participa en la selección.
- El modelo histórico permanece elegible como referencia; el candidato equilibrado solo puede desplazarlo si supera la compuerta y consigue un mejor score de calibración.
- El informe publica muestras por idioma y estrategia de muestreo de ambos candidatos, además de bits por byte UTF-8 para comparar unidades de tokenización diferentes.

La prueba adversarial confirma el motivo de la corrección: con un idioma que tiene una variante y otro que tiene cuatro, el muestreador histórico asigna 60/240 bajo un presupuesto de 300; el nuevo reparte 150/150 (y cuando el presupuesto no es divisible, asigna el resto de forma determinista, con diferencia máxima de una muestra). El CI de esta comparación está en [run 48729136577](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48729136577). Sus métricas finales se añadirán cuando el job complete y no se infieren a partir de la prueba sintética.

