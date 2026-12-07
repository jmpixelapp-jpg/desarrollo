# Autorización expresa del propietario — motor neuronal RUNTIME-30

**Identificador:** `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`  
**Fecha de aprobación:** 2026-12-06  
**Ámbito exclusivo:** RUNTIME-30, carpeta `1/`, repositorio `jmpixelapp-jpg/desarrollo`.  
**Estado (2026-12-07):** autorización concedida; entrenamiento privado v0.4.0 completado con corpus CC0/dominio público verificado en CI #47754018866. El entrenador admite reanudación incremental del bundle de los tres motores y el workflow contempla pull/push cifrado mediante secretos. Sin embargo, los logs de #47754018866 confirman que los tres secretos de almacenamiento estaban vacíos: esa ejecución entrenó desde cero y eliminó los checkpoints temporales. La persistencia remota real sigue pendiente de configurar y verificar. El almacén AES-256-GCM ahora comprueba que un repositorio GitHub de destino sea efectivamente privado antes de descargar o subir; las nuevas pruebas/CI están en curso.

## 1. Autorización

El propietario autoriza expresamente diseñar, implementar, entrenar, ajustar, evaluar, ejecutar e integrar un **motor neuronal multilingüe propio** como componente de RUNTIME-30.

La autorización incluye:
- diseñar e implementar desde cero la arquitectura del modelo, encoder, segmentador/tokenizer propio, objetivos de entrenamiento, cabezas de tarea, optimizador, bucles de entrenamiento, inferencia, serialización y evaluación;
- entrenar y ajustar parámetros propios mediante aprendizaje autosupervisado y/o multitarea;
- utilizar para ese entrenamiento textos auténticos de **tantas fuentes externas como sean necesarias**, sin límite máximo de fuentes ni límite de una fuente por idioma, siempre que cada obra/recurso se verifique individualmente como CC0 1.0 o dominio público comprobable y se registre en la allowlist versionada `1/data/external-corpus/authorized-literature-sources-v1.json`;
- crear y conservar de forma privada checkpoints, pesos, vocabularios/segmentaciones derivados, manifiestos, métricas y artefactos técnicos del modelo, con hashes, versiones y trazabilidad;
- utilizar los datos propios/sintéticos del proyecto para pruebas de contratos, depuración y evaluación interna, identificándolos correctamente y sin presentarlos como corpus auténtico ni gold;
- conectar el motor neuronal con los motores estadístico y lingüístico especializado mediante los contratos de `1/docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md`.

Esta autorización amplía expresamente el permiso anterior de RUNTIME-30, que cubría entrenamiento estadístico pero no neuronal. Para RUNTIME-30, el propietario autoriza agregar nuevas fuentes y repositorios sin solicitar una autorización adicional por cada fuente. El permiso no se extiende a otras áreas o proyectos.

## 2. Fuentes y licencias

Para entrenamiento estadístico y neuronal externo se permite ampliar la allowlist con cualquier cantidad de obras y recursos adicionales. Las 30 entradas iniciales son el punto de partida, no un techo. Cada entrada nueva debe superar las comprobaciones por obra: identidad, autoría, idioma/variante, edición, procedencia, jurisdicción, licencia, integridad y calidad/OCR.

- Aceptar únicamente las obras cuya entrada individual haya sido verificada como CC0 1.0 o dominio público en la jurisdicción pertinente.
- No dar por autorizada una colección completa por el mero hecho de que una obra de ella sea CC0/PD: cada obra/recurso debe tener evidencia propia de derechos y procedencia.
- No usar material CC-BY, CC-BY-SA, CC-BY-NC, CC-BY-ND, licencias desconocidas o derechos no verificables. No usar traducciones/ediciones modernas protegidas.
- La autorización del propietario ya cubre nuevas fuentes; no se requiere pedir permiso adicional por cada una. Sí es obligatorio incorporarlas a la allowlist versionada y completar la auditoría de licencia/procedencia antes de adquirirlas.
- Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, CLDR como corpus y cualquier otra fuente deben evaluarse individualmente; quedan fuera hasta que se demuestre CC0 1.0 o dominio público verificable. No se aceptan automáticamente por nombre de corpus.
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

### Control técnico adicional de retención privada — 2026-12-07

- El workflow `area-1-runtime30-licensed-literature-training.yml` solo intenta reanudar/publicar el bundle cuando están configurados conjuntamente `RUNTIME30_CHECKPOINT_STORE_URL`, `RUNTIME30_CHECKPOINT_STORE_TOKEN` y `RUNTIME30_CHECKPOINT_ENCRYPTION_KEY`; si falta alguno de los tres, falla ante configuración parcial o entrena temporalmente desde cero si faltan todos.
- Para endpoints GitHub Contents API, `runtime30-private-checkpoint-store.mjs` consulta primero los metadatos del repositorio y exige `private: true`. Si el repositorio es público, no puede verificarse o la consulta falla, se bloquea la transferencia antes de leer/escribir el blob.
- El contenido transportado sigue cifrado con AES-256-GCM; el archivo descifrado se escribe con permisos privados fuera del repositorio. Esta protección no demuestra que el secreto/endpoint esté configurado: la ejecución #47754018866 mostró los tres secretos vacíos y no persistió checkpoints.
- Commit de implementación: `5153c5641ae69b720c93872448955a690af868d3`; prueba de rechazo de repositorios públicos: `123c7c9cdd298a13e93a5fb0b7780be2a97de04e`. CI posterior todavía en ejecución.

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

Esta aprobación permite el desarrollo y entrenamiento privado de los motores propios estadístico y neuronal con un número ilimitado de fuentes adicionales, sujeto a verificación individual CC0 1.0/dominio público y registro de procedencia. No garantiza comprensión completa, no equivale a certificación lingüística, no aprueba publicación de pesos y no elimina la obligación de verificar derechos por obra.

## 9. Registro y rendición de cuentas

Mantener esta autorización como referencia canónica junto con `PROJECT_PERMISSIONS.md`, `AGENTS.md`, `1/docs/EXTERNAL_CORPUS_TRAINING_POLICY.md` y `1/docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md`. Toda ejecución debe actualizar `1/ESTADO_Y_PROGRESO.md` y la bitácora técnica con commit, cambios, fuentes/artefactos utilizados, pruebas, resultados, limitaciones y siguiente trabajo. No declarar implementación, entrenamiento, integración o éxito de CI sin evidencia verificable.
