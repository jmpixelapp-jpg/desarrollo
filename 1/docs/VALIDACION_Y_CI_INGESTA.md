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
| **Total definido** | **386** |

Este total es un inventario estático de los archivos de prueba; no acredita que las 386 pruebas se hayan ejecutado ni aprobado en un mismo checkout.

## 4. Brecha detectada en CI

El workflow raíz `.github/workflows/motor-literario-typescript.yml` se activa con cambios de `base de datos/Motor-Literario/**` y ejecuta en `base de datos/Motor-Literario/typescript`. No incluye `1/**`, no instala las dependencias del paquete de ingesta y no ejecuta sus suites.

### Propuesta para el responsable del CI raíz

La configuración central debe incorporar la ruta `1/**` al filtro de `push` y `pull_request`, y añadir un job separado con:

- `working-directory: 1`
- Node 22
- `npm install --no-audit --no-fund`
- `npm test`

No se modifica el workflow raíz desde esta área porque todas las modificaciones de la carpeta 1 están restringidas a `1/`. Esta propuesta no está aplicada ni validada.

## 5. Historial de intentos

### 2026-11-29

- Snapshot observado: commit `e78971f95baa36e4a836d04a04e4d0bf2847c53f` de `main`.
- Entorno disponible: Node 22.16.0, npm 10.9.2, TypeScript global 5.8.3.
- Intento de clonación: falló con `Could not resolve host: github.com`.
- No fue posible instalar TypeScript `^5.9.3`, ejecutar typecheck, build o pruebas.
- Resultado: validación completa pendiente; no se declara aprobado ningún control del snapshot remoto.

## 6. Siguiente etapa después de aprobar la puerta

Una vez que el mismo snapshot supere typecheck, build y todas las pruebas:

1. Ejecutar benchmarks repetibles para flujos de 16 MiB, 64 MiB y un corpus de tamaños/fragmentaciones variadas.
2. Medir heap y RSS del proceso, throughput, latencia por fragmento y comportamiento con consumidor lento.
3. Verificar backpressure, cancelación, cierre del origen y progreso con fuentes síncronas y asíncronas.
4. Diseñar acceso por rango/capítulo y reanudación con identidad de fuente, revisión y límites de punto de código; no reanudar desde offsets arbitrarios sin validar la procedencia.
5. Mantener OCR y segmentación lingüística como capacidades independientes con sus propios fixtures, recursos y criterios de validación.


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
