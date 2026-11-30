# Validación reproducible y CI — Área 1

**Paquete:** `@motor-literario/ingestion`  
**Ruta de ejecución:** `1/`  
**Rama de trabajo:** `main`  
**Estado:** guía preparada; ejecución integrada del snapshot remoto pendiente.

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
| Lector incremental | 28 |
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
| **Total definido** | **391** |

El total se comprobó contra 19 archivos de prueba en el paquete. El run 46349541441 ejecutó la versión previa de 390/390; el caso UTF-8 mixto posterior añade una prueba, pendiente de CI.

## 4. Brecha detectada en CI

El workflow raíz `.github/workflows/motor-literario-typescript.yml` se activa con cambios de `base de datos/Motor-Literario/**` y ejecuta en `base de datos/Motor-Literario/typescript`. No incluye `1/**`, no instala las dependencias del paquete de ingesta y no ejecuta sus suites.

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
