# DATA-208 — ampliar Wikisource a los 30 idiomas base

**Fecha:** 2026-12-08  
**Estado:** manifest de adquisición ampliado; CI y validación de metadatos pendientes.

## Brecha detectada

El manifiesto de admisión Wikisource contenía 29 fragmentos de 27 idiomas base. Los idiomas árabe (`ar`), indonesio (`id`) y turco (`tr`) no tenían ningún documento externo admitido. Esto no significaba que el corpus DATA-77 careciera de esas lenguas, pero sí dejaba una brecha en la fuente narrativa externa.

## Obras incorporadas

| Idioma | Obra y autor | Evidencia de derechos de la obra | Página / revisión fijada | Confianza |
|---|---|---|---|---|
| ar | رحلة جرجي زيدان إلى أوربا (1923), جرجي زيدان (1861–1914) | La página fuente declara dominio público mundial; plazo brasileño expiró en 1984 | pageId 225360 / revisionId 611112 | Alta |
| id | Student Hidjo (1918), Marco Kartodikromo (fallecido en 1932) | Catálogo de Wikisumber registra la obra y su entrada en dominio público; plazo brasileño expiró en 2002 | pageId 68170 / revisionId 197237 | Alta |
| tr | Turan, Ziya Gökalp (1876–1924) | Derechos: alta confianza por fallecimiento en 1924 y plazo brasileño expirado en 1994; procedencia textual: confianza media porque la página no identifica facsímil | pageId 6624 / revisionId 153094 | Alta en derechos; media en procedencia |

## Capas de derechos y límites

- En las tres páginas la transcripción Wikisource se ofrece bajo CC BY-SA 4.0. Esta licencia de la transcripción es independiente del dominio público de las obras subyacentes; se preservan atribución, enlace de licencia e indicación de cambios, además de compartir-igual para adaptaciones.
- La obra turca `Turan` no identifica una fuente facsimilar verificable. La revisión de derechos subyacentes tiene confianza alta (autor fallecido en 1924; dominio público brasileño desde 1995), pero la procedencia textual tiene confianza media y solo se admite la transcripción existente; no se declara cotejo con un original escaneado.
- La revisión es asistida por IA para la jurisdicción brasileña, no revisión humana independiente ni dictamen jurídico.
- No se incorporan imágenes, escaneos de terceros, traducciones modernas ni materiales ajenos a las obras indicadas.

## Resultado esperado de adquisición

El manifiesto pasa de 29 a 32 fragmentos y de 27 a 30 idiomas base. La adquisición del workflow debe confirmar pageId, revisionId, licencia de transcripción y conteos de texto antes de integrar ejemplos. Los 3 documentos nuevos son train-only y no se agregan al holdout de evaluación. Se mantendrán las etiquetas débiles separadas de anotación humana.

## Próximos pasos

1. Validar los tres pageId/revisionId y licencias con el API de Wikisource en CI.
2. Adquirir los textos en staging privado y confirmar el conteo real de caracteres/documentos por idioma.
3. Entrenar el modelo generativo y las ocho cabezas con el paquete actualizado, y comparar métricas por idioma sin modificar el test.
4. Buscar fuentes narrativas adicionales para ampliar volumen en ar/id/tr; un único texto por idioma no demuestra cobertura lingüística ni regional.
