# Área 1 — Recursos, lenguas ficticias e ingesta

**Entrega objetivo global:** 3 de diciembre de 2026.  
**Propiedad:** `1/` · Ingesta y recursos lingüísticos.

## Misión

Proveer al producto información legible, estructurada, trazable y reutilizable. Esta área es responsable de la entrada de archivos, decodificación, Unicode, estructura editorial, segmentación primaria, offsets y recursos lingüísticos. También debe proveer el subsistema de diseño de idiomas ficticios, separado de los 30 idiomas base usados para el soporte multilingüe del programa.

## Capacidades que debe contener

### A. Ingesta de libros y materiales
- Lectura segura de archivos y detección real de formato.
- TXT/Markdown/EPUB/PDF/DOCX según cobertura demostrada; no declarar OCR si no existe.
- Decodificación UTF-8/UTF-16/UTF-32, BOM, errores y preservación exacta.
- Estructura de libro, partes, capítulos, escenas, párrafos, diálogos, notas, tablas e imágenes.
- Segmentación de texto, localizadores estables, offsets UTF-16 y snapshots versionados.
- Importación/exportación con auditoría, integridad y errores recuperables.

### B. Soporte de 30 idiomas base
La lista fija: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta. Códigos, perfiles y fixtures no cuentan como funcionamiento lingüístico completo. Mantener métricas separadas para recursos existentes, revisión y runtime real.

### C. Constructor de idiomas ficticios
- Crear múltiples idiomas por proyecto y permitir evolución/versionado.
- Inventario fonológico: fonemas, alófonos, sílabas, restricciones y acento.
- Sistemas de escritura: alfabeto/abugida/abjad/silabario/logográfico u otro sistema definido por el usuario; grafemas, transliteración y dirección.
- Ortografía, pronunciación, reglas de lectura y conversión grafema-fonema.
- Morfología: raíces, afijos, flexión, derivación, composición y clases de palabra.
- Sintaxis: orden básico, constituyentes, concordancia, casos, tiempos, aspecto, modo, negación, interrogación y subordinación.
- Semántica y pragmática: campos semánticos, polisemia, tratamientos, registro, tabúes, expresiones e idiomatismos.
- Léxico con significado, pronunciación, categoría, rasgos, ejemplos originales y relaciones entre palabras.
- Generador de palabras/frases conforme a reglas definidas, con trazabilidad de reglas aplicadas y advertencia cuando falten reglas.
- Dialectos, cambios históricos, préstamos internos del universo y parentesco entre lenguas.
- Exportar/importar paquete de idioma y comprobar consistencia.

## Contrato de salida a Área 2 y Área 3

Publicar snapshots versionados de documento, perfil de idioma, escritura, reglas, diccionario y segmentación. Cada unidad debe conservar proyecto, idioma/variante, versión, fuente/procedencia, evidencia, offsets y estado de revisión. Área 2 puede consumir los nombres/expresiones para entidades y diálogo; Área 3 puede evaluar coherencia y reglas. No resolver relaciones o canon narrativo.

## Datos y honestidad

Los 90 textos originales sintéticos actuales son QA, no corpus humano. Los recursos de 30 idiomas están presentes pero pendientes de revisión. No presentarlos como validados profesionalmente. El idioma ficticio creado por el usuario es un artefacto del proyecto, no una afirmación de adquisición de datos reales.

## Qué no pertenece aquí

Grafo de personajes/eventos, cronologías narrativas, causalidad, relaciones, cartografía semántica del mundo, auditoría de trama y diagnósticos editoriales: son de Área 2/3. El código de otras áreas no se mueve ni se copia a `1/`; integrar por contrato.

## Siguiente trabajo P0

Auditar el paquete de ingesta y el runtime anfitrión; definir/implementar un modelo mínimo persistible de idioma ficticio (fonología, escritura, reglas, léxico y generador), añadir pruebas de creación/edición/exportación/reapertura y verificar que el paquete se consume desde el anfitrión. No basta crear formularios o esquemas sin ejecución.
