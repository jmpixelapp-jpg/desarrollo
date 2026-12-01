# Carpeta 2 — Adquisición de datos de escritos en 30 idiomas

**Fase 2 · Se abre tras la puerta RUNTIME-30.** Especificación vinculante: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## Responsabilidad

Adquirir, producir, preparar, almacenar y versionar datos de escritos en los 30 idiomas. Recibir textos del propietario con autorización; crear textos originales de QA claramente etiquetados como sintéticos; clasificar narración, diálogo, descripción, exposición, poesía, instrucciones y otros géneros; conservar autoría, procedencia, permisos, privacidad, hashes, idioma/variante/script, fecha, revisión y estado; detectar duplicados e integridad; publicar datasets trazables para Área 3.

## Qué significa data real

Un texto de IA no es texto humano ni corpus empírico. Puede ser contenido original sintético de QA y debe etiquetarse así. Para datos humanos se requiere texto realmente escrito por una persona y autorización verificable. No copiar libros, corpus, artículos, diálogos ni datasets de terceros ni inventar procedencia.

## Criterio de aceptación por idioma

- Documentos de escritos almacenados en el idioma.
- ID, idioma, tipo de texto, autoría/procedencia, permiso, hash y versión.
- Integridad, estructura y offsets comprobados.
- Estado de revisión explícito.
- Dataset recuperable y entregable a Área 3.
- Separación entre QA sintético y corpus humano/empírico.

## Límites

No implementar el runtime lingüístico general (Área 1) ni declarar comprensión semántica/literaria (Área 3). La segmentación y catalogación son preparación de datos, no comprensión narrativa.