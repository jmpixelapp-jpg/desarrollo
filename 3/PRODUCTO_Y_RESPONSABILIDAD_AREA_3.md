# Área 3 — Interpretación, creación asistida y control de calidad

**Entrega objetivo global:** 3 de diciembre de 2026.  
**Propiedad:** `3/` · Análisis, diagnóstico y evaluación.

## Misión

Interpretar los datos preparados por Área 1 y el grafo del mundo/narrativa producido por Área 2. Entregar diagnósticos explicables, sugerencias y artefactos derivados bajo solicitud explícita. Nunca modificar automáticamente el manuscrito ni decidir el canon.

## Capacidades que debe contener

### A. Análisis lingüístico y literario
- Ortografía, puntuación, gramática, morfología, sintaxis, concordancia y léxico según cobertura real de cada idioma.
- Estilo, tono, voz, ritmo, cadencia, repeticiones, claridad, cohesión y fluidez.
- Diálogo, turnos, naturalidad, voz individual, pragmática, perspectiva y consistencia de personajes.
- Estructura de libros, capítulos, escenas, transiciones, exposición, tensión y progresión.
- Informes de calidad con evidencia y localizadores exactos; precisión/recall por idioma y fenómeno.

### B. Auditoría de mundo y narrativa
- Coherencia entre reglas del universo, hechos, entidades y excepciones.
- Continuidad de personajes, edades, apariencias, capacidades, relaciones, objetivos, memoria y conocimiento.
- Continuidad de objetos, animales, criaturas, vestuario, estados, posesión, ubicación y trayectoria.
- Coherencia espacial y cartográfica: lugares existentes, fronteras, rutas, distancias, tiempos de viaje y cambios de mapa.
- Cronologías, calendarios ficticios, eventos simultáneos, viajes temporales, paradojas y líneas alternativas.
- Causalidad, consecuencias, conflictos, tramas y subtramas, preparación/resolución, promesas, misterios y cabos abiertos.
- Diferenciar contradicción real de secreto, mentira, narrador no fiable, misterio, recuerdo, paradoja o decisión artística.

### C. Creación y asistencia
- Ideación y desarrollo de premisas, personajes, culturas, especies, lugares, objetos, escenas y tramas.
- Propuestas de nombres y términos conforme a reglas del idioma ficticio seleccionado.
- Generación de descripciones, fichas, diálogos, cronologías y documentos derivados con contexto del mundo.
- Sugerencias de imágenes/mapas como briefs estructurados y evaluación de consistencia con la ficha del elemento. La generación visual efectiva requiere motor propio validado y/o componente anfitrión; no anunciarla como implementada sin pruebas.
- Comparar original y propuesta, preservar voz y mostrar cambios antes de aceptar.
- Generación de alternativas sin sobreescribir el original.

### D. Evaluación
- Pruebas deterministas y adversariales, datos sintéticos marcados, conjuntos gold solo con revisión autorizada.
- Cobertura por idioma, fenómeno, género, escritura, tipo de entidad y clase de hallazgo.
- Métricas de precisión, recall, F1, cobertura, falsas alarmas, abstenciones y límites.
- Informes versionados, trazables y reproducibles.

## Contrato de entrada y salida

Entrada: snapshot de documento de Área 1, perfil/idioma y reglas, snapshot del grafo de Área 2, operación explícita, alcance, revisión, límites y permisos.

Salida: resultados completed/partial/skipped/failed/cancelled, hallazgos con evidencia, localizadores UTF-16, confianza calibrada, omisiones, incertidumbre, versión de reglas/analizador y propuestas derivadas. No convertir candidato en hecho sin evidencia ni confirmación.

## Qué no pertenece aquí

Lectura/decodificación/segmentación primaria (Área 1), extracción primaria de menciones/relaciones/eventos y construcción del grafo (Área 2), interfaz y persistencia anfitriona. Consumir contratos; no importar código de otras carpetas.

## Siguiente trabajo P0

Auditar los analizadores existentes y su conexión al anfitrión. Priorizar una operación end-to-end de auditoría de continuidad que consuma el grafo de Área 2, devuelva hallazgos con evidencia y se pueda ejecutar desde la API anfitriona. Añadir tests de falsos positivos: misterio, mentira, memoria, narrador no fiable, cronología no lineal y canon no confirmado.
