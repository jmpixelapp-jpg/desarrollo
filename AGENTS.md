> Política operativa central del presente trabajo: **RUNTIME-30 solamente**. El desarrollo simultáneo se realiza dentro de sus cinco capas lingüísticas en `1/`; este proceso no modifica DATA-30 ni COMPRENSIÓN-30.

# Instrucciones obligatorias del propietario

**Política vigente de textos externos para RUNTIME-30:** `OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05`.

El propietario autoriza usar textos auténticos escritos por personas de Internet únicamente desde la lista cerrada `1/data/external-corpus/authorized-literature-sources-v1.json`. La lista contiene 30 fuentes: 27 archivos de contenido CC0 1.0 con obra individualmente declarada de dominio público, dos obras Project Gutenberg declaradas dominio público y un escaneo original indonesio de 1918 con prueba territorial.

Se permite adquirir y procesar esas fuentes para pruebas funcionales, evaluación estadística interna y entrenamiento privado de perfiles propios. Toda adquisición registra autor, obra, idioma/variante, edición, URL, licencia, jurisdicción, evidencia, hash SHA-256 y calidad/OCR. No se admiten CC BY, CC BY-SA, CC BY-NC, CC BY-ND, licencias desconocidas ni derechos no comprobados. No copiar código de terceros.

## Privacidad y salidas

Texto bruto solo en memoria; PDF e imágenes OCR solo en temporales privados que se eliminan al terminar. No versionar ni subir corpus bruto, extractos, frases u OCR. Los únicos artefactos permitidos son perfiles privados con n-gramas hasheados, métricas, hashes y metadatos de procedencia. Los logs nunca imprimen texto fuente.

## Fuentes que siguen bloqueadas

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y cualquier colección o adaptador que no esté en la allowlist permanecen bloqueados. El permiso no se extiende por analogía a una fuente nueva. No eludir autenticación, paywalls, límites API ni condiciones de acceso.

## Cinco desarrollos RUNTIME-30 en paralelo

1. Comprensión morfológica y sintáctica.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Validación lingüística independiente por hablantes competentes.

Estas cinco capas comparten contratos tipados y pruebas cruzadas; ninguna espera a las otras para desarrollarse.

## Validación y registro

No declarar comprensión completa ni idiomas aceptados por fixtures sintéticos, textos adquiridos o perfiles estadísticos. La aceptación humana exige dos revisores independientes competentes, adjudicación por una tercera persona y autenticación externa de identidad/credenciales. Distinguir CI aprobada, fallida, cancelada y en ejecución. Actualizar bitácora/estado del RUNTIME-30 en cada tanda con commit, rutas, pruebas, límites y siguientes pasos.
