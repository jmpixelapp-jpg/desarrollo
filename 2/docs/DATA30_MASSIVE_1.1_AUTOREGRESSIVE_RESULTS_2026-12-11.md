# DATA-30 — resultados del entrenamiento neuronal con MASSIVE 1.1

**Fecha:** 11 de diciembre de 2026  
**Área:** exclusivamente `2/`  
**Ejecución:** [GitHub Actions #326](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48746578943)  
**Pull request:** [#692](https://github.com/jmpixelapp-jpg/desarrollo/pull/692)  
**Commit evaluado:** `96dda1cfd24fc752ed519a55b0116a06e6525dcd`

## Resultado ejecutivo

Se descargó y preparó el corpus público MASSIVE 1.1, se entrenó el clasificador neuronal auxiliar y, por primera vez en este flujo, sus frases también alimentaron el modelo autoregresivo de caracteres propio de DATA-30. El workflow completo terminó correctamente: pruebas, descarga, verificación, entrenamiento, validación, publicación del artefacto y eliminación del staging privado.

Esto constituye entrenamiento real y una mejora medida entre dos configuraciones del modelo autoregresivo auxiliar. **No demuestra todavía una mejora del checkpoint principal DATA-77 ni completa el objetivo de 30 idiomas y 97 variantes.**

## Corpus, licencia e integridad

- Fuente: Amazon MASSIVE 1.1; licencia **CC BY 4.0**.
- Atribución conservada en el modelo y los informes: FitzGerald et al. (2023), *MASSIVE: A 1M-Example Multilingual Natural Language Understanding Dataset with 51 Typologically-Diverse Languages*, ACL 2023; Amazon.com Inc. o sus afiliadas; CC BY 4.0.
- Registros adquiridos y preparados: **479.109**.
- Particiones originales: train **333.906**, validation **58.957**, test **86.246**.
- Feed UTF-8 preparado: **355.117.899 bytes**.
- SHA-256 del archivo oficial: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- SHA-256 del JSONL preparado: `af95d4dfc7ad943779ef9973295c16da7df61a107238ce5fcd2f984036bc7d97`.
- Cobertura comprobada: **29 etiquetas regionales exactas / 28 idiomas base**. MASSIVE no aporta checo ni ucraniano; no se inventaron locales ni etiquetas para esos idiomas.
- Integridad entre particiones: se detectaron 11.854 conflictos de duplicación entre splits y se excluyeron 13.077 filas que no podían permanecer en el split menos restrictivo. También se excluyeron 8.122 duplicados dentro del mismo split y 1.692 frases demasiado cortas para el modelo de caracteres.
- El staging privado se eliminó al finalizar. No se publicaron frases, identificadores de registros, datos de workers, juicios ni hashes por texto.

## Entrenamiento autoregresivo de caracteres

Se entrenaron dos candidatos con exactamente las mismas muestras de MASSIVE:

- Contexto 2 (referencia).
- Contexto 8 (candidato).

Configuración: 4.350 muestras de entrenamiento en total, **150 por cada locale**, dos épocas, vocabulario máximo 1.024, embedding 8 y capa oculta 16. Se reservaron 96 documentos por locale para validación y 96 para test; las evaluaciones usaron 512 objetivos por locale y los mismos bytes objetivo para ambos candidatos.

La selección se hizo solo con validación. El candidato de contexto 8 cumplió la barrera de regresión por locale y fue seleccionado. El test independiente no intervino en esa selección.

| Métrica autoregresiva | Contexto 2 | Contexto 8 | Cambio |
|---|---:|---:|---:|
| Entropía cruzada macro en test | 4,6655 | 4,4764 | 4,05% menor |
| Bits por byte UTF-8 macro en test | 4,7263 | 4,5239 | 4,28% menor |
| Bits por byte UTF-8 agregados en test | 4,3861 | 4,2082 | 4,05% menor |
| Exactitud macro del siguiente carácter | 11,15% | 12,86% | +1,71 puntos |

El test independiente comprendió 14.848 objetivos distribuidos entre los 29 locales y 22.786 bytes UTF-8 objetivo. En validación, los bits por byte macro bajaron de 4,7269 a 4,5246. La pérdida de entrenamiento del candidato de contexto 8 pasó de 5,385 a 4,659 entre sus dos épocas.

**Interpretación correcta:** la configuración de contexto 8 modeló mejor el texto MASSIVE retenido que la configuración de contexto 2, con el mismo conjunto de entrenamiento. No es una comparación contra el checkpoint DATA-77 anterior ni una demostración de comprensión narrativa general.

## Cabeza neuronal auxiliar de intenciones

El clasificador MLP existente también fue entrenado con los **333.906 ejemplos reales** del split train, durante 10 épocas. En el test independiente de 86.246 ejemplos y 60 clases de intención obtuvo:

- Exactitud: **43,44%**.
- Macro-F1: **39,30%**.
- Referencia mayoritaria: exactitud **7,03%**, Macro-F1 **0,22%**.

La validación obtuvo 42,58% de exactitud y 39,05% Macro-F1. Estos números miden clasificación de intenciones del dataset, no generación libre ni comprensión de narraciones.

## Limitaciones detectadas y trabajo pendiente

- MASSIVE cubre 28 idiomas base, no los 30 objetivos, y no valida las 97 variantes regionales del proyecto.
- El modelo autoregresivo es auxiliar y pequeño: solo 4.350 muestras de ventanas de entrenamiento, aunque el corpus contiene muchos más registros.
- La comprobación breve de generación produjo caracteres nuevos en 16 de 28 idiomas base; en árabe, bengalí, griego, persa, hebreo, hindi, coreano, ruso, tamil, tailandés, urdu y chino produjo cero caracteres nuevos. Por tanto, la mejora de pérdida no debe confundirse con generación fiable en todos los idiomas.
- El modelo queda expresamente marcado como **no apto para producción** y no sustituye el checkpoint DATA-77.
- Próximo trabajo de mayor impacto: ampliar las muestras autoregresivas por locale sin desequilibrar los idiomas, mejorar el criterio de fin de secuencia y repetir evaluación externa/independiente en las 30 lenguas y 97 variantes. La evaluación debe incluir generación útil y no solo predicción del siguiente carácter.

## Artefacto verificable

El workflow publicó durante 30 días el informe de adquisición, el informe neuronal y los pesos del modelo:

[Descargar artefacto agregado MASSIVE 1.1](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48746578943/artifacts/16500728984)

El artefacto contiene el modelo aprendido y métricas agregadas; no incluye el corpus de frases original.