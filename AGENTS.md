> Política operativa central: **RUNTIME-30 solamente**. El desarrollo simultáneo se realiza dentro de sus cinco capas lingüísticas en `1/`; este proceso no modifica DATA-30 ni COMPRENSIÓN-30.

# Instrucciones obligatorias del propietario

**Política vigente de textos externos para RUNTIME-30:** `OWNER-CC0-PD-TEST-VALIDATION-2026-12-05`.

El propietario autoriza usar textos auténticos escritos por personas únicamente desde la lista cerrada `1/data/external-corpus/authorized-literature-sources-v1.json`: 27 obras CC0 1.0 con derechos de la obra verificados, dos obras Project Gutenberg declaradas de dominio público en EE. UU. y un escaneo indonesio de 1918 con evidencia territorial.

**Uso exclusivo:** pruebas funcionales y validación del runtime de los 30 idiomas. Se permite adquirirlos temporalmente para verificar lectura UTF-8, Unicode, segmentación, offsets, reconstrucción exacta, ejecución de las cinco capas y rendimiento. No se permite entrenar, ajustar, evaluar o crear modelos, perfiles estadísticos, n-gramas ni datasets derivados a partir de estos textos. No se permite generar datos derivados para el producto ni incorporar textos, extractos, OCR o anotaciones externas a la biblioteca o al producto.

Toda fuente debe volver a comprobar título, autor, idioma/variante, edición, URL, licencia, jurisdicción, evidencia, SHA-256 y, cuando corresponda, calidad/OCR. Solo CC0 1.0 o dominio público verificable por obra y jurisdicción. No se admiten CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas ni derechos no comprobados. No copiar código de terceros.

## Privacidad y salidas

Texto bruto solo en memoria; PDF e imágenes OCR solo en temporales privados que se eliminan al terminar cada prueba. No versionar ni subir corpus bruto, extractos, frases u OCR. No crear perfiles, modelos o datasets derivados. Los informes de prueba pueden conservar únicamente hashes, metadatos de procedencia, contadores, estado del runtime y métricas técnicas necesarias; nunca frases ni fragmentos de texto fuente. Los logs nunca imprimen texto fuente.

## Fuentes que siguen bloqueadas

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y cualquier colección o adaptador que no esté en la allowlist permanecen bloqueados. La autorización no se extiende por analogía a una fuente nueva. No eludir autenticación, paywalls, límites API ni condiciones de acceso.

## Cinco desarrollos RUNTIME-30 en paralelo

1. Comprensión morfológica y sintáctica.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Validación lingüística independiente por hablantes competentes.

Estas cinco capas comparten contratos tipados y pruebas cruzadas; ninguna espera a las otras para desarrollarse.

## Validación y registro

No declarar comprensión completa ni idiomas aceptados por fixtures sintéticos o por procesar textos sin anotación gold. La aceptación humana exige dos revisores independientes competentes, adjudicación por una tercera persona y autenticación externa de identidad/credenciales. Distinguir CI aprobada, fallida, cancelada y en ejecución. Actualizar bitácora/estado de RUNTIME-30 en cada tanda con commit, rutas, pruebas, límites y siguientes pasos.
