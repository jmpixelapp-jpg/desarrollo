# Auditoría de integridad de extracción

Paquete autónomo de ingesta, contrato 1.0.0.

## Propósito

Esta operación complementa los lectores de formatos que ya existen en el motor anfitrión. No abre archivos ni reemplaza TXT/Markdown, EPUB, PDF o DOCX. Verifica la calidad de las referencias producidas por los extractores antes de que otros módulos consuman sus resultados.

## API

La función auditExtractionIntegrity recibe identidad de proyecto/documento/revisión, formato, texto canónico, spans y saltos de página opcionales. Los spans usan rangos UTF-16 [start, end), un extracto literal y una capa: source, structure, segment o auxiliary.

La entrada pública se valida como unknown. Los resultados distinguen complete, partial y rejected. No se corrige ni normaliza el texto y no se genera evidencia inventada.

## Controles

- Identidad y revisión de la fuente.
- Offsets UTF-16 enteros, dentro del texto y sin dividir parejas sustitutas.
- Igualdad literal entre excerpt y text.slice(start, end).
- Parejas sustitutas aisladas en el texto fuente.
- IDs duplicados, padres inexistentes, contención y ciclos.
- Rangos duplicados y solapamientos no anidados dentro de una misma capa.
- Cobertura por unión de rangos y detección explícita de huecos.
- Los spans auxiliary no cubren el manuscrito principal por defecto.
- Orden de saltos de página y secuencia de números.
- Límites duros y configurables para texto, spans, páginas, incidencias y rangos no cubiertos.

El algoritmo de solapamientos recorre spans ordenados por capa y offset y mantiene finales activos en un heap mínimo. Esto detecta cruces entre fragmentos hermanos aunque compartan un padre más grande.

## Interpretación

- complete: no se detectaron incidencias.
- partial: existen advertencias, errores localizados, huecos o catálogos truncados.
- rejected: la instantánea, el formato o el presupuesto impiden auditar con seguridad.

La cobertura mide unidades UTF-16 no blancas cubiertas por rangos aceptados. No mide comprensión semántica ni demuestra que el orden visual de columnas sea correcto.

## Límites

No extrae archivos, no ejecuta OCR, no reconstruye columnas y no corrige texto. La auditoría valida únicamente los spans que recibe; no puede detectar omisiones que el extractor no haya representado de ninguna forma.
