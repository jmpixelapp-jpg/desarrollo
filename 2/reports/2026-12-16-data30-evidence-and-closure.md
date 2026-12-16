# DATA-30 — evidencia operativa y ruta de cierre (2026-12-16)

**Ámbito de este registro:** exclusivamente `2/`.  
**Propósito:** separar resultados medidos, validaciones CI, trabajo en curso y condiciones aún no satisfechas.  
**Regla de evidencia:** una descarga o preparación no se contabiliza como entrenamiento; una métrica experimental no se interpreta como comprensión semántica ni como calidad de producción.

## 1. Estado de la implementación inspeccionada

La carpeta contiene actualmente:

- adquisición y preparación de corpus propios y externos;
- políticas de admisión de fuentes y comprobación de licencias/procedencia;
- preparación Unicode y normalización;
- tokenizador subword multilingüe;
- modelos neuronales de caracteres y subwords, incluido Transformer autoregresivo;
- checkpoints privados y reanudables;
- validación de feeds, separación train/calibration/test y huellas SHA-256;
- evaluación por idioma base y tag exacto, y comparación pareada de ejecuciones.

La presencia de estos componentes acredita implementación de infraestructura, no cobertura completa ni competencia demostrada en los 97 tags.

## 2. Último resultado de entrenamiento cuantificado disponible

El informe operativo anterior registra la ejecución experimental DATA-30 autoregresiva #49504080535, sobre el commit `031d1b3e`:

| Indicador | Resultado registrado |
|---|---:|
| Documentos train | 15.129 |
| Documentos calibration | 191 |
| Muestras held-out | 5.000 |
| Bits por byte held-out | 3,008481 |
| Perplexity held-out | 32,095669 |
| Exactitud de siguiente carácter | 0,1982 |
| Evaluación agregada | 30 idiomas / 97 variantes |
| Idiomas con smoke de generación | 30/30 |

**Fuente externa efectivamente usada:** IndicCorpV2. El informe no atribuye ese resultado a Tatoeba ni a Wikisource.

**Límites declarados por la ejecución:** `humanGold=false`, `productionEligible=false`, `rawTextPublished=false`. Es evidencia de entrenamiento experimental y evaluación automática, no prueba de comprensión semántica, fluidez ni preparación para producción.

## 3. Adquisición externa: estado que no debe confundirse con entrenamiento

El seguimiento del 15-12 documenta que Tatoeba CC0 se descargó y preparó en una ejecución, mientras la adquisición de páginas Wikisource seguía en curso en la última observación disponible. No quedó acreditado en ese registro el consumo conjunto de Tatoeba + Wikisource por el optimizador.

Por tanto, hasta que exista un recibo de ejecución posterior que lo pruebe:

- Tatoeba: adquisición/preparación registrada; consumo por el modelo de esa tanda no acreditado.
- Wikisource: adquisición incompleta en la última observación registrada; consumo no acreditado.
- IndicCorpV2: consumo efectivo acreditado en el entrenamiento experimental #49504080535.

No sumar datos adquiridos o preparados al total de muestras entrenadas.

## 4. CI observado el 16-12

### Rama principal `main`

Los workflows disparados por el commit `c145e517d8bf477eaa0ad2b72b2347613aa2e64a` estaban en ejecución al consultar:

- Area 2-3 narrative integration #49799529033: iniciada; aún no había llegado a las pruebas de Folder 2.
- Cross-area contract integration #49799529001: iniciada; la compilación de Folder 3 estaba en curso.

### PR #901 — contrato explícito de gradient clipping

PR: https://github.com/jmpixelapp-jpg/desarrollo/pull/901  
Rama: `fix/data30-transformer-clipnorm-contract-main-v4-20261216`  
Commit inspeccionado: `97ecaf2d88f76d7841b18d23b35856e5e54c4235`

El cambio declara explícitamente `gradientClipNorm: 1` en la configuración Transformer y añade aserciones para comprobar que el recibo de entrenamiento y el límite efectivo coinciden.

En la consulta de #49799754695 y #49799754633:

- compilación/typecheck de Folder 2: success;
- auditoría de paquetes originales 30 idiomas: success;
- verificación de muestras base: success;
- ingestión local de recursos originales: success;
- compilación/typecheck de Folder 3: success;
- en Area 2-3 integration, suite de Folder 2: success;
- auditoría de corpus QA asistido por IA 30/97: success;
- las suites posteriores de Folder 1/Folder 3 y la integración final seguían en curso.

**No declarar el PR ni el conjunto completo de CI como success** mientras las ejecuciones permanezcan activas. La corrección de clipping no incorpora datos ni representa por sí misma una mejora de calidad del modelo.

## 5. Prioridades de cierre con impacto medible

1. Terminar y verificar las ejecuciones CI activas; conservar los fallos concretos y no inferir éxito por compilación aislada.
2. Completar la adquisición Wikisource desde manifiestos fijados y fuentes con derechos verificables; conservar fallos por fuente para que una descarga bloqueada no detenga las demás.
3. Ejecutar la preparación Tatoeba CC0 y Wikisource en un mismo paquete privado, con recibos separados de origen, release, licencia, bytes, SHA-256, documentos y tags.
4. Entrenar el mismo motor con IndicCorpV2 + Tatoeba + Wikisource sólo cuando cada fuente pase su política; verificar muestras consumidas por fuente, idioma y variante tanto en BPE como en Transformer.
5. Comparar baseline y candidato sobre idéntico test reservado, sin contaminarlo con datos externos de entrenamiento ni calibración.
6. Publicar únicamente métricas agregadas: pérdida, bits/byte, perplexity, muestras consumidas, idiomas/tags cubiertos, regresiones y generación smoke. Mantener textos y checkpoints en workspace privado.
7. Priorizar la expansión del manifiesto donde la evidencia del 15-12 mostró menor densidad: 21 idiomas con una sola página Wikisource en aquel manifiesto; después reforzar los idiomas con dos páginas y los tags regionales no representados. La cantidad de páginas no equivale a cobertura lingüística suficiente.

## 6. Criterios de aceptación pendientes

DATA-30 no se declara terminado hasta demostrar, con artefactos reproducibles:

- corpus autorizado y trazable, separado por fuente y licencia;
- cobertura adquirida, preparada y consumida informada por separado para 30 idiomas y 97 variantes;
- deduplicación, integridad y particiones sin fuga;
- entrenamiento reproducible y checkpoints recuperables;
- evaluación held-out pareada antes/después por idioma y variante;
- análisis de regresiones y ausencia de afirmaciones de comprensión no respaldadas;
- build, typecheck, suite y workflows pertinentes completados.

**Conclusión de esta fotografía:** la infraestructura neuronal y de datos está implementada en buena medida y existe un resultado experimental real con IndicCorpV2. El cierre sigue bloqueado por la demostración de cobertura y consumo de fuentes adicionales, la evaluación comparativa posterior y la finalización de CI. No se declara DATA-30 completo ni motor competente en 30 idiomas/97 variantes.
