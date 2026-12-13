# DATA-194 — entrenamiento neuronal auxiliar con MASSIVE 1.1

**Fecha de actualización:** 2026-12-10  
**Área:** 2  
**Estado:** preparado para reejecución pública sin credenciales; adquisición y entrenamiento solo se consideran completados cuando el workflow termina correctamente.

## Fuente y derechos

- Dataset oficial: Amazon MASSIVE 1.1.
- Descarga: archivo público oficial de Amazon S3, sin API key.
- Licencia declarada: CC BY 4.0; conservar atribución de FitzGerald et al. (ACL 2023) y Amazon.
- Uso: cabeza neuronal auxiliar de comprensión de intención/slots, no sustituto de la RNN narrativa ni corpus genérico de prosa.
- Alcance de fuente: 29 etiquetas regionales correspondientes a 28 idiomas base. No se cuenta como cobertura de 30 idiomas ni como 97 variantes DATA-30.

## Trabajo que ejecuta CI

1. Valida mapa de locales, política de derechos y pruebas del importador.
2. Descarga el archivo oficial, comprueba HTTPS, tamaño e integridad.
3. Extrae únicamente los campos necesarios para intención y slots; excluye identificadores de trabajadores, juicios y demografía.
4. Conserva particiones train/dev/test originales.
5. Entrena una cabeza neuronal auxiliar con datos reales supervisados.
6. Calcula baseline mayoritario, pesos por clase y por locale, métricas por clase y por idioma base.
7. Comprueba que el test no se usa para optimización y publica únicamente informe agregado, modelo y atribución; no publica el texto bruto.

## Criterios de aceptación

- 29/29 locales con ejemplos reales.
- 28/28 idiomas base representados.
- Test separado y no usado para optimización.
- Métricas macro-F1, por clase y por idioma base; comparación con baseline mayoritario.
- Informe y modelo con tamaños positivos y metadatos de atribución.
- El resultado se considera una tarea auxiliar supervisada. No prueba generación narrativa, razonamiento general ni dominio de las 97 variantes.

## Límites operativos

Common Voice se mantiene separado: el workflow actual depende de una credencial MDC y no se activa sin ella. No se inventan credenciales ni se simula una descarga. MASSIVE se ejecuta sin credenciales. PleIAs permanece sujeto a extracción por fila y revisión de licencia; no se declara entrenamiento desde un escaneo de metadatos.


## Resultado verificado — 2026-12-13

La ejecución pública **[49101912133](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49101912133)** terminó con éxito. El artefacto agregado publicado es `data30-massive-1.1-aggregate-report` (ID `16671122852`, SHA-256 del artefacto `00ef724e11819ab3f435f8d4bdd13574db4f37c91e511dbf2176ec28ef6929fd`). El archivo conserva informe agregado, modelo y atribución; no incluye el texto bruto de los ejemplos. El staging privado se eliminó al finalizar.

### Adquisición y particiones

- 479.109 ejemplos oficiales, con licencia CC BY 4.0 y atribución conservada.
- 29/29 locales exactos y 28/28 idiomas base representados por esta fuente.
- Particiones originales: 333.906 train, 58.957 validation y 86.246 test.
- Cada uno de los 29 locales aporta 16.521 ejemplos; chino está representado por zh-CN y zh-TW.
- La fuente no cubre checo (`cs`) ni ucraniano (`uk`); no equivale a cobertura DATA-30 de 30 idiomas o 97 variantes.

### Cabeza neuronal de intención

- 60 clases; 10 épocas; 333.906 ejemplos de entrenamiento.
- Validation: accuracy 42,58 %, macro-F1 39,05 %.
- Test intacto: accuracy **43,44 %**, macro-F1 **39,30 %**, cross-entropy 2,18724.
- Baseline mayoritario en el mismo test: accuracy 7,03 %, macro-F1 0,22 %.
- Exactitud por locale: mínimo 37,49 % en ar-SA; máximo 52,08 % en da-DK. El macro-F1 mínimo fue 31,27 % en ta-IN.
- El test no se utilizó para optimizar el modelo.

### Cabeza neuronal de presencia de slots

- Tarea: clasificación multietiqueta de presencia de tipos de slots; **no** predice límites ni spans.
- 55 tipos; 333.906 ejemplos de entrenamiento.
- Supervisión comprobada en los 29 locales para train, validation y test.
- Validation: micro-F1 24,41 %, macro-F1 17,50 %, exact-set accuracy 15,85 %.
- Test intacto: micro-precision 17,81 %, micro-recall 37,46 %, **micro-F1 24,15 %**, macro-F1 17,28 %, exact-set accuracy 16,59 %.
- El test no se utilizó para optimizar el modelo.

### Integridad, privacidad y límites

- El modelo publicado contiene pesos y etiquetas, no utterances; `rawUtterancesStoredInModel=false`.
- No se conservaron identificadores de trabajadores ni juicios individuales.
- El artefacto publicado contiene únicamente informe agregado, modelo y atribución; los textos y staging privados se eliminaron.
- Resultado experimental auxiliar. No acredita comprensión narrativa, razonamiento general, generación multilingüe ni cobertura de las 97 variantes.
- La cabeza de slots todavía tiene F1 bajo; no se declara apta para producción. La prioridad siguiente es mejorar la calidad por locale y la detección de slots sin tocar el conjunto de test para ajustar hiperparámetros.


## Resultado

La ejecución debe consultarse en GitHub Actions. Esta actualización del documento vuelve a activar el workflow de adquisición pública, porque el repositorio aún no registra una ejecución MASSIVE exitosa. Los conteos y métricas solo se completarán después de que el workflow termine correctamente.

**Uso complementario:** los ejemplos MASSIVE no se mezclan en el LM autoregresivo ni en el corpus literario. Se entrenan como cabeza neuronal auxiliar de intención/slots con licencia CC BY 4.0 y atribución preservada. La evaluación por locale y clase aporta una señal separada para la competencia semántica, sin presentarla como comprensión narrativa.
