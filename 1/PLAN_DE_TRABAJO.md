# Plan de trabajo — Área 1

Objetivo: leer libros con fidelidad, preservar estructura/procedencia/offsets, detectar pérdidas y entregar segmentos fiables. Toda modificación queda dentro de 1/. Los lectores del anfitrión y las otras áreas se consultan en modo lectura.

## Fases

1. [x] Auditar lectores y módulos existentes antes de duplicar.
2. [~] Modelos canónicos v1 implementados: documento TXT/Markdown y composición de libro multi-documento con contenedores volumen/parte/capítulo explícitos. Faltan metadatos verificados de extractores de formato, páginas/coordenadas y esquemas de escenas/secciones.
3. [x] Implementar lector binario inicial TXT/Markdown con BOM, decodificación estricta y límites.
4. [~] Mapa byte↔UTF-16 reversible implementado para la lectura completa; API de streaming implementada con rangos por fragmento, backpressure, límites y cancelación. Falta ejecutar la suite integrada.
5. [~] Construir segmentación estructural TXT/Markdown con offsets absolutos: implementación y 19 casos añadidos; falta ejecutar la suite del snapshot final integrado.
6. [x] Implementar auditoría de evidencia literal, offsets UTF-16, jerarquía, solapamientos y cobertura.
7. [~] Adaptadores EPUB (26), DOCX (23) y PDF digital (26) implementados sobre las salidas de lectores existentes; faltan validación integrada, TOC/nav EPUB y OCR local para PDF escaneado.
8. [~] Contrato/validador de evidencia OCR local implementado (36 pruebas); falta rasterizador, backend real de reconocimiento, modelos por escritura y calibración.
9. [ ] Construir segmentación lingüística multilingüe para oraciones, diálogo y cláusulas.
10. [~] Primera lectura streaming implementada; falta validar en entorno real, medir memoria y ampliar acceso por rango/reanudación segura.
11. [ ] Entregar fixtures de contrato y adaptadores para áreas 2 y 3.
12. [ ] Mantener matriz de formatos, idiomas, limitaciones y resultados.

## Prioridad inmediata

1. Ejecutar typecheck, build y las 283 pruebas definidas en un único snapshot; verificar TypeScript ^5.9.3 y corregir regresiones. La validación local focalizada de 17/17 para LNG-007, junto a los harnesses anteriores, no sustituye esta puerta.
2. Tras la suite completa, ampliar mediciones de memoria/latencia y probar backpressure/cancelación con flujos extensos (primer benchmark local de 16/64 MiB ya registrado, aún no representativo de todos los orígenes); diseñar luego acceso por capítulo/rango y reanudación verificable.
3. Comparar opciones de backend OCR local y rasterizadores (licencia, idiomas/escrituras, precisión medida, rendimiento, memoria y compatibilidad Android/desktop) antes de elegir dependencia. Implementar backend solo tras revisar restricciones de privacidad y propiedad del proyecto.

## Criterios de finalización

Código y API dentro de 1/, pruebas positivas/negativas/de límites, typecheck/build/tests ejecutados sobre el mismo snapshot, offsets y procedencia comprobados, límites claros, documentación actualizada y ninguna dependencia privada de otras carpetas.


## Programa multilingüe obligatorio — 30 idiomas

Consultar docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md; esta meta es prioritaria y transversal, sin sustituir la estabilización del lector actual.
1. [~] Base de perfil de escritura y dirección por bloque (LNG-007) implementada para 13 scripts; el idioma permanece `und`. Falta catálogo BCP 47 versionado, variantes y detector de idioma/mezcla con evidencia y calibración.
2. [ ] Crear matriz de formatos × 30 idiomas × escrituras y corpus de fixtures legales.
3. [ ] Implementar segmentación lingüística por escritura/idioma, incluidos CJK y tailandés, además de RTL y texto mixto.
4. [~] Asegurar Unicode grapheme clusters, NFC/NFD reversible, offsets UTF-16 y mapas byte↔UTF-16. ING-014 implementa límites de grafema; ING-015 añade proyección NFC/NFD con offsets emparejados y restauración JSON. Faltan corpus por escritura, política de runtime e integración con el anfitrión.
5. [ ] Extender OCR y reconstrucción espacial para las escrituras objetivo, con confianza y coordenadas verificables.
6. [ ] Preservar todos los elementos editoriales para exportación de libros traducidos.
7. [ ] Publicar matriz de cobertura real y pruebas por idioma; no marcar idiomas por mera detección.
8. [ ] Entregar a 2 y 3 estructura, idioma/variante, procedencia y segmentos alineables.

Prioridad de ejecución: primero consolidar fidelidad de extracción/offsets y validación; luego ampliar perfiles por familias de escritura sin asumir que compartir alfabeto equivale a compartir gramática. La ingesta no realiza traducción.


## Reorganización integral obligatoria
La arquitectura, reparto, secuencia, orquestación, 30 idiomas/870 pares y puertas de calidad están definidos en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`. Prioriza las tareas del área y coordina adaptadores/fixtures sin imports cruzados. No desarrolles un extractor sin consumidor, evidencia, estado, presupuesto y pruebas de integración. Las tareas pendientes no pasan a completadas por esta reorganización documental.


## Inventario maestro y siguiente tarea
El alcance completo compartido y los IDs de capacidades están en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. El desglose técnico de esta área está en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`; la cobertura multilingüe está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. Estos documentos prevalecen como backlog detallado; este plan conserva prioridades operativas. En cada sesión actualizar estado/bitácora y seleccionar el pendiente de mayor prioridad con dependencias satisfechas.


## Avance ING-014 — 2026-11-29

Se añadió `src/unicode-grapheme-audit.ts`, exportado desde `src/index.ts`, con 11 pruebas focalizadas. Permite auditar límites de grafemas y rechazar rangos que parten marcas combinantes, secuencias emoji, banderas o CRLF. Conserva offsets UTF-16 e identidad de proyecto/documento/revisión. Estado: **primera versión parcial** por dependencia de datos Unicode del runtime y falta de corpus por escritura. La prueba focalizada pasó 11/11 en Node 22.16.0 / TypeScript 5.8.3; la suite unificada de 250 pruebas permanece pendiente y la versión TypeScript declarada ^5.9.3 no está verificada.


## Avance ING-015 — normalización Unicode reversible

Se añadió `src/reversible-unicode-normalization.ts`, exportado desde `src/index.ts`, con pruebas dedicadas para NFC/NFD, mapa de offsets bidireccional y restauración segura de proyecciones serializadas. El original permanece intacto; los offsets que caen dentro de grafemas se rechazan. Estado parcial: falta corpus por escritura, fingerprint Unicode/ICU, validación completa del paquete y conexión con las demás etapas de ingesta.


## Avance LNG-007 — perfil Unicode por bloque

Se añadió `src/unicode-script-profile.ts` y su API pública en `src/index.ts`. Reconoce 13 scripts del catálogo de 30 idiomas y entrega conteos, mezcla/no clasificada, dirección fuerte, incertidumbre direccional explícita, controles bidi y procedencia UTF-16 por bloque. No infiere idioma; LANG-02 sigue pendiente. Resultado focalizado: typecheck/build y 17/17 tests en Node 22.16.0 / ICU 77.1 / TS global 5.8.3, en harness aislado. La suite integrada de 283 pruebas y TypeScript ^5.9.3 siguen sin validar.
