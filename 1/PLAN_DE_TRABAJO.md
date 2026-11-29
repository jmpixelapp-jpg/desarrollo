# Plan de trabajo — CARPETA 1 — INGESTA, LECTURA Y COMPRENSIÓN ESTRUCTURAL

Este plan es vivo. Marcar una tarea como terminada exige implementación comprobada, pruebas y documentación.

## Objetivo y límites
## Misión exclusiva
Construir la capa más fiable posible para **obtener información del libro**. Esta es la base de las otras dos áreas: si el texto se lee mal, se pierde el orden o las referencias, el resto del motor analizará información defectuosa.

### Incluye
- Lectura segura de archivos TXT, Markdown, EPUB, PDF digital, PDF escaneado/imágenes y DOCX.
- Detección de formato, codificación, BOM, errores de decodificación, límites de tamaño y archivos malformados.
- Extracción de texto y estructura: libro, partes, capítulos, secciones, páginas, columnas, bloques, párrafos, listas, notas, tablas, encabezados, pies y saltos.
- OCR como adaptador local opcional, cuando sea viable sin servicios remotos; separar texto reconocido de texto digital y conservar página/coordenadas/confianza del OCR.
- Reconstrucción del orden de lectura, continuidad entre páginas, encabezados repetidos, notas al pie y bloques de maquetación.
- Segmentación robusta en capítulos, párrafos, oraciones, cláusulas, diálogo, citas y unidades lingüísticas.
- Tokenización, normalización reversible, detección de idioma y análisis morfológico/sintáctico de apoyo, siempre con límites y evidencia.
- Mapas de offsets UTF-16 desde cualquier texto normalizado o reconstruido hacia la fuente canónica.
- Detección de texto ausente, duplicado, corrupto, truncado, fuera de orden o de extracción dudosa.
- Fixtures de libros reales de prueba y documentos sintéticos adversos, respetando derechos de autor y sin incluir obras completas protegidas en el repositorio.

### No incluye
- Resolver definitivamente quién es un personaje o qué significa una acción.
- Crear el canon narrativo, relaciones, cronologías interpretadas o arcos de personajes.
- Evaluar estilo, calidad, contradicciones narrativas o cabos sueltos.
- Crear interfaz gráfica, botones o flujos del programa anfitrión.


## Fases
1. [ ] Auditar los formatos y módulos existentes del Motor Literario antes de duplicar cualquier función.
2. [ ] Definir un modelo canónico de documento, página, bloque, segmento y evidencia.
3. [ ] Consolidar decodificación, límites y validación de archivos.
4. [ ] Fortalecer extracción de EPUB, PDF y DOCX con fixtures de regresión.
5. [ ] Mejorar reconstrucción espacial y OCR mediante adaptadores aislados y evidencia de origen.
6. [ ] Construir segmentación jerárquica y lingüística multilingüe con offsets reversibles.
7. [ ] Añadir auditorías de cobertura: comparar fuente, texto extraído, páginas/bloques y segmentos; informar huecos y duplicaciones.
8. [ ] Optimizar memoria y procesamiento incremental para libros extensos.
9. [ ] Entregar adaptador público y fixtures de contrato para las carpetas 2 y 3.
10. [ ] Mantener matriz de formatos, idiomas, limitaciones y resultados de pruebas.

## Criterio para dar una fase por terminada
- Código funcional dentro de esta carpeta.
- Tipos y API pública documentados.
- Pruebas automatizadas positivas, negativas y de límites.
- Typecheck/build/tests ejecutados y resultado registrado.
- Evidencia, offsets, procedencia y límites verificados.
- Estado y bitácora actualizados.
- Sin dependencias privadas de las otras carpetas.

## Próxima tarea
La IA debe determinarla al iniciar, contrastando las fases anteriores con el estado real del código. Debe elegir la primera tarea prioritaria incompleta y no limitarse a repetir el plan.
