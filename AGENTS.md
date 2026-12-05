> Política operativa central: **RUNTIME-30 solamente**. El desarrollo simultáneo se realiza dentro de sus cinco capas lingüísticas en `1/`; este proceso no modifica DATA-30 ni COMPRENSIÓN-30.

# Instrucciones obligatorias del propietario

**Política vigente de textos externos para RUNTIME-30:** `OWNER-CC0-PD-TRAINING-2026-12-05`.

El propietario autoriza usar textos auténticos escritos por personas únicamente desde la lista cerrada `1/data/external-corpus/authorized-literature-sources-v1.json`: 27 obras CC0 1.0 con derechos de la obra verificados, dos obras Project Gutenberg declaradas de dominio público en EE. UU. y un escaneo indonesio de 1918 con evidencia territorial.

**Uso permitido:** pruebas funcionales, validación del runtime y entrenamiento estadístico acotado con la lista exacta de 30 fuentes. Se permite crear perfiles privados derivados de n-gramas Unicode y comprobar su consumo como evidencia candidata en el runtime. No se habilitan colecciones ni adaptadores externos genéricos. El primer perfil es ortográfico, no neuronal y no representa comprensión morfosintáctica, semántica o pragmática.

Toda fuente debe volver a comprobar título, autor, idioma/variante, edición, URL, licencia, jurisdicción, evidencia, SHA-256 y, cuando corresponda, calidad/OCR. Solo CC0 1.0 o dominio público verificable por obra y jurisdicción. No se admiten CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas ni derechos no comprobados. No copiar código de terceros.

## Privacidad y salidas

Texto bruto solo en memoria; PDF e imágenes OCR solo en temporales privados que se eliminan al terminar cada prueba. No versionar ni subir corpus bruto, extractos, frases u OCR. Los únicos derivados externos autorizados son perfiles privados de hashes/frecuencias, metadatos y métricas; no contienen texto ni n-gramas literales. Los informes y artefactos privados pueden conservar únicamente hashes, metadatos de procedencia, contadores, perfiles de n-gramas hasheados y métricas; nunca frases ni fragmentos de texto fuente. Los logs nunca imprimen texto fuente.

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
