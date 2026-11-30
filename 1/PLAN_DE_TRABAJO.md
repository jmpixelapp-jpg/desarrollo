# Plan de trabajo — Área 1

Objetivo: leer libros con fidelidad, preservar estructura/procedencia/offsets, detectar pérdidas y entregar segmentos fiables. Toda modificación queda dentro de 1/. Los lectores del anfitrión y las otras áreas se consultan en modo lectura.

## Fases

1. [x] Auditar lectores y módulos existentes antes de duplicar.
2. [~] Modelos canónicos v1 implementados: documento TXT/Markdown y composición de libro multi-documento con contenedores volumen/parte/capítulo explícitos. Faltan metadatos verificados de extractores de formato, páginas/coordenadas y esquemas de escenas/secciones.
3. [x] Implementar lector binario inicial TXT/Markdown con BOM, decodificación estricta y límites.
4. [~] Mapa byte↔UTF-16 reversible implementado para la lectura completa; API de streaming implementada con rangos por fragmento, backpressure, límites y cancelación; auditoría focalizada de límites de grafemas Unicode añadida (ING-014). Falta ejecutar la suite integrada y fijar estrategia de versión Unicode/runtime.
5. [~] Construir segmentación estructural TXT/Markdown con offsets absolutos: implementación y 19 casos añadidos; falta ejecutar la suite del snapshot final integrado.
6. [x] Implementar auditoría de evidencia literal, offsets UTF-16, jerarquía, solapamientos y cobertura.
7. [~] Adaptadores EPUB (26), DOCX (23) y PDF digital (26) implementados sobre las salidas de lectores existentes; faltan validación integrada, TOC/nav EPUB y OCR local para PDF escaneado.
8. [ ] Diseñar OCR local para PDF escaneado/imágenes con página, coordenadas, confianza y procedencia.
9. [ ] Construir segmentación lingüística multilingüe para oraciones, diálogo y cláusulas.
10. [~] Primera lectura streaming implementada; falta validar en entorno real, medir memoria y ampliar acceso por rango/reanudación segura.
11. [ ] Entregar fixtures de contrato y adaptadores para áreas 2 y 3.
12. [ ] Mantener matriz de formatos, idiomas, limitaciones y resultados.

## Prioridad inmediata

1. Ejecutar typecheck, build y las 214 pruebas definidas en un único snapshot; verificar TypeScript ^5.9.3 y corregir regresiones. La validación local de 139/139 pertenece a un harness parcial, no sustituye esta puerta. La suite focalizada de ING-014 (11/11) tampoco reemplaza esta validación.
2. Tras la suite completa, ampliar mediciones de memoria/latencia y probar backpressure/cancelación con flujos extensos (primer benchmark local de 16/64 MiB ya registrado, aún no representativo de todos los orígenes); diseñar luego acceso por capítulo/rango y reanudación verificable.
3. Diseñar OCR local para PDF escaneado con página, zona, coordenadas, idioma/script, confianza y procedencia, sin mezclarlo con la extracción de texto digital. Preparar fixtures adversos de PDF multipágina y maquetación.
4. Diseñar OCR local aislado para documentos escaneados, con página/coordenadas/confianza/procedencia.

## Criterios de finalización

Código y API dentro de 1/, pruebas positivas/negativas/de límites, typecheck/build/tests ejecutados sobre el mismo snapshot, offsets y procedencia comprobados, límites claros, documentación actualizada y ninguna dependencia privada de otras carpetas.


## Programa multilingüe obligatorio — 30 idiomas

Consultar docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md; esta meta es prioritaria y transversal, sin sustituir la estabilización del lector actual.
1. [ ] Definir perfiles BCP 47, variantes, scripts, dirección y detección por bloque/documento, con salida mixta/indeterminada.
2. [ ] Crear matriz de formatos × 30 idiomas × escrituras y corpus de fixtures legales.
3. [ ] Implementar segmentación lingüística por escritura/idioma, incluidos CJK y tailandés, además de RTL y texto mixto.
4. [~] Asegurar Unicode grapheme clusters, NFC reversible, offsets UTF-16 y mapas byte↔UTF-16. ING-014 aporta límites de grafema con Intl.Segmenter y validación de rangos; faltan corpus por escritura, normalización reversible y política de runtime.
5. [ ] Extender OCR y reconstrucción espacial para las escrituras objetivo, con confianza y coordenadas verificables.
6. [ ] Preservar todos los elementos editoriales para exportación de libros traducidos.
7. [ ] Publicar matriz de cobertura real y pruebas por idioma; no marcar idiomas por mera detección.
8. [ ] Entregar a 2 y 3 estructura, idioma/variante, procedencia y segmentos alineables.

Prioridad de ejecución: primero consolidar fidelidad de extracción/offsets y validación; luego ampliar perfiles por familias de escritura sin asumir que compartir alfabeto equivale a compartir gramática. La ingesta no realiza traducción.


## Reorganización integral obligatoria
La arquitectura, reparto, secuencia, orquestación, 30 idiomas/870 pares y puertas de calidad están definidos en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`. Prioriza las tareas del área y coordina adaptadores/fixtures sin imports cruzados. No desarrolles un extractor sin consumidor, evidencia, estado, presupuesto y pruebas de integración. Las tareas pendientes no pasan a completadas por esta reorganización documental.


## Inventario maestro y siguiente tarea
El alcance completo compartido y los IDs de capacidades están en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. El desglose técnico de esta área está en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`; la cobertura multilingüe está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. Estos documentos prevalecen como backlog detallado; este plan conserva prioridades operativas. En cada sesión actualizar estado/bitácora y seleccionar el pendiente de mayor prioridad con dependencias satisfechas.


## Avance de ING-014 — 2026-11-29

Se añadió `src/unicode-grapheme-audit.ts`, exportado desde `src/index.ts`, con 11 pruebas focalizadas. Permite auditar límites de grafemas y rechazar rangos que parten marcas combinantes, secuencias emoji o CRLF. La tabla usa offsets UTF-16 y la identidad del proyecto/documento/revisión. Estado: **primera versión parcial**. La prueba focalizada se ejecutó en harness aislado (Node 22.16.0 / TypeScript 5.8.3); la suite unificada de 214 pruebas permanece sin ejecutar y la versión TypeScript declarada ^5.9.3 no está verificada. Siguiente paso: puerta completa de compilación/pruebas, después cobertura de grafemas por idioma/escritura.
