# DATA-14 — Contrato de entrada documental para los 30 idiomas

**Área:** 2 — adquisición de señales de fuente  
**Versión:** 0.12.53  
**Fecha:** 2026-12-01

## Problema detectado

El observador de superficie ya aceptaba 30 códigos base, pero el contrato común `DocumentSnapshot` y `validateDocumentSnapshot` solo permitían `es`, `pt`, `en` y `und`. Esto rechazaba documentos de 26 idiomas antes de llegar a los observadores multilingües del área.

## Cambio realizado

- Un catálogo único `DOCUMENT_LANGUAGE_CODES` enumera los 30 idiomas del proyecto.
- `DOCUMENT_LANGUAGES` añade `und` para documentos cuyo idioma no esté declarado.
- El snapshot documental usa ahora `DocumentLanguageCode`.
- El validador acepta los 30 códigos y `und`, y continúa rechazando etiquetas desconocidas.
- `source-surface-observations` importa el mismo catálogo en vez de mantener una lista duplicada.
- Se añaden pruebas para los 30 idiomas, `und`, el rechazo de `xx` y una mención turca con offsets UTF-16 reversibles.

## Alcance y límites

Este cambio solo habilita la **admisión del idioma declarado** en el límite de Área 2. No detecta automáticamente el idioma, no prueba que cada extractor entienda los 30 idiomas y no valida morfología, gramática, tokenización ni variantes dialectales. `EngineLanguage` se conserva como subconjunto legacy de operaciones; no se afirma que la interpretación esté disponible en 30 idiomas.

Los extractores deben seguir registrando `partial`, `unavailable` y omisiones cuando sus capacidades no estén implementadas. No se promueven documentos de prueba, fixtures o borradores asistidos por IA a corpus humano.

## Siguientes bloqueos

1. Ejecutar CI completa de DATA-14 y registrar sus resultados por área.
2. El intake de corpus sigue informando `evidenceAssurance: caller-attested-not-authenticated`. Los hashes prueban integridad, no identidad humana. Diseñar verificación de atestaciones firmadas de primera parte y registro de claves controlado por el proyecto, con secretos fuera de Git y sin proveedores externos.
3. Recibir recursos y corpus literarios/dialogales propios, revisados por idioma y variante, y ejecutar gold de extracción por cada uno.

G-DATA-30 permanece 0/30. G-EXTRACT-30 permanece 0/30. La interpretación continúa BLOQUEADA.

## Propiedad

Catálogo, tipos, validadores y pruebas desarrollados dentro del proyecto. No se incorporan paquetes, datos, corpus, servicios ni contenido de terceros.
