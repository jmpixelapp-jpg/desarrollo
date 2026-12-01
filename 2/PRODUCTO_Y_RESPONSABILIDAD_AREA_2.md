# Área 2 — Construcción del mundo e inteligencia narrativa

**Entrega objetivo global:** 3 de diciembre de 2026.  
**Propiedad:** `2/` · Modelo del mundo, extracción narrativa y grafo.

## Misión

Transformar los documentos, idiomas y datos del proyecto en un modelo conectado de universo y narrativa. Esta área es propietaria de entidades, relaciones, eventos, estados, ubicaciones, conocimiento, cronologías, causalidad y grafo. También debe proveer los modelos y operaciones de cartografía y los vínculos con activos visuales.

## Capacidades que debe contener

### A. Constructor de universo
- Crear universos, mundos, dimensiones, planos y reglas.
- Definir física, magia, biología, geografía, clima, ecología, tecnología, historia, culturas, política, economía, religiones y sociedades.
- Definir eras, calendarios, fechas, sistemas de medida y unidades ficticias.
- Definir especies, pueblos, idiomas, organizaciones, lugares y recursos.
- Herencia, excepciones, alcance y cambios históricos de reglas.

### B. Entidades y activos
- Personajes, animales, criaturas, plantas, objetos, artefactos, armas, vestuario, edificios, vehículos, lugares, ciudades, regiones, países, planetas, organizaciones y tipos extensibles.
- Atributos, estados, identidad, alias, biografía, apariencia, capacidades, necesidades, objetivos y limitaciones.
- Archivos/activos visuales con ID, tipo, versión, metadatos, prompt original si existe, hash, autoría, vínculo a entidad y procedencia.
- No afirmar que hay generación de imagen si solo existe un campo para almacenar URL/archivo. El render/generador visual debe tener interfaz, motor propio, pruebas y política de privacidad separadas.

### C. Cartografía
- Modelo espacial: planeta/mundo, continente, región, país, provincia, ciudad, asentamiento, lugar puntual, interior/exterior y niveles anidados.
- Geometría: punto, línea, polígono, multipolígono, elevación, relieve, costa, río, lago, frontera y ruta.
- Capas independientes: terreno, biomas, clima, hidrografía, política, población, rutas, recursos, lugares narrativos y eventos.
- Escala, proyección/representación, coordenadas, orientación, leyenda, símbolos, etiquetas y versiones.
- Relaciones entre lugares: contiene, limita, conecta, atraviesa, pertenece, está cerca; validar topología y referencias.
- Mapas históricos y cambios geográficos; itinerarios y trayectorias de personajes/ejércitos/objetos.
- Salida visual interactiva en anfitrión; el modelo de datos no sustituye el render del mapa.

### D. Inteligencia narrativa
- Extracción de menciones, entidades, alias, referencias y candidatos de coreferencia.
- Personajes, hablantes, roles, diálogos, turnos, acciones, eventos, participantes y consecuencias.
- Relaciones sociales y su evolución; objetivos, decisiones, conflictos y motivaciones.
- Estados de personajes/objetos/lugares, posesión, transformaciones e identidades relacionadas.
- Tiempo narrativo, tiempo del mundo, calendario, fechas relativas, simultaneidad, saltos, bucles, paradojas y líneas paralelas.
- Ubicaciones y trayectorias; conocimiento, memoria, secretos, mentiras, testimonios y perspectivas.
- Causalidad, contradicciones, promesas, pistas y enlaces entre tramas como afirmaciones/candidatos con evidencia.

## Modelo de evidencia

Cada entidad, relación, evento, estado y localización debe conservar ID, proyecto, documento/revisión, evidencia literal, offsets UTF-16, procedencia, versión de extractor, tiempo narrativo y estado (explícito/candidato/ambiguo/confirmado por usuario). No fusionar identidades ni decidir canon por similitud.

## Contratos

Consumir el documento canónico y perfiles de Área 1. Publicar snapshots versionados del grafo de mundo, entidades, relaciones, eventos, cronologías, geometrías y referencias a activos. Área 3 consume esos snapshots para auditoría; no duplicar extractores en Área 3.

## Qué no pertenece aquí

Decodificación/OCR/estructura del archivo y segmentación primaria (Área 1); análisis editorial, estilo, evaluación lingüística y diagnóstico final (Área 3); interfaz visual anfitriona (capa de aplicación). No incorporar software o recursos de terceros.

## Siguiente trabajo P0

Auditar el runtime anfitrión y el paquete actual para determinar qué modelos, persistencia y APIs de entidades, eventos, relaciones, tiempo y lugares ya existen. Después implementar el recorrido mínimo crear mundo → crear lugares y entidades → vincular relaciones → guardar/reabrir → producir snapshot consultable. Para mapas, demostrar datos geométricos y render en el anfitrión; para imágenes, distinguir registro de activos de generación efectiva.
