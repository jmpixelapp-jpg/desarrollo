# Plan de trabajo — Área 1

Objetivo: leer libros con fidelidad, preservar estructura/procedencia/offsets, detectar pérdidas y entregar segmentos fiables. Toda modificación queda dentro de 1/. Los lectores del anfitrión y las otras áreas se consultan en modo lectura.

## Fases

1. [x] Auditar lectores y módulos existentes antes de duplicar.
2. [ ] Definir modelo canónico de libro, parte, capítulo, página, bloque, segmento y evidencia bajo contrato 1.0.0.
3. [x] Implementar primer lector binario TXT/Markdown con BOM, decodificación estricta y límites.
4. [ ] Añadir streaming y mapas byte↔UTF-16.
5. [ ] Construir segmentación estructural TXT/Markdown con offsets absolutos y reversibles.
6. [x] Implementar auditoría de evidencia literal, offsets UTF-16, jerarquía, solapamientos y cobertura.
7. [ ] Crear fixtures para adaptar resultados de EPUB, PDF digital y DOCX de los lectores existentes, sin duplicarlos.
8. [ ] Diseñar OCR local para PDF escaneado/imágenes con página, coordenadas, confianza y procedencia.
9. [ ] Construir segmentación lingüística multilingüe para oraciones, diálogo y cláusulas.
10. [ ] Optimizar memoria, procesamiento incremental y cancelación para libros extensos.
11. [ ] Entregar fixtures de contrato y adaptadores para áreas 2 y 3.
12. [ ] Mantener matriz de formatos, idiomas, limitaciones y resultados.

## Próxima tarea prioritaria

Implementar segmentación estructural TXT/Markdown que reciba la instantánea de readTextDocument, conserve exactamente el texto y produzca bloques con offsets UTF-16 absolutos. Reconocer LF/CRLF, líneas vacías, encabezados, listas, citas y código. Mantener explícitas las ambigüedades y nunca corregir el manuscrito.

## Criterios de finalización

Código y API dentro de 1/, pruebas positivas/negativas/de límites, typecheck/build/tests ejecutados, offsets y procedencia comprobados, límites claros, documentación actualizada y ninguna dependencia privada de otras carpetas.
