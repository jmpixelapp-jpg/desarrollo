# DATA-138 — ensayo ampliado de corpus externo Tatoeba (30 × hasta 4.000)

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Fecha de preparación:** 2026-12-02  
**Área:** Carpeta 1 — datos lingüísticos  
**Rama:** `main`  
**Tipo:** adquisición real temporal, auditoría, manifiesto, lectura verificada y perfil estadístico por idioma

## Objetivo

Repetir la cadena real que ya se validó en DATA-130 y DATA-137, elevando el límite del ensayo desde 2.000 a un máximo de 4.000 registros aceptados por idioma base. El objetivo teórico es 120.000 registros; el resultado efectivo depende de disponibilidad, licencia, aprobación, estado de orfandad, deduplicación y filtros preventivos por idioma.

## Ejecución automatizada

El workflow `.github/workflows/area-1-runtime-and-corpus.yml` contiene un paso de una sola ejecución, activado únicamente por el mensaje de commit:

`[live-private-external-training-data-4000]`

Invoca `prepareAndTrainExternalCorpusProfiles`, que llama al orquestador privado y después al entrenador DATA-139, con:

- 30 idiomas objetivo.
- Máximo de 4.000 registros aceptados por idioma.
- 1.000 registros por página.
- Timeout por petición: 15.000 ms.
- Presupuesto de espera/reintento acumulado: 60.000 ms para toda la adquisición, compartido entre los 30 idiomas.
- Circuit breaker: tras agotar el presupuesto o confirmar timeouts consecutivos, deja de enviar consultas adicionales.
- Licencias permitidas por el registro de fuentes y el importador.
- Almacenamiento bajo `RUNNER_TEMP`, nunca en una ruta versionada.
- Auditoría Tatoeba, manifiesto de metadatos y lector streaming completo.
- DATA-147 vuelve a leer el mismo manifiesto y genera métricas agregadas de calidad por idioma. El ensayo exige que el informe tenga estado `analyzed`, el mismo total de filas y el mismo SHA-256 del manifiesto; si no, el entrenador queda bloqueado.
- Entrenamiento del perfil estadístico de n-gramas Unicode de órdenes 1–3, privado y separado por idioma.
- DATA-148 emite progreso seguro cada 1.000 filas del perfil (solo contadores y código de idioma, nunca frases).
- SHA-256 del archivo del perfil recalculado independientemente antes de aceptar la ejecución.
- Eventos de progreso seguros tras cada página y cada idioma, sin transcripciones.

## Reanudación local

La nueva ingesta cuenta con checkpoints privados por página. Si una descarga se interrumpe, no sumar los registros parciales al volumen aceptado; usar `--resume` con el mismo contrato de idiomas, licencias, límite y tamaño de página. La siguiente ejecución revalida los registros y completa el lote antes de generar manifiesto/perfil. Guía: [DATA-144](DATA_144_RESUMABLE_TATOEBA_ACQUISITION.md).

## Puertas de aceptación

El ensayo solo pasa si:

1. El pipeline devuelve `prepared-and-trained` con cobertura real 30/30.
2. Los 30 idiomas tienen al menos un registro; ningún idioma supera 4.000.
3. La adquisición no registra errores.
4. La auditoría acepta el corpus sin incidencias y confirma el mismo total.
5. El manifiesto está listo y coincide en recuento con la adquisición.
6. El lector consume todos los registros y confirma el mismo SHA-256 del manifiesto.
7. El entrenador utiliza exactamente todas las filas verificadas; sus filas, idiomas y hash de manifiesto coinciden con la etapa de preparación.
8. El modelo estadístico se escribe bajo `RUNNER_TEMP`, su SHA-256 coincide con un recálculo independiente y no contiene frases ni n-gramas literales.
9. Corpus, manifiesto y perfil permanecen en almacenamiento temporal privado del runner, sin commit ni artefacto.
10. No se crean datos de validación o prueba y no se entrena ningún modelo neuronal.

## Límites

El perfil creado sí es un artefacto estadístico entrenado, pero **no** es un LLM ni una red neuronal y no aprende semántica, sintaxis profunda o comprensión narrativa. El resultado tampoco equivale a persistencia en el PC del propietario, revisión nativa, representatividad equilibrada, calidad gold ni aceptación de DATA-30/RUNTIME-30/COMPRENSIÓN-30. No se mezclan estos registros con los borradores originales asistidos por IA ni con manuscritos. Cada registro conserva procedencia, idioma, licencia y atribución cuando corresponde.

## Controles añadidos para la reejecución

La ruta de esta ejecución incorpora la auditoría DATA-147 obligatoria y la telemetría segura DATA-148. El informe de calidad se guarda exclusivamente en el directorio temporal privado del runner junto al manifiesto. La aceptación del entrenamiento depende también de que el informe y el manifiesto coincidan exactamente; un diagnóstico incompleto impide iniciar el perfil.

## Estado

**Estado: completado y verificado.** El workflow [#47032338129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032338129) cerró `success` con `prepared-and-trained`: 115.414 registros Tatoeba, 30/30 idiomas, cero errores, auditoría sin incidencias, lector/manifiesto/DATA-147 coincidentes y perfil con SHA-256 verificado. El resultado completo, distribución por idioma, licencias y retención están en la sección final de esta ficha.


## Validación de configuración del paso de entrenamiento

El cambio del workflow que conecta la adquisición ampliada con DATA-140 se publicó en el commit `b0122b4024929b7a3f27244cf07a0aecd3e732cd`. La validación ordinaria de Área 1 [#47025392939](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47025392939) terminó `success`; ese push no contenía el marcador de adquisición, por lo que valida sintaxis/configuración del workflow pero **no ejecuta** la descarga real ni el entrenamiento. La ejecución especial ampliada se completó en [#47032338129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032338129) y su resultado quedó documentado al final de esta ficha.



## DATA-143 — límite operativo de red y concurrencia para la reejecución

El paso de adquisición utiliza el presupuesto compartido de DATA-143: hasta 60 segundos de espera acumulada en reintentos, timeout de 15 segundos por petición y corte global al agotar presupuesto. Las ejecuciones live también comparten un grupo de concurrencia para impedir descargas masivas simultáneas. Esto reemplaza la antigua interpretación de dos minutos por respuesta. La prueba CI debe confirmar que una respuesta sostenida de error no multiplica peticiones a los 30 idiomas.


## Reejecución optimizada — DATA-150 + DATA-151

Se activa un nuevo ensayo con el entrenador DATA-150 (agregación de n-gramas y hash de formas únicas) y el resumen DATA-151 (mínimo/mediana/máximo/promedio y bandas de volumen por idioma). La CI independiente de Carpeta 1 ya aprobó type-check/build, 1.779/1.779 pruebas, auditoría de los 30 paquetes propios, muestras originales y preflight. El nuevo paso masivo volverá a ejecutar adquisición → auditoría → manifiesto → lector → DATA-147 → perfil estadístico, y cancelará el runner anterior que no publicó progreso ni resultado final. El almacenamiento seguirá siendo temporal y privado del runner.


## Estado de la reejecución optimizada — 2026-12-03

- El intento anterior [#47030843869](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47030843869) quedó `cancelled` por no avanzar ni publicar resultado.
- Se lanzó el reemplazo [#47032338129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032338129), con DATA-150 y DATA-151; el paso live terminó `success` y sus 115.414 registros fueron auditados, leídos y usados para entrenar el perfil.
- DATA-154 añade ahora el evento de inicio por idioma para mejorar observabilidad en reejecuciones. El runner #47032338129 empezó antes de ese commit, así que no recibe retroactivamente el nuevo evento.
- La consulta inicial del runner mostró logs parciales; posteriormente se leyó el resumen final y se reconciliaron todos los totales y hashes.
- El reemplazo mantiene el marcador de concurrencia para no ejecutar dos adquisiciones masivas simultáneas. Los datos solo existen en almacenamiento temporal de runner y no se suben como artifacts.


## DATA-154 — progreso visible desde el inicio de cada idioma

Se añadió el evento `tatoeba-language-started` antes de la primera solicitud de cada idioma. El evento contiene únicamente idioma base, código ISO de la fuente, posición/total del idioma y objetivo por idioma. Se propaga desde la adquisición a la consola local y al job live de GitHub Actions; no incluye transcripciones, IDs de oración, autores, hashes ni URLs.

La regresión de adquisición verifica que los dos idiomas comienzan en orden, que los contadores son 1/2 y 2/2, y que no se filtra texto de la muestra. Commit: [DATA-154](https://github.com/jmpixelapp-jpg/desarrollo/commit/3317b355dee74a3133e6e37efbb21119da293a09). CI aprobada: [#47033887530](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47033887530) con 1.779/1.779 PASS y la revisión posterior [#47035668966](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47035668966) con 1.782/1.782 PASS.


## Resultado definitivo del workflow #47032338129 — 2026-12-03

El ensayo live terminó **success** con `prepared-and-trained`. Se adquirieron **115.414 registros** Tatoeba en **30/30 idiomas**, sin errores ni archivos parciales. El auditor de Tatoeba devolvió `pass` con **0 incidencias**; el manifiesto quedó `ready` con 30 archivos. El lector consumió 115.414 filas y 128.278.506 bytes, confirmando el mismo SHA-256 del manifiesto que DATA-147 analizó: `7970fe8d84526664875566ef04a05f992b5426969cf347db6e7f762ffbf6d5dc`.

### Distribución aceptada por idioma

| Código | Registros | Código | Registros | Código | Registros |
|---|---:|---|---:|---|---:|
| ar | 4.000 | bn | 4.000 | cs | 4.000 |
| da | 4.000 | de | 4.000 | el | 4.000 |
| en | 4.000 | es | 4.000 | fa | 4.000 |
| fr | 4.000 | he | 4.000 | hi | 4.000 |
| id | 4.000 | it | 4.000 | ja | 4.000 |
| ko | 4.000 | nl | 4.000 | no | 4.000 |
| pl | 4.000 | pt | 4.000 | ro | 4.000 |
| ru | 4.000 | sv | 4.000 | ta | 574 |
| th | 4.000 | tr | 4.000 | uk | 4.000 |
| ur | 2.840 | vi | 4.000 | zh | 4.000 |

28 idiomas llegaron al límite de 4.000; urdu quedó en 2.840 y tamil en 574. DATA-151 informó mínimo 574, mediana 4.000, máximo 4.000 y promedio 3.847,13 registros por idioma; 30 idiomas alcanzaron 100, 29 alcanzaron 1.000, 29 alcanzaron 2.000 y 28 alcanzaron 4.000.

### Licencias y perfil

El lector identificó **98.457 filas CC BY 2.0 FR** y **16.957 filas CC0 1.0**. La procedencia y atribución por registro permanecen en el corpus privado. No redistribuir el corpus ni el perfil sin revisar las obligaciones aplicables de CC BY 2.0 FR. El entrenador utilizó exactamente 115.414 filas y 30 idiomas. El perfil estadístico Unicode de n-gramas (no LLM ni red neuronal) tiene SHA-256 `53bb24c6a215679530422d67c2eb3893dc86800041c9fa4d900135a124bb9138`, coincidente con el recálculo independiente. No almacena frases ni n-gramas literales.

### Retención y alcance

El workflow [#47032338129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47032338129) mantuvo corpus, manifiesto, informe y perfil bajo `RUNNER_TEMP`; no se subieron artifacts ni se versionaron archivos. Es evidencia de adquisición real y entrenamiento temporal verificados, **no** una copia persistente en el PC del propietario. La persistencia local se obtiene ejecutando DATA-153 en Windows. El contenido es texto de oraciones Tatoeba; no equivale a literatura equilibrada, gold humano, comprensión semántica ni aceptación LANG/RUNTIME/COMPRENSIÓN.
