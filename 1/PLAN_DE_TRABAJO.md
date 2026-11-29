# Plan de trabajo — Área 1

Objetivo: leer libros con fidelidad, preservar estructura/procedencia/offsets, detectar pérdidas y entregar segmentos fiables. Toda modificación queda dentro de 1/. Los lectores del anfitrión y las otras áreas se consultan en modo lectura.

## Fases

1. [x] Auditar lectores y módulos existentes antes de duplicar.
2. [ ] Definir modelo canónico completo de libro, parte, capítulo, página, bloque, segmento y evidencia bajo contrato 1.0.0.
3. [x] Implementar lector binario inicial TXT/Markdown con BOM, decodificación estricta y límites.
4. [ ] Añadir streaming y mapas byte↔UTF-16 reversibles.
5. [~] Construir segmentación estructural TXT/Markdown con offsets absolutos: implementación y 19 casos añadidos; falta ejecutar la suite del snapshot final integrado.
6. [x] Implementar auditoría de evidencia literal, offsets UTF-16, jerarquía, solapamientos y cobertura.
7. [ ] Crear fixtures de contrato para resultados EPUB/PDF/DOCX de los lectores existentes sin duplicarlos.
8. [ ] Diseñar OCR local para PDF escaneado/imágenes con página, coordenadas, confianza y procedencia.
9. [ ] Construir segmentación lingüística multilingüe para oraciones, diálogo y cláusulas.
10. [ ] Optimizar memoria, procesamiento incremental y cancelación para libros extensos.
11. [ ] Entregar fixtures de contrato y adaptadores para áreas 2 y 3.
12. [ ] Mantener matriz de formatos, idiomas, limitaciones y resultados.

## Prioridad inmediata

1. Ejecutar typecheck, build y las 45 pruebas en un único snapshot del paquete; verificar TypeScript ^5.9.3 y corregir las regresiones encontradas.
2. Completar streaming de archivos y mapa reversible byte↔UTF-16 para UTF-8, UTF-16LE/BE y Windows-1252 explícito.
3. Ampliar el modelo canónico y fixtures de contrato para EPUB/PDF/DOCX sin duplicar los lectores del anfitrión.
4. Diseñar OCR local aislado para documentos escaneados, con página/coordenadas/confianza/procedencia.

## Criterios de finalización

Código y API dentro de 1/, pruebas positivas/negativas/de límites, typecheck/build/tests ejecutados sobre el mismo snapshot, offsets y procedencia comprobados, límites claros, documentación actualizada y ninguna dependencia privada de otras carpetas.
