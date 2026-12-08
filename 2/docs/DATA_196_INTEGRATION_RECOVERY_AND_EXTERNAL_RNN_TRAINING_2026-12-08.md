# DATA-196 — recuperación de integración y entrenamiento externo real

**Fecha:** 2026-12-08  
**Área principal:** 2 — DATA-30  
**Commit de corrección de compilación:** `26589b24c7f59d9f82944459013f81449ccaa3f7`  
**Entrenamiento RNN exitoso:** [GitHub Actions #48063873485](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48063873485)

## 1. Error de integración corregido

La compilación TypeScript del motor COMPRENSIÓN-30 fallaba porque dos módulos exportaban interfaces distintas con el mismo nombre `NarrativeNeuralCalibrationScore`:

- `narrative-neural-sequence-engine.ts`: par de probabilidad/etiqueta positiva para calibrar umbrales.
- `narrative-neural-calibration-scoring.ts`: puntuación agregada de métricas por tarea.

Se renombró la interfaz de fila del primer módulo a `NarrativeNeuralThresholdCalibrationRow`, manteniendo intacta la interfaz de puntuación agregada. No se modificó la lógica de entrenamiento ni los pesos del modelo.

**Verificación:** el workflow #48063873485 completó compilación TypeScript, suite completa de pruebas COMPRENSIÓN-30, preparación privada de LitBank, entrenamiento/calibración/evaluación RNN, auditoría de fuente y publicación del informe agregado: SUCCESS.

## 2. Entrenamiento real con LitBank

Fuente fijada: LitBank, licencia CC BY 4.0, anotaciones de entidad/personaje, referencia, evento y diálogo. El paquete se preparó en staging privado efímero; la fuente aporta una obra/capítulo en inglés y únicamente al split train.

Resultados del workflow #48063873485:

| Métrica | Resultado |
|---|---:|
| Documentos propios DATA-77 | 1.940 |
| Ejemplos train combinados | 3.954 |
| Ejemplos calibration | 1.496 |
| Ejemplos test/evaluation | 10.368 |
| Ejemplos externos LitBank | 298 |
| Arquitectura | Elman RNN + BPTT, 8 cabezas |
| Versión | 0.5.0 |
| Configuración elegida | token 24, hidden 16, maxTokens 96, 1 época |

Los 298 ejemplos LitBank permanecen exclusivamente en train. LitBank no aporta un holdout independiente y no se contabiliza como cobertura de los 30 idiomas/97 variantes.

## 3. Calidad observada y límites

El entrenamiento terminó correctamente, pero la evaluación con weak labels sigue mostrando desequilibrios severos. Ejemplos de recall de la clase positiva en el test de 10.368 unidades:

| Tarea | Recall positivo |
|---|---:|
| character | 0,1404 |
| memory | 0,7778 |
| event | 0,1493 |
| dialogue | 0,8614 |
| reference | 1,0000 |
| temporal | 0,1878 |
| causal | 0,0000 |
| coherence | 0,5248 |

Estas métricas son de etiquetas débiles del corpus propio; no son evaluación gold humana. No se declara comprensión general ni aptitud de producción. El resultado revela que causal, temporal, character y event necesitan más positivos fiables; reference y dialogue necesitan controlar falsos positivos. El alto recall de reference no basta: su precisión positiva en esta evaluación es 0,3727.

La cobertura agregada 30/97 del informe corresponde al conjunto de entrenamiento DATA-77 + paquetes admitidos, principalmente por los datos propios del proyecto. No debe atribuirse a LitBank ni a Wikisource.

## 4. Wikisource: adquisición y siguiente ejecución

La ejecución exitosa anterior [#48061073514](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48061073514) adquirió 29 páginas/revisiones fijadas, de 27 idiomas base, con 2.790.579 bytes de texto en staging privado. Se conservaron licencias de transcripción CC BY-SA 4.0 (28 páginas) y CC BY-SA 3.0 (1 página), distintas del dominio público declarado para las obras subyacentes.

El adaptador preparó 3.664 ejemplos de etiquetas débiles (458 por cada una de las ocho tareas) desde 27 obras/grupos en 27 idiomas base. Todo el material Wikisource quedó en train; no añadió calibración ni test. No aporta cobertura exacta de variantes regionales. Los datos brutos y el modelo no se publicaron en Git.

Una nueva ejecución de adquisición y entrenamiento Wikisource fue disparada después de corregir la compilación: [#48063873258](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48063873258). Su resultado debe registrarse solo después de finalizar.

## 5. DATA-195: contrato de alimentación

- Las pruebas ahora leen el catálogo canónico `data/source-corpus-intake/target-registry.json`; ya no usan un catálogo ficticio de 97 tags.
- Se agregó el comando `npm run validate:neural-feed -- --input <feed.jsonl> --catalog <catalog.json> --output .private-training-corpus/neural-feed`.
- El validador permanece como contrato de admisión; todavía no se declara conectado a la ruta de entrenamiento de LitBank/Wikisource. Esas rutas usan sus adaptadores de derechos específicos.

## 6. Próximos trabajos paralelos

1. Finalizar y auditar el nuevo workflow Wikisource; no promover etiquetas débiles como gold.
2. Corregir la cobertura de positivos para causal/temporal/character/event usando anotaciones de fuente compatibles y balance por tarea, sin reutilizar test.
3. Añadir más obras verificadas en idiomas con menos cobertura (especialmente árabe, indonesio, turco y otros objetivos ausentes de esta tanda); no inferir variantes regionales.
4. Incorporar al entrenamiento los nuevos paquetes DATA-30 solo después de validación de evidencia, licencia y partición por obra.
5. Mantener MASSIVE como tarea auxiliar de intención/slots y Tatoeba CC0 como material lingüístico no etiquetado; no mezclarlos como anotaciones narrativas.

## 7. Privacidad y reproducibilidad

Los textos completos, paquetes JSONL y checkpoints se mantienen en staging/artefactos privados efímeros. En Git se versionan código, manifiestos de procedencia y métricas agregadas sin texto de origen ni IDs de trabajadores. El workflow de entrenamiento exitoso no usa claves API ni requiere secretos del usuario.


## 8. Revalidación tras la corrección

- El workflow [Area 2-3 integration #48064196309](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48064196309) terminó **SUCCESS**. Pasaron TypeScript/build de Área 2, auditoría de unión externa, build de Área 3, suite completa de pruebas de Área 2, suite de Área 3 y pruebas reales de integración Área 2 → Área 3.
- El workflow [Area 3 quality #48064187710](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48064187710) terminó **SUCCESS**.
- El workflow Wikisource [#48063873258](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48063873258) terminó **SUCCESS** después de la corrección TypeScript. La adquisición de 29 páginas y el entrenamiento RNN se completaron, con 3.664 ejemplos externos weak-label train-only; 7.320 ejemplos train combinados, 1.496 calibration y 10.368 evaluation. La cobertura 30/97 del informe pertenece al conjunto DATA-77 + paquete externo, no a Wikisource.
- El nuevo barrido de dos épocas y exponentes 0,5/0,75/1,0 quedó activado en el commit `8ceab47445d9cff1d1a4ce21797b1a2ee66ee909`; su ejecución de LitBank #48064496431 sigue en curso al registrar este avance. La ejecución Wikisource correspondiente #48064496231 fue cancelada por la cola/concurrencia, no por fallo de código.
