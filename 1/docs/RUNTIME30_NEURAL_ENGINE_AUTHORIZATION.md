# Autorización expresa del propietario — motor neuronal RUNTIME-30

**Identificador:** `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`  
**Fecha de aprobación:** 2026-12-06  
**Ámbito exclusivo:** RUNTIME-30, carpeta `1/`, repositorio `jmpixelapp-jpg/desarrollo`.  
**Estado:** autorización concedida y entrenamiento privado real completado con las 30 fuentes exactas de la allowlist en el workflow #47621199460. La configuración inicial se documenta en la arquitectura; la ampliación a 2 épocas/embedding 12/vocabulario 192 está implementada y pendiente de ejecución y evaluación.

## 1. Autorización

El propietario autoriza expresamente diseñar, implementar, entrenar, ajustar, evaluar, ejecutar e integrar un **motor neuronal multilingüe propio** como componente de RUNTIME-30.

La autorización incluye:
- diseñar e implementar desde cero la arquitectura del modelo, encoder, segmentador/tokenizer propio, objetivos de entrenamiento, cabezas de tarea, optimizador, bucles de entrenamiento, inferencia, serialización y evaluación;
- entrenar y ajustar parámetros propios mediante aprendizaje autosupervisado y/o multitarea;
- utilizar para ese entrenamiento los textos auténticos de las **30 fuentes exactas** de la allowlist canónica `1/data/external-corpus/authorized-literature-sources-v1.json`, y únicamente esas fuentes mientras no exista una ampliación posterior;
- crear y conservar de forma privada checkpoints, pesos, vocabularios/segmentaciones derivados, manifiestos, métricas y artefactos técnicos del modelo, con hashes, versiones y trazabilidad;
- utilizar los datos propios/sintéticos del proyecto para pruebas de contratos, depuración y evaluación interna, identificándolos correctamente y sin presentarlos como corpus auténtico ni gold;
- conectar el motor neuronal con los motores estadístico y lingüístico especializado mediante los contratos de `1/docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md`.

Esta autorización amplía expresamente el permiso anterior de RUNTIME-30, que cubría entrenamiento estadístico pero no neuronal. La autorización neuronal **no se extiende** a otras fuentes, repositorios, áreas o proyectos.

## 2. Fuentes y licencias

Para entrenamiento neuronal externo se permite exclusivamente el contenido de las 30 entradas exactas de la allowlist vigente. Se mantienen todas las comprobaciones por obra: identidad, autoría, idioma/variante, edición, procedencia, jurisdicción, licencia, integridad y calidad/OCR.

- Aceptar únicamente las obras cuya entrada individual haya sido verificada como CC0 1.0 o dominio público en la jurisdicción pertinente.
- No extender el permiso a otras obras del mismo repositorio, colecciones completas, nuevas ediciones, traducciones o fuentes parecidas.
- Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus y cualquier fuente fuera de la allowlist siguen bloqueados para adquisición y entrenamiento.
- Una fuente adicional requiere nueva autorización expresa, actualización versionada de la allowlist y auditoría de licencia/procedencia antes de descargarla.
- Esta autorización no permite copiar ni adaptar código de terceros.

## 3. Implementación propia y exclusión de modelos de terceros

El motor neuronal debe ser una implementación propia del proyecto. No se permite:
- descargar, integrar, ajustar, destilar o reutilizar modelos preentrenados o pesos de terceros;
- usar APIs, servicios de inferencia, endpoints, SDKs o motores neuronales externos como sustituto del motor propio;
- copiar código fuente, implementaciones o componentes propietarios de terceros;
- incorporar dependencias que oculten una llamada a un modelo externo.

Se pueden usar herramientas generales de desarrollo y bibliotecas matemáticas/de bajo nivel solo si su licencia se audita, su uso se documenta y no sustituyen la implementación lingüística/neuronal propia. La lista de dependencias deberá registrar nombre, versión, licencia, función y justificación. No incorporar una dependencia nueva sin revisar su licencia y superficie de privacidad.

## 4. Privacidad, retención y publicación

- El texto bruto de entrenamiento se procesa en entorno privado y controlado; no se publica, versiona ni se incluye en logs, reportes o artefactos CI.
- No subir corpus, extractos, OCR, frases fuente ni ejemplos memorizables a repositorios públicos.
- Los checkpoints y pesos derivados se mantienen privados, con acceso restringido, hashes, versión de arquitectura, manifiesto de entrenamiento y política de retención.
- Antes de distribuir o publicar pesos, checkpoints, vocabularios o cualquier artefacto neuronal, realizar una auditoría específica de licencia, privacidad, memorización/regurgitación y posible reconstrucción de contenido. Esta autorización no implica permiso automático de publicación.
- Incluir pruebas de memorización/regurgitación y extracción de secuencias; si aparecen fragmentos reconocibles de fuentes, bloquear distribución y corregir el pipeline/modelo.
- Borrar temporales de corpus al finalizar cada trabajo, salvo que el almacenamiento privado de entrenamiento haya sido explícitamente configurado y protegido; nunca versionarlos.

## 5. Reproducibilidad y evaluación obligatoria

Cada entrenamiento debe registrar:
- identificador y versión del modelo/arquitectura;
- lista exacta de fuentes y versiones de allowlist, licencias y hashes;
- idiomas/variantes cubiertos y distribución de datos por idioma;
- objetivo(s), hiperparámetros, tokenizer/segmentador y configuración;
- semillas, particiones train/validation/test sin fuga, hashes de los conjuntos y entorno de ejecución;
- métricas por idioma, variante, escritura y tarea; latencia, memoria y tamaño de checkpoint;
- pruebas adversariales, ambigüedad, negación, mezcla de idiomas, entradas fuera de distribución, abstención y memorización;
- fallos conocidos, sesgos, límites y decisión de promoción/rechazo.

No confundir pérdida de entrenamiento con comprensión. No declarar un idioma cubierto porque haya recibido algunos ejemplos. Los resultados IA se etiquetan `ai-reference` o `internal-evaluation`, nunca `human-gold` ni `independent-gold`. La evaluación interna IA es obligatoria; la validación humana externa no es requisito del proyecto.

## 6. Separación de los tres motores

1. **Motor estadístico:** aprende patrones estadísticos de los corpus autorizados. Conserva su pipeline y artefactos separados; las puntuaciones son evidencia candidata, no probabilidad calibrada.
2. **Motor neuronal multilingüe:** aprende representaciones contextuales con parámetros propios entrenados bajo esta autorización. Aporta evidencia contextual y puntuaciones con versión y calibración declarada.
3. **Motor lingüístico especializado:** integra morfología, sintaxis, semántica, relaciones gramaticales/semánticas, ambigüedad, pragmática, idiomatismos y matices culturales mediante recursos y análisis explícitos.

El reconciliador preserva todas las evidencias, contradicciones y alternativas. No permite que un motor fuerce una interpretación única cuando exista ambigüedad o evidencia insuficiente.

## 7. Desarrollo simultáneo obligatorio

Los cuatro frentes avanzan en paralelo, con integración y regresiones frecuentes:

- **A — Estadístico:** robustecer perfiles, diversidad y calibración; verificar consumo en runtime; medir sesgos y límites.
- **B — Neuronal:** construir arquitectura propia, segmentación/tokenización, entrenamiento, checkpoints privados, inferencia y evaluación por idioma/variante.
- **C — Lingüístico especializado:** profundizar morfología, sintaxis, semántica contextual, relaciones, ambigüedad, modismos, pragmática y cultura.
- **D — Integración/evaluación IA:** conectar los motores, reconciliar evidencia, probar conflictos/abstención, medir por idioma/variante/capa y ejecutar regresiones.

Cada tanda de trabajo debe tocar más de un frente cuando sea técnicamente razonable, sin sacrificar compilación, pruebas ni trazabilidad. No se debe esperar a terminar un motor para avanzar los demás.

## 8. Límites de esta autorización

Esta aprobación permite el desarrollo y entrenamiento privado del motor neuronal propio con las fuentes enumeradas. No garantiza que el modelo alcance comprensión completa, no equivale a una certificación lingüística, no aprueba la publicación de pesos y no libera ninguna fuente externa adicional. Los permisos legales/licencias por obra siguen siendo condición previa de uso.

## 9. Registro y rendición de cuentas

Mantener esta autorización como referencia canónica junto con `PROJECT_PERMISSIONS.md`, `AGENTS.md`, `1/docs/EXTERNAL_CORPUS_TRAINING_POLICY.md` y `1/docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md`. Toda ejecución debe actualizar `1/ESTADO_Y_PROGRESO.md` y la bitácora técnica con commit, cambios, fuentes/artefactos utilizados, pruebas, resultados, limitaciones y siguiente trabajo. No declarar implementación, entrenamiento, integración o éxito de CI sin evidencia verificable.


## 10. Ampliación expresa del propietario — entrenamiento con DATA-30 propio (2026-12-06)

La orden maestra del propietario del 2026-12-06 establece que el motor neuronal propio debe aprender de los datos de DATA-30 y autoriza crear, ampliar, preparar y utilizar los corpus del proyecto para desarrollar y entrenar el sistema. En consecuencia, además de la vía externa limitada a las 30 fuentes exactas de la allowlist, queda autorizada una vía separada de entrenamiento privado con los escritos originales creados por el proyecto y registrados en `2/data/original-written-corpus-30/`.

Esta ampliación:
- se limita al corpus original propio de DATA-30 con procedencia verificable;
- mantiene la clasificación `assistant-generated-original-project-writing`, `humanAuthored=false`, `thirdPartyContentUsed=false` y `goldStatus=not-gold`;
- no convierte datos sintéticos en corpus humano ni gold;
- no amplía la allowlist de fuentes externas ni autoriza nuevas obras de terceros;
- requiere checkpoints y reportes separados de la vía externa, con manifiesto, hashes, partición train/holdout y evaluación por cada uno de los 97 tags;
- mantiene los checkpoints privados y bloquea su distribución hasta auditoría de memorización/regurgitación, licencia y privacidad.

La implementación se especifica en [RUNTIME30_DATA30_OWNED_NEURAL_TRAINING.md](RUNTIME30_DATA30_OWNED_NEURAL_TRAINING.md). El script y las pruebas no acreditan entrenamiento ejecutado; solo el workflow/runner que complete el entrenamiento podrá hacerlo.


## 8. Experimento de capacidad ampliada — 2026-12-06

Se incorporaron parámetros reproducibles y acotados al trainer externo: `--neural-epochs` (1–5), `--neural-embedding-size` (2–32), `--neural-max-vocabulary` (32–512) y `--neural-learning-rate` ((0, 0.1]). El workflow de la allowlist exacta ejecuta ahora 6.000 puntos de código por obra, 2 épocas, embedding 12, vocabulario 192 y learning rate 0,02. El entrenamiento solo puede consumir las 30 entradas exactas de la allowlist; no se habilitan nuevas fuentes. La ejecución y métricas del nuevo experimento siguen pendientes de CI.
