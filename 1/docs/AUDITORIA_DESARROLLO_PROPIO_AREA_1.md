# Auditoría de desarrollo propio — Área 1

**Fecha:** 2026-11-30.  
**Política rectora:** PROPIO-01, `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`.  
**Alcance:** revisión inicial de manifiesto, scripts y clasificación de recursos de Área 1. No es una auditoría de seguridad exhaustiva.

## Regla obligatoria

El Motor Literario es desarrollo propio. El código funcional, algoritmos, parsers, validadores, normalizadores, segmentadores, lectores, adaptadores, OCR, modelos y pruebas se diseñan e implementan dentro del proyecto. No se resuelve una capacidad instalando o llamando a software, bibliotecas, frameworks, SDK, motores, modelos preentrenados, APIs o servicios de terceros.

Node.js, TypeScript, Git y CI son herramientas de infraestructura de desarrollo que la política transversal identifica como excepciones de toolchain, no como capacidades del producto. No se permite añadir dependencias funcionales ni binarios externos. Si el propietario extiende la prohibición también al toolchain, será necesario un proyecto separado para sustituirlo; no se debe afirmar que esa infraestructura ya es propia.

## Resultado del chequeo del paquete Área 1

- `1/package.json`: cero dependencias de runtime.
- Dependencia de desarrollo declarada: TypeScript `^5.9.3`, usada para typecheck/build.
- Node.js mínimo declarado: `>=22.13.0`.
- Scripts existentes: typecheck, build, tests, benchmark y auditoría IANA.
- El nuevo adquisidor CLDR está escrito por el proyecto y utiliza únicamente módulos incorporados de Node.js (`node:crypto`, `node:fs/promises`, `node:path`, `node:url`) y `fetch` del runtime; no instala ni ejecuta programas externos.
- Los archivos CLDR guardados en `data/reference/` son datos externos, no código. Se mantienen aislados como referencia/evaluación, con licencia y checksums; el runtime del producto no debe importarlos ni cargarlos.
- No se modifica el código de las otras áreas ni el contrato compartido.

## Límites de esta auditoría

No se certifica aún el árbol transitivo del entorno local, el inventario completo de imports de todos los ficheros, las acciones de CI ni la ausencia de toda dependencia fuera del manifiesto. La revisión completa de imports/procesos/workflows queda como tarea OWN-01-01. Mientras tanto, no añadir paquetes ni ejecutar binarios descargados.

## Estado

**Regla adoptada; auditoría técnica parcial.** El paquete no declara dependencias funcionales en runtime; esto no equivale a haber certificado todo el repositorio.
