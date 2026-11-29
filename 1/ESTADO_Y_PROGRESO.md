# Estado y progreso — CARPETA 1 — INGESTA, LECTURA Y COMPRENSIÓN ESTRUCTURAL

**Estado inicial:** área preparada para desarrollo independiente.  
**Identificador:** `ingestion`  
**Versión del contrato de integración:** `1.0.0`

## Alcance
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


## Estado de capacidades
| Capacidad | Estado | Evidencia / ubicación | Pendiente |
|---|---|---|---|
| Instrucciones y límites de trabajo | Implementado | `INSTRUCCIONES_IA.md` | Revisar en cada sesión |
| Contrato común | Definido | `CONTRATO_INTEGRACION.md` | Mantener compatibilidad |
| Arquitectura interna del paquete | Pendiente de auditoría | — | Inspeccionar antes de duplicar |
| Implementación funcional | Pendiente de auditoría | — | Inventariar código existente |
| Pruebas automatizadas propias | Pendiente de auditoría | — | Crear/ejecutar |
| Adaptador público integrable | Pendiente | `src/index.ts` por crear | Implementar y probar |
| Documentación técnica de algoritmos | Pendiente | `docs/` | Documentar cada capacidad |

**Importante:** «Pendiente de auditoría» no significa que no exista trabajo previo en el repositorio principal. Significa que esta carpeta todavía no ha demostrado que lo contenga o lo integre.

## Límites y riesgos conocidos
- La lectura inicial del libro es la única operación de preparación que puede ocurrir como consecuencia de cargar el libro. No ejecutar análisis narrativos o editoriales automáticamente.
- No perder la paginación, el orden ni los offsets al limpiar o segmentar texto.
- No asumir que todo PDF contiene texto seleccionable: distinguir PDF digital y escaneado.
- No declarar OCR implementado si solo existe una interfaz sin motor local funcional.
- No declarar compatibilidad de formato por aceptar texto ya extraído por el anfitrión.
- Cada extractor debe reportar cobertura, omisiones, errores y límites.

## Última validación
- Typecheck: no ejecutado.
- Build: no ejecutado.
- Tests: no ejecutados.
- Integración cruzada: no ejecutada.

## Próxima acción
Auditar el dominio correspondiente en el motor existente, registrar inventario con rutas y estado real, y comenzar la primera implementación autónoma dentro de esta carpeta.
