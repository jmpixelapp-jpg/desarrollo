# Validación reproducible y CI — Área 1

**Paquete:** `@motor-literario/ingestion`  
**Ruta de ejecución:** `1/`  
**Rama de trabajo:** `main`  
**Estado:** typecheck/build/tests y benchmark aprobados por CI cruzada en el snapshot del 2026-11-30.

## 1. Qué valida el paquete

El script `npm test` de `package.json` ya encadena los tres controles necesarios:

1. `npm run typecheck`: TypeScript estricto con el `tsconfig.json` del paquete.
2. `npm run build`: emisión ESM y declaraciones bajo `dist/`.
3. `node --test tests/*.test.mjs`: todos los archivos de prueba disponibles.

La versión declarada de Node es `>=22.13.0` y TypeScript debe satisfacer `^5.9.3`. Ejecutar solo el TypeScript global de otro entorno no sustituye la instalación de la versión del paquete.

## 2. Ejecución limpia

Desde la raíz del repositorio:

```bash
git checkout main
git pull --ff-only origin main
cd 1
node --version
npm --version
npm install --no-audit --no-fund
npx tsc --version
npm test
```

Condiciones de aceptación:

- Node cumple la versión mínima declarada.
- TypeScript instalado satisface `^5.9.3`.
- `npm run typecheck` termina con código 0.
- `npm run build` termina con código 0.
- Todos los tests terminan con código 0 en el mismo checkout.
- Se conserva el conteo real obtenido por el runner; el conteo documental no se toma como ejecución.
- Se registran commit SHA, versión de Node, versión de TypeScript, salida final y fallos encontrados.

## 3. Inventario estático de pruebas

| Suite | Casos definidos |
|---|---:|
| Segmentación estructural | 19 |
| Auditoría de integridad de extracción | 16 |
| Lector TXT/Markdown | 11 |
| Mapa byte↔UTF-16 | 12 |
| Lector incremental, reanudación y adaptador por rangos (ING-018/019) | 42 |
| Modelo canónico documental | 22 |
| Composición de libro | 20 |
| Perfil de escritura por documento | 25 |
| Perfil de escritura por libro | 27 |
| Perfil PDF por página/referencia espacial | 31 |
| Adaptador EPUB | 26 |
| Adaptador DOCX | 23 |
| Adaptador PDF digital | 26 |
| Evidencia OCR local (contrato) | 36 |
| Auditoría de grafemas Unicode | 11 |
| Normalización Unicode reversible | 16 |
| Perfil Unicode por bloque | 17 |
| Perfil Unicode granular de OCR (bloque/línea/token) | 20 |
| Benchmark streaming (ASCII, UTF-8 mixto, lento, límites) | 5 |
| **Total definido** | **405** |

El total se comprobó contra 19 archivos de prueba. La CI cruzada #46350028099 ejecutó la versión anterior de 391/391 casos. Se agregaron siete pruebas de ING-018; el nuevo total de 398 casos está pendiente de ejecución en CI.

## 4. Brecha detectada en CI

El workflow de producto `.github/workflows/motor-literario-typescript.yml` sigue centrado en `base de datos/Motor-Literario/typescript`. El workflow `.github/workflows/areas-1-2-3-integration.yml` cubre `1/**`, instala dependencias y ejecuta typecheck/build, las tres suites y la integración cruzada.

### Propuesta para el responsable del CI raíz

La configuración central debe incorporar la ruta `1/**` al filtro de `push` y `pull_request`, y añadir un job separado con:

- `working-directory: 1`
- Node 22
- `npm install --no-audit --no-fund`
- `npm test`

No se modifica el workflow raíz desde esta área porque todas las modificaciones de la carpeta 1 están restringidas a `1/`. La brecha quedó cerrada por la CI cruzada; el run 46349541441 certifica el snapshot descrito en la sección 8.

## 5. Historial de intentos

### 2026-11-29

- Snapshot observado: commit `e78971f95baa36e4a836d04a04e4d0bf2847c53f` de `main`.
- Entorno disponible: Node 22.16.0, npm 10.9.2, TypeScript global 5.8.3.
- Intento de clonación: falló con `Could not resolve host: github.com`.
- No fue posible instalar TypeScript `^5.9.3`, ejecutar typecheck, build o pruebas.
- Resultado: validación completa pendiente; no se declara aprobado ningún control del snapshot remoto.

## 6. Siguiente etapa después de aprobar la puerta

La puerta integrada y el benchmark sintético ya se ejecutaron en CI. Próximas etapas:

1. Ampliar los benchmarks con UTF-8 multibyte, escrituras RTL/CJK, variaciones de chunking y fuentes de entrada con I/O real.
2. Medir memoria y latencia en entornos Android/desktop sin convertir una medición CI en garantía de hardware.
3. Probar backpressure/cancelación con iteradores de archivo y productores que cooperan con AbortSignal.
4. Diseñar acceso por rango/capítulo y reanudación ligada a hash de fuente, revisión y límites de punto de código.
5. Mantener OCR y segmentación lingüística como capacidades separadas con corpus y fixtures propios.


## 7. Ejecución CI cruzada aprobada — ING-016

**Fecha:** 2026-11-30  
**Workflow:** Cross-area contract integration  
**Run:** 46348822073  
**Commit probado:** ef69af2b70e641b6b0e5b2e18aef29f664976efe  
**Conclusión:** success

| Puerta | Resultado |
|---|---:|
| Typecheck y build de áreas 1, 2 y 3 | Aprobado |
| Pruebas del área 1 | 386 pass / 0 fail |
| Pruebas del área 2 | 421 pass / 0 fail |
| Pruebas del área 3 | 622 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

ING-016 incluye 20 pruebas dentro de las 386 del área 1. La ejecución detectó dos fallos en los intentos anteriores (fixture que usaba una escritura que ya estaba soportada y congelación recursiva incompleta); ambos se corrigieron antes del run aprobado. La aprobación cubre el perfil, sus límites, la API pública y el paquete en ese snapshot. No demuestra todavía OCR end-to-end: faltan rasterizador/reconocedor local y corpus representativo por escritura/idioma.


## 8. Ejecución CI y benchmark del streaming — 2026-11-30

**Workflow:** Cross-area contract integration  
**Run:** 46349541441  
**Commit:** d9802c82e519d45cc3aff047f33010d89a14e84f  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 390 pass / 0 fail |
| Área 2 | 421 pass / 0 fail |
| Área 3 | 639 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

Resultados del runner reproducible ASCII, entrada/salida 64 KiB:

| Escenario | Tiempo | Throughput | RSS máximo muestreado | Heap máximo muestreado |
|---|---:|---:|---:|---:|
| 16 MiB | 256,254 ms | 62,44 MiB/s | 72.155.136 B | 5.355.096 B |
| 64 MiB | 850,909 ms | 75,21 MiB/s | 97.845.248 B | 6.879.944 B |
| 1 MiB, consumidor lento | 50,133 ms | 19,95 MiB/s | 98.893.824 B | 6.589.208 B |
| 16 MiB, UTF-8 mixto y cortes multibyte | CI pendiente | — | — | — |

En el escenario lento (32 Ki UTF-16 por salida y 1 ms de espera por callback), la latencia media fue 1,067 ms y la máxima 1,511 ms. En todos los escenarios el máximo de fragmentos de entrada pendientes fue 1 y los rangos byte/UTF-16 se mantuvieron contiguos.

**Límite:** RSS/heap son muestras periódicas, no mediciones de pico exhaustivas. Los escenarios ASCII y el consumidor de descarte no representan extracción real. Se añadió un escenario UTF-8 mixto con secuencias cortadas entre chunks; su resultado quedará registrado cuando pase CI. Ninguno de estos casos representa OCR, PDF/EPUB/DOCX ni hardware móvil.


## 9. Validación final con UTF-8 mixto — 2026-11-30

**Workflow:** Cross-area contract integration  
**Run:** 46349942846  
**Commit probado:** 922a553e2877b4567e94067d15154eb0cfdbf2be  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 391 pass / 0 fail |
| Área 2 | 421 pass / 0 fail |
| Área 3 | 650 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

Benchmark observado por el runner CI:

| Escenario | Tiempo | Throughput | RSS muestreado | Heap muestreado |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 517,854 ms | 30,90 MiB/s | 76.128.256 B | 6.529.576 B |
| ASCII 64 MiB | 1.909,666 ms | 33,51 MiB/s | 133.746.688 B | 9.905.488 B |
| UTF-8 mixto 16 MiB | 126,548 ms | 126,43 MiB/s | 134.139.904 B | 8.666.456 B |
| Consumidor lento 1 MiB | 64,503 ms | 15,50 MiB/s | 134.139.904 B | 7.537.568 B |

El patrón mixto conserva 11.534.336 unidades UTF-16 de 16 MiB de entrada y corta secuencias multibyte con fragmentos de 65.535 bytes. En todos los escenarios se observó un máximo de un fragmento de entrada pendiente, cero al terminar y offsets contiguos. Con consumidor lento, latencia media 1,065 ms y máxima 1,264 ms.

**Límite:** RSS/heap son muestras periódicas del proceso, no máximos garantizados ni un profiler de asignaciones. El patrón mixto prueba continuidad del decodificador bajo cortes de entrada, no validación lingüística de CJK/árabe ni extracción real de PDF/EPUB/DOCX.


## 10. Revalidación más reciente — 46350028099

**Workflow:** Cross-area contract integration  
**Commit probado:** 10bacec52ed22527d769f3f687bb73dfa62e3e6e  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 391 pass / 0 fail |
| Área 2 | 421 pass / 0 fail |
| Área 3 | 650 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

Resultados benchmark de esta ejecución (RSS/heap muestreados, no máximos garantizados):

| Escenario | Tiempo | Throughput | RSS | Heap |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 753,229 ms | 21,24 MiB/s | 75.780.096 B | 6.587.664 B |
| ASCII 64 MiB | 2.898,836 ms | 22,08 MiB/s | 133.005.312 B | 9.587.440 B |
| UTF-8 mixto 16 MiB | 199,361 ms | 80,26 MiB/s | 133.398.528 B | 8.460.904 B |
| Consumidor lento 1 MiB | 78,393 ms | 12,76 MiB/s | 133.398.528 B | 7.340.016 B |

El texto mixto conservó 11.534.336 unidades UTF-16 desde 16 MiB de entrada fragmentada a 65.535 bytes. El consumidor lento tuvo callback medio de 1,008 ms y máximo de 1,317 ms. El máximo de fragmentos de entrada pendientes fue uno y se redujo a cero al terminar. La variación entre runs CI impide tomar el throughput o RSS observado como garantía general.


## 11. ING-018 — reanudación de lectura y validación pendiente

Se añadieron siete pruebas al lector streaming para identidad fuente, cursor JSON, reanudación tras cancelación, BOM, offsets absolutos, límites de codificación y rechazo de longitud/hash/revisión distintos. El total del paquete asciende a 398 casos definidos. La CI anterior #46350028099 (391/391) no incluye estos cambios; ejecutar typecheck/build/tests sobre el commit actual antes de certificar ING-018.

El cursor no verifica el contenido del archivo por sí mismo. La fuente debe estar vinculada por la capa de carga a su hash SHA-256 y longitud reales, y el iterador debe iniciarse en el byte absoluto indicado. No reportar reanudación end-to-end hasta probar ese adaptador de almacenamiento.


## 12. ING-019 — adaptador de fuente por rangos

Se añadieron siete pruebas al lector streaming: lectura por rangos parciales, reanudación por cursor absoluto, truncamiento, rango sobredimensionado, error del consumidor y cierre, límites de tamaño y cancelación de lectura pendiente. Total de área 1: 405 casos estáticos en 19 archivos. La última CI aprobada (#46350636968) corresponde a la versión previa de 398/398; ejecutar typecheck/build/tests del nuevo snapshot antes de certificar ING-019.


## 10. ING-019 — endurecimiento de cierre de fuentes por rangos

**Workflow:** Cross-area contract integration  
**Run:** 46351747614  
**Commit:** e88eaaf12807823a9b5a490562f82759c7f7a67e  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 407 pass / 0 fail |
| Área 2 | 444 pass / 0 fail |
| Área 3 | 706 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

El paquete de área 1 incluye nueve casos focalizados para ING-019. Los dos añadidos en este commit verifican que un fallo de `readRange` no impide ejecutar `close`, y que un `close` asíncrono que lanza `undefined` devuelve `range-source-close-failed` en lugar de aparentar éxito. Los offsets de progreso se conservan.

Benchmark ejecutado por el mismo job (mediciones puntuales del runner):

| Escenario | Tiempo | Throughput | RSS muestreado | Heap muestreado |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 1.173,323 ms | 13,64 MiB/s | 76.042.240 B | 6.563.896 B |
| ASCII 64 MiB | 3.880,863 ms | 16,49 MiB/s | 133.296.128 B | 9.633.440 B |
| UTF-8 mixto 16 MiB | 249,041 ms | 64,25 MiB/s | 133.558.272 B | 8.487.888 B |
| Consumidor lento 1 MiB | 97,144 ms | 10,29 MiB/s | 133.558.272 B | 7.358.552 B |

En el patrón UTF-8 mixto se conservaron 11.534.336 unidades UTF-16 desde 16 MiB de entrada. La latencia del callback en el consumidor lento fue 1,141 ms promedio y 1,611 ms máxima. Los cuatro escenarios mantuvieron un máximo de un fragmento de entrada pendiente, cero al terminar y rangos byte/UTF-16 contiguos. RSS/heap son muestras, no máximos teóricos ni garantías para otros equipos.


## 13. ING-020 — fuente nativa Blob/File para lectura local

**Workflow:** Cross-area contract integration  
**Run:** 46352295987  
**Commit:** 5e9bbc1fb208922449e97103f6934440fdabe239  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 410 pass / 0 fail |
| Área 2 | 446 pass / 0 fail |
| Área 3 | 725 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

Los tres escenarios ING-020 aprobaron: lectura de Blob con BOM y UTF-8 mixto por rangos; cancelación y reanudación desde cursor serializado sobre la misma fuente; rechazo de tamaño/identidad y rangos inválidos, incluida señal ya abortada.

Benchmark del mismo job (mediciones del runner, no garantías universales):

| Escenario | Tiempo | Throughput | RSS muestreado | Heap muestreado |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 1.175,854 ms | 13,61 MiB/s | 75.837.440 B | 6.596.616 B |
| ASCII 64 MiB | 3.881,682 ms | 16,49 MiB/s | 133.206.016 B | 9.399.040 B |
| UTF-8 mixto 16 MiB | 251,934 ms | 63,51 MiB/s | 133.468.160 B | 8.493.744 B |
| Consumidor lento 1 MiB | 94,428 ms | 10,59 MiB/s | 133.468.160 B | 7.363.240 B |

El caso UTF-8 mixto conservó 11.534.336 unidades UTF-16. El consumidor lento registró callback medio de 1,044 ms y máximo de 1,732 ms. Los cuatro escenarios mantuvieron un máximo de un fragmento pendiente, cero al terminar y rangos contiguos.

**Límite de aceptación:** el workflow prueba la API con un Blob controlado; no acredita todavía el flujo de selección/ingesta del host ni un FileHandle de Electron/Node. El host debe validar proyecto/documento/revisión, calcular SHA-256 y crear la identidad solo para la fuente que realmente va a leer. RSS/heap son muestras periódicas, no máximos teóricos.


## 14. ING-021 — adaptador FileHandle nativo Node/Electron

**Workflow:** Cross-area contract integration  
**Run:** 46353080692  
**Commit:** 936d405cab207071187f445b6ffe734721eed39f  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 416 pass / 0 fail |
| Área 2 | 446 pass / 0 fail |
| Área 3 | 746 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

Seis pruebas nuevas para FileHandle cubren archivo temporal real, lectura UTF-8/BOM, reanudación tras reabrir, lecturas posicionales parciales, archivo no regular/tamaño incorrecto, cierre por defecto, propiedad del anfitrión y AbortSignal previo a read.

Benchmark del mismo job (mediciones puntuales del runner):

| Escenario | Tiempo | Throughput | RSS muestreado | Heap muestreado |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 1.426,863 ms | 11,21 MiB/s | 76.427.264 B | 6.575.912 B |
| ASCII 64 MiB | 4.896,781 ms | 13,07 MiB/s | 133.951.488 B | 9.600.936 B |
| UTF-8 mixto 16 MiB | 268,019 ms | 59,70 MiB/s | 134.213.632 B | 8.695.584 B |
| Consumidor lento 1 MiB | 113,636 ms | 8,80 MiB/s | 134.213.632 B | 8.512.728 B |

En los cuatro escenarios se mantuvo como máximo un fragmento de entrada pendiente, cero al finalizar y rangos contiguos. Las cifras RSS/heap son muestras, no máximos teóricos ni garantías de otros equipos.

**Límite operativo:** el paquete recibe un FileHandle ya abierto. No abre rutas, no elige archivos ni calcula SHA-256. La aplicación anfitriona debe comprobar permisos/proyecto/revisión/hash y abrir el descriptor. `FileHandle.read` no acepta AbortSignal: una operación nativa ya pendiente no puede interrumpirse desde esta interfaz; la cancelación se aplica antes/después de cada lectura y el cierre puede esperar a que termine.


## 15. ING-022 — verificación SHA-256 del mismo FileHandle

**Estado del snapshot:** implementación añadida; CI pendiente.

- API: Sha256 incremental y createVerifiedNodeFileHandleTextDocumentRangeSource.
- Cálculo: hash completo mediante lectura posicional desde el mismo descriptor, en bloques acotados; no se acumula el archivo entero.
- Comparación: el digest real debe coincidir con identity.sha256 antes de entregar una fuente por rangos.
- Integridad: compara tamaño, dispositivo, inodo, modo y tiempos antes/después de hash y alrededor de los rangos posteriores.
- Casos añadidos: seis pruebas SHA-256 independientes y siete de verificación FileHandle. Inventario estático previsto: 429 pruebas en 20 archivos.
- Límite: el descriptor no queda bloqueado ni convertido en snapshot inmutable; se detectan cambios reflejados en metadatos. El anfitrión debe impedir escritores concurrentes o usar snapshot/copia protegida. AbortSignal no interrumpe una llamada read pendiente.
- Pendiente: ejecutar typecheck, build, suite completa y CI cruzada del commit exacto antes de certificar ING-022.


## 16. ING-022 — verificación SHA-256 incremental de FileHandle

**Workflow:** Cross-area contract integration  
**Run:** 46354259322  
**Commit de correcciones de test:** 7fe01488edf588dfee7b9a21296b059d15ba4775  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 429 pass / 0 fail |
| Área 2 | 446 pass / 0 fail |
| Área 3 | 778 pass / 0 fail |
| Integración cruzada | 14 pass / 0 fail |

Los nuevos casos SHA-256 pasaron: digest vacío y abc, longitudes alrededor de bloque de 64 bytes, fragmentos byte a byte, 5 MiB no alineados, un millón de letras a y copia inmutable del digest. Las pruebas de fábrica verificaron hash correcto/falso, lecturas cortas, EOF prematuro, mutación visible durante y después de verificación y cancelación/propiedad del descriptor.

Benchmarks del mismo workflow (mediciones del runner, no garantías universales):

| Escenario | Tiempo | Throughput | RSS muestreado | Heap muestreado |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 1.061,063 ms | 15,08 MiB/s | 74.166.272 B | 6.620.640 B |
| ASCII 64 MiB | 3.970,780 ms | 16,12 MiB/s | 131.969.024 B | 9.927.488 B |
| UTF-8 mixto 16 MiB | 256,088 ms | 62,48 MiB/s | 132.554.752 B | 8.725.288 B |
| Consumidor lento 1 MiB | 97,529 ms | 10,25 MiB/s | 132.816.896 B | 7.593.632 B |

En los cuatro escenarios el máximo de fragmentos de entrada pendientes fue uno, cero al finalizar y los rangos fueron contiguos. RSS/heap son muestras del runner, no máximos teóricos ni garantías para dispositivos.

**Límite operativo:** SHA-256 se calcula sobre el descriptor abierto y se compara con la identidad declarada. Se revisan metadatos antes/después del hash y alrededor de cada rango, pero FileHandle no es un snapshot inmutable. El host debe bloquear modificaciones concurrentes o entregar una copia protegida. AbortSignal se revisa entre operaciones y no interrumpe una llamada read ya pendiente. La integración con selector/cargador anfitrión sigue pendiente.


## 17. ING-022 — extensión SHA-256 verificada para Blob/File

**Estado:** implementación añadida; cinco pruebas nuevas, CI pendiente.

- API: createVerifiedBlobTextDocumentRangeSource(blob, identity, options), reutiliza Sha256 incremental y retorna TextDocumentStreamRangeSource solo después de verificar digest real.
- Cálculo: Blob.slice(start,end).stream() en porciones predeterminadas de 256 KiB, máximo 1 MiB; no materializa el archivo completo.
- Validaciones: identidad, tamaño exacto, bytes recibidos por porción, EOF completo, digest real y Blob vacío con digest correcto.
- Cancelación: AbortSignal entre porciones y cancelación del reader activo; una lectura pendiente de Blob no se interrumpe instantáneamente.
- Pruebas: hash correcto con BOM/UTF-8, hash incorrecto, Blob vacío, longitud inconsistente y cancelación/límite. Total esperado Área 1: 434/434 pruebas en 20 archivos.
- Dependencia: la variante FileHandle fue aprobada previamente en CI #46354259322; esta ampliación requiere CI nueva sobre el snapshot combinado.


## 18. ING-022 — SHA-256 verificado para Blob/File

**Workflow:** Cross-area contract integration  
**Run:** 46354792749  
**Commit:** 45f9077cdefdd2b356f1c34525f5351fe0865cf0  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 434 pass / 0 fail |
| Área 2 | 447 pass / 0 fail |
| Área 3 | 788 pass / 0 fail |
| Integración cruzada | 15 pass / 0 fail |

La ampliación Blob/File reutiliza Sha256 incremental y calcula el digest real sobre `Blob.slice(...).stream()` en porciones de 256 KiB por defecto, máximo 1 MiB. No materializa el Blob completo. Se verificó BOM/UTF-8, hash incorrecto, Blob vacío, longitud incorrecta y cancelación/límite.

Benchmarks del mismo workflow (mediciones puntuales del runner):

| Escenario | Tiempo | Throughput | RSS muestreado | Heap muestreado |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 836,389 ms | 19,13 MiB/s | 75.911.168 B | 6.496.904 B |
| ASCII 64 MiB | 3.112,908 ms | 20,56 MiB/s | 133.709.824 B | 9.958.944 B |
| UTF-8 mixto 16 MiB | 202,443 ms | 79,03 MiB/s | 134.103.040 B | 8.729.280 B |
| Consumidor lento 1 MiB | 83,827 ms | 11,93 MiB/s | 134.234.112 B | 7.599.256 B |

En los cuatro escenarios el máximo de fragmentos de entrada pendientes fue uno, cero al terminar y rangos contiguos. RSS/heap son muestras del runner, no máximos teóricos ni garantías de dispositivos.

**Límite operativo:** la CI usa Blob controlado; no valida el selector/permiso/cargador de la aplicación anfitriona. El adaptador verifica el contenido del objeto Blob que recibe, pero el host debe asociar ese Blob a la identidad real de proyecto/documento/revisión que abrió. No hay verificación de firma ni snapshot filesystem porque Blob expone contenido inmutable a esta interfaz.


## 19. LNG-001 — catálogo inicial de 30 idiomas/variantes

**Estado:** implementado y validado por CI #46355699177.

- Módulo: `src/language-catalog.ts`, versión 1.0.0, exportado desde `src/index.ts`.
- Entradas: exactamente 30 idiomas base del objetivo; nombres, escrituras ISO 15924 de referencia, dirección predeterminada y variantes regionales/por script curadas.
- Resolver: `resolveLanguageTag` canoniza etiquetas registradas, distingue idioma/variante no soportados y mantiene `und`/`mul`; no aplica fallback silencioso.
- Subconjunto BCP 47: `language[-Script][-REGION]`; extensiones, private-use, extlang y variantes complejas se rechazan explícitamente hasta ampliar catálogo/pruebas.
- Pruebas: 15 casos de catálogo más un recorrido transversal por todas las variantes. Total del área 1: **450/450 pruebas aprobadas en 22 archivos**.
- Límite: catálogo no equivale a detección de idioma ni a soporte de segmentación, OCR, análisis o traducción para los 30 idiomas. La detección seguirá siendo `und` hasta tener evidencia calibrada.


## 20. LNG-001 — catálogo inicial de 30 idiomas y variantes BCP 47

**Workflow:** Cross-area contract integration  
**Run:** 46355699177  
**Commit de corrección de expectativas:** 96ae670e3efebae174948be566f90323714c269a  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 450 pass / 0 fail |
| Área 2 | 447 pass / 0 fail |
| Área 3 | 805 pass / 0 fail |
| Integración cruzada | 15 pass / 0 fail |

Las pruebas validan exactamente 30 entradas base sin duplicados, resolución de todas las etiquetas base, canonicalización de variantes registradas, distinción de chino simplificado/tradicional, escrituras de referencia japonesa/coreana, direcciones predeterminadas RTL/LTR, ausencia de fallback para variantes desconocidas, estados `und`/`mul`, rechazo de etiquetas fuera del subconjunto y datos inmutables. Un recorrido transversal valida además unicidad y destino de cada variante.

**Alcance validado:** catálogo versionado inicial (1.0.0), no registro IANA completo ni detector. El subconjunto acepta `language[-Script][-REGION]`; extensiones/private-use, extlang y formas complejas se rechazan. Ningún idioma adquiere estado de soporte para segmentación, OCR, análisis o traducción por estar catalogado.


## 21. LNG-001 — repetición CI después de corregir expectativa de prueba

**Workflow:** Cross-area contract integration  
**Run:** 46355699177  
**Commit validado:** `96ae670e3efebae174948be566f90323714c269a`  
**Conclusión:** success

| Control | Resultado |
|---|---:|
| Typecheck/build áreas 1, 2 y 3 | Aprobado |
| Área 1 | 450 pass / 0 fail |
| Área 2 | 447 pass / 0 fail |
| Área 3 | 805 pass / 0 fail |
| Integración cruzada | 15 pass / 0 fail |

Benchmarks del mismo job (mediciones puntuales del runner):

| Escenario | Tiempo | Throughput | RSS muestreado | Heap muestreado |
|---|---:|---:|---:|---:|
| ASCII 16 MiB | 833,220 ms | 19,20 MiB/s | 76.017.664 B | 6.599.496 B |
| ASCII 64 MiB | 3.093,081 ms | 20,69 MiB/s | 133.406.720 B | 9.394.552 B |
| UTF-8 mixto 16 MiB | 202,222 ms | 79,12 MiB/s | 133.799.936 B | 8.726.288 B |
| Consumidor lento 1 MiB | 82,749 ms | 12,08 MiB/s | 133.799.936 B | 8.479.448 B |

Los cuatro escenarios mantuvieron un máximo de un fragmento de entrada pendiente, cero al finalizar y rangos contiguos. RSS/heap son muestras del runner y no garantías para dispositivos. La validación prueba el catálogo como registro; la detección de idiomas y la cobertura por operación siguen pendientes.
