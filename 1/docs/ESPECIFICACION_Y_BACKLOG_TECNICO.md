# ESPECIFICACIÓN Y LISTA DE TRABAJO — ÁREA 1: ADQUISICIÓN
**Propietaria:** lectura de libros, extracción, OCR, estructura, segmentación primaria, idiomas/scripts y evidencia de origen.  
**Estado:** backlog técnico; tareas aún no validadas salvo que se indique mediante evidencia posterior.

## 1. Auditoría antes de programar
- [ ] Leer todos los módulos anfitriones relacionados con lectores, PDF/EPUB/DOCX, OCR, parsing, segmentación y extracción; no limitarse a nombres.
- [ ] Para cada módulo registrar ruta, exports, llamadas, dependencias, formatos/versiones, estrategia, límites, errores, pruebas, consumidores, estado de mantenimiento y posibilidad de adaptador.
- [ ] Crear tabla reutilizar/adaptar/reemplazar/no usar con justificación y fixture de comportamiento.
- [ ] Identificar funciones duplicadas, brechas reales y dependencias/licencias.

## 2. Formatos y adquisición
- [ ] Definir matriz por formato: firma/MIME, codificación, estructura, extracción, metadatos, elementos preservados, errores y criterios de fidelidad.
- [ ] TXT: codificaciones, BOM, saltos de línea, caracteres inválidos, texto vacío/extenso y streaming.
- [ ] Markdown: front matter, encabezados, listas, tablas, citas, bloques, enlaces, notas, HTML embebido y fences.
- [ ] EPUB: contenedor, OPF, spine, navegación, XHTML, CSS, imágenes, notas, fuentes y orden.
- [ ] PDF digital: texto por bloque, coordenadas, columnas, encabezados/pies, orden de lectura, ligaduras, tablas, notas y páginas.
- [ ] PDF escaneado/imágenes: OCR, orientación, deskew, segmentación de página, columnas, zonas, idioma/script, confianza y revisión.
- [ ] DOCX: OOXML, párrafos, runs, estilos, tablas, notas, comentarios, encabezados/pies, secciones, imágenes, hipervínculos y campos.
- [ ] Formatos adicionales: evaluar HTML/RTF/ODT y otros por demanda; registrar decisión y coste antes de incorporarlos.
- [ ] Archivos corruptos, cifrados, protegidos, truncados, MIME falso, ZIP bomb y límites de tamaño/profundidad.

## 3. Libro canónico y fidelidad
- [ ] Especificar modelo versionado libro/volumen/parte/capítulo/escena/página/bloque/párrafo/línea/nota/tabla/figura/imagen/segmento.
- [ ] Definir IDs estables, orden editorial y orden de lectura; conservar fuente original y transformaciones.
- [ ] Conservar estilos/semántica/atributos relevantes y elementos no textuales.
- [ ] Mapear cada bloque a origen: archivo, página, coordenadas, ruta DOM/XML, bloque, bytes y offsets.
- [ ] Definir reconstrucción/exportación sin prometer fidelidad no probada.
- [ ] Implementar detección de omisiones, duplicaciones, solapamientos, bloques huérfanos y pérdida de orden.

## 4. Texto, offsets y streaming
- [ ] Definir offsets UTF-16 inclusivo/exclusivo, conversión byte↔UTF-16, CRLF/LF, BOM, normalización y grafemas.
- [ ] Implementar mapas reversibles o declarar explícitamente los casos no reversibles.
- [~] **ING-014:** auditar límites de grafemas Unicode y validar rangos UTF-16 sin cortar secuencias combinantes, emoji ZWJ, banderas o CRLF. El primer módulo usa `Intl.Segmenter`; falta corpus por escritura y fijar/reproducir versión de datos Unicode.
- [ ] Procesamiento incremental, backpressure, límites, cancelación y recuperación.
- [ ] Evitar cargar libros completos innecesariamente; soportar acceso por capítulo/rango.
- [ ] Probar astrales, combinantes, emoji, ligaduras, RTL, bidi y texto mixto.

## 5. Idiomas y segmentación primaria
- [ ] Crear perfiles de los 30 idiomas/variantes BCP 47; no aceptar códigos sin recursos.
- [ ] Detectar idioma por bloque/segmento, mezcla, citas, nombres y desconocido con confianza calibrada.
- [ ] Segmentación por idioma/script: CJK, tailandés, RTL y alfabetos con puntuación/diacríticos.
- [ ] Conservar originales exactos; normalización temporal con mapa reversible.
- [ ] Definir pruebas de segmentación y OCR por idioma/script, con cobertura y limitaciones.

## 6. OCR y recursos
- [ ] Comparar motores OCR compatibles con ejecución local/instalable, hardware, idiomas, precisión, velocidad, memoria y licencia.
- [ ] Definir recursos de modelos y paquetes por idioma, instalación, actualización, checksum y procedencia.
- [ ] Registrar confianza por palabra/línea/bloque y coordenadas fuente.
- [ ] Política para texto dudoso: conservar candidatos y solicitar revisión, no inventar.
- [ ] Probar escaneos degradados, inclinación, columnas, tipografías, tablas y páginas mixtas.

## 7. Adaptador, errores e informe
- [ ] Contrato de entrada/salida y errores tipados por formato.
- [ ] Estados completed/partial/skipped/failed/cancelled con razón y cobertura.
- [ ] Reporte de páginas/bytes/bloques procesados, omitidos, ilegibles, dudosos, duplicados y truncamientos.
- [ ] Fixtures versionados para áreas 2 y 3.
- [ ] Pruebas de aislamiento de proyectos y límites de recursos.

## 8. Criterios de aceptación de área
- [ ] Ningún bloque de fuente desaparece silenciosamente: todo está extraído, preservado, marcado no traducible o reportado omitido con razón.
- [ ] Todo texto extraído tiene procedencia y offsets válidos o limitación explícita.
- [ ] Orden/estructura comparados con la fuente mediante fixtures de cada formato.
- [ ] Lectura cancelable, incremental y con límites demostrados.
- [ ] Cada idioma/script soportado tiene fixtures propios.
- [ ] Adaptador integrado y validado con 2 y 3.
- [ ] Actualizar estado, bitácora, pruebas y commit con resultados reales.
