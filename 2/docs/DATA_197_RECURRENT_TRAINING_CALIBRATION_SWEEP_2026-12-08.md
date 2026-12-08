# DATA-197 — ajuste de entrenamiento recurrente con validación independiente

**Fecha:** 2026-12-08  
**Área:** 2 — seguimiento DATA-30 / integración COMPRENSIÓN-30  
**Código experimental:** `3/scripts/train-narrative-neural-multitask.mjs`  
**Ejecuciones nuevas:** [LitBank #48064496431](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48064496431) · [Wikisource #48064496231](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48064496231)

## Motivo

La ejecución LitBank #48063873485 completó compilación, pruebas y entrenamiento real. La evaluación débil mostró alta variabilidad entre tareas y predicciones extremas en algunas clases: causal tuvo recall positivo 0; temporal 0,1878; event 0,1493; character 0,1404. En otras tareas la sensibilidad aumentó a costa de precisión. No se debe promover ese checkpoint como comprensión narrativa.

## Cambio experimental

Se amplió la comparación de entrenamiento de una a dos épocas por candidato y se redujo el rango de pesos de clase:

- Antes: exponentes `[1.0, 1.5, 2.0]`, una época por candidato.
- Ahora: exponentes `[0.5, 0.75, 1.0]`, dos épocas por candidato.
- El selector utiliza únicamente calibration para escoger el candidato.
- El split test permanece reservado y se consulta después de elegir configuración y calibrar umbrales.
- El presupuesto de operaciones sigue imponiendo un límite dinámico de tokens por documento; no se aumenta sin límite el coste de BPTT.

La hipótesis que se evalúa es que una ponderación positiva menos agresiva, junto con más pasadas, mejore el equilibrio entre recall y precisión. No se presupone que vaya a mejorar: se compararán macro-F1, balanced accuracy y métricas por clase/tarea.

## Datos y separación

- LitBank CC BY 4.0: solo spans fuente-anotados de character/reference/event/dialogue, train-only.
- Wikisource: obras y transcripciones con revisión de derechos por obra y licencia de transcripción separada; anotaciones generadas por IA marcadas como weak labels, train-only.
- DATA-77: conserva train/calibration/test por obra y los 30 idiomas/97 tags del corpus propio.
- Los ejemplos externos no se incorporan al test ni se usan para calibrar si su partición es train-only.

## Criterio de aceptación

No se declara una mejora por aumento de accuracy bruta. El nuevo experimento debe mostrar, en test reservado, cambios reproducibles en macro-F1 y balanced accuracy por tarea, sin empeorar de forma extrema la precisión positiva ni el recall positivo. Las etiquetas débiles se mantienen como tales; no equivalen a gold humano ni a evaluación lingüística nativa.

## Estado

El cambio de configuración quedó publicado en `main` en el commit `8ceab47445d9cff1d1a4ce21797b1a2ee66ee909`. Los workflows de reentrenamiento fueron encolados automáticamente. Los resultados deben añadirse cuando GitHub Actions complete ambos experimentos.


## Resultado verificado — ejecución LitBank #48064496431

La ejecución terminó correctamente (commit de entrenamiento `8ceab47445d9cff1d1a4ce21797b1a2ee66ee909`):

- Datos: 3.954 ejemplos de entrenamiento, 1.496 de calibración y 10.368 de test; LitBank aportó 298 ejemplos de un trabajo/capítulo en inglés, exclusivamente train-only.
- Configuración elegida con calibración: 2 épocas, exponent de peso de clase 0,5, ventana máxima 96 tokens, hidden size 16.
- Accuracy de entrenamiento sobre etiquetas débiles: 84,04%; calibración: 80,41%; test: 55,02%.
- Cobertura del corpus DATA-77 evaluado: 30/30 idiomas y 97/97 tags. Esto describe cobertura de ejemplos propios del proyecto, no cobertura lingüística de LitBank.
- Los resultados por tarea no permiten aceptar el modelo como comprensión narrativa: memory tuvo recall positivo 0; character 0,105; reference 0,959; temporal 0,813; causal 0,738; dialogue 0,867, pero con precisión positiva muy baja en varias tareas. La exactitud global es engañosa por el desequilibrio de clases.
- Conclusión: la ejecución demuestra entrenamiento recurrente real y pipeline integrado, pero no una mejora aceptable de comprensión. Se mantiene como checkpoint experimental, no como modelo validado.

## Incidencia de concurrencia corregida

La ejecución Wikisource #48064496231 fue cancelada mientras la ejecución LitBank #48064496431 sí completó. El workflow de adquisición pública y el de entrenamiento neuronal compartían el mismo grupo de concurrencia `area2-wikisource-public-seed`, por lo que una ejecución podía cancelar a la otra. Se separó el grupo del entrenamiento neuronal a `comprension30-wikisource-neural-training`. El cambio permite que adquisición y entrenamiento de Wikisource no se cancelen mutuamente; la siguiente ejecución automática verificará la corrección.

## Configuración posterior

El archivo de entrenamiento recibió cambios posteriores en `main`; el estado actual debe leerse desde `3/scripts/train-narrative-neural-multitask.mjs`, no inferirse de la configuración histórica de la ejecución #48064496431. Esta documentación conserva los parámetros exactos de esa ejecución y no atribuye sus métricas a configuraciones posteriores.


## Corrección del bloqueo de licencia y nueva ejecución

La puerta inicial del workflow solo admitía licencias CC0/dominio público para la transcripción, aunque el manifiesto revisado declara 28 páginas CC BY-SA 4.0 y una CC BY-SA 3.0, y el importador y el paso posterior ya validan y contabilizan esas licencias. Esto provocaba un bloqueo antes de descargar datos, pese a que la política de fuentes autoriza explícitamente las licencias con atribución y share-alike.

Se corrigió la puerta para admitir CC BY-SA 3.0/4.0 únicamente cuando:
- la obra subyacente sigue siendo dominio público o CC0;
- cada obra conserva la revisión asistida por IA con evidencia de alta confianza y jurisdicción;
- las variantes regionales conservan evidencia exacta por tag;
- el importador confirma la licencia de transcripción real y conserva la procedencia/atribución.

No se relajó la revisión de derechos de la obra ni se admiten licencias NC/ND. El workflow ya inició una nueva ejecución con el cambio: [#48070228750](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48070228750). Su resultado de adquisición y entrenamiento queda pendiente de verificación.


## Segundo bloqueo de Wikisource resuelto — admisión por capa (2026-12-08)

La ejecución #48070228750 descargó correctamente las 29 páginas de 27 idiomas, generó el manifiesto de secuencias y construyó el paquete externo. El entrenamiento se detuvo en el validador estricto de derechos porque la comprobación final seguía exigiendo CC0/dominio público también para las capas de transcripción. Esto contradijo la verificación previa que ya había admitido explícitamente las transcripciones CC BY-SA 3.0/4.0.

Corrección aplicada en `3/src/narrative-neural-external-package.ts`:
- Las capas de obra subyacente siguen requiriendo revisión de dominio público en la jurisdicción.
- Las capas Wikisource de texto/transcripción pueden usar CC0/PD o CC BY-SA 3.0/4.0.
- Para CC BY-SA se exige coincidencia exacta de licencia en metadatos de página/revisión, atribución no vacía y obligación share-alike explícita.
- Se mantienen los controles globales de permisos, privacidad, evidencia HTTPS y rechazo de NC/ND.

Se actualizó la prueba correspondiente: ahora verifica que una transcripción CC BY-SA exacta y atribuida se admite, en vez de bloquearla. Commits: `02e1a68cb647070cfac1ec552c952812cb300e34` y `1e5db569ac9902b3b5aaaa368f399abcc058d653`.

Verificación automática de esta corrección:
- Area 3 quality: ejecución #48070763456, en curso al documentar.
- Integración narrativa 2–3: #48070763430, en cola.
- Adquisición/entrenamiento Wikisource: #48070763444, en cola.
- Entrenamiento baseline DATA-77: #48070763381, en cola.

La ejecución anterior #48070228750 queda registrada como fallida durante validación de derechos, después de preparar datos; no se contabiliza como entrenamiento completado. Los resultados de la nueva ejecución se añadirán solo tras revisar sus logs.
