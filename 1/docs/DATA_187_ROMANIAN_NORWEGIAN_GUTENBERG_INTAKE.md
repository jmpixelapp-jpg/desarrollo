# DATA-187 — ampliación de corpus rumano y noruego

**Fecha:** 7 de diciembre de 2026  
**Área:** 1 — RUNTIME-30 / corpus público de entrenamiento  
**Estado:** dos obras añadidas a la allowlist y al mapa source-specific; adquisición real por CI pendiente.

## Obras registradas

### Rumano — *Povești*

- Project Gutenberg eBook #62916.
- Autor: Ioan Slavici (1848–1925).
- Idioma: Romanian / `ro`.
- Edición original identificada en el texto: București, Editura Minerva, 1908.
- Ficha de derechos: https://www.gutenberg.org/ebooks/62916
- Texto UTF-8: https://www.gutenberg.org/ebooks/62916.txt.utf-8
- La ficha oficial declara dominio público en EE. UU. El autor murió en 1925; el plazo de vida + 70 años aplicable en Brasil terminó en 1996. El texto incluye un aviso editorial de 1908 ("Reproducerea oprită"); se conserva la evidencia de la ficha oficial y no se extiende el permiso a otros títulos/editoriales.

### Noruego — *Den engelske Lods*

- Project Gutenberg eBook #12844.
- Autor: Henrik Arnold Wergeland (1808–1845).
- Idioma: Norwegian / `no`.
- Primera publicación indicada: 1844; el texto identifica una edición de 1880 impresa como en las ediciones originales.
- Ficha de derechos: https://www.gutenberg.org/ebooks/12844
- Texto UTF-8: https://www.gutenberg.org/ebooks/12844.txt.utf-8
- La ficha oficial declara dominio público en EE. UU.; autor y publicación original constan en el texto. No se lista traductor ni editor moderno.

## Implementación

- Se añadieron ambos registros a `data/external-corpus/authorized-literature-sources-v1.json`.
- Se añadieron sus identidades exactas al mapa source-specific de Project Gutenberg.
- Las pruebas actualizan el recuento de 8 a 10 obras Gutenberg y validan la identidad bibliográfica de ambos autores.
- El verificador de una obra (`verify-one-approved-gutenberg-source.mjs`) descarga la ficha de derechos y el texto en memoria, valida autor/título/idioma/licencia y marcadores, y reporta solo hashes y metadatos. No persiste ni imprime el texto.
- La allowlist de esta rama pasa a 144 entradas: 102 archivos CC0/PD, 31 Common Voice CC0, 10 obras Gutenberg y 1 escaneo indonesio.

## Límites y próximos pasos

1. El workflow de verificación de fuentes debe adquirir y validar ambas obras en CI, sin persistir texto.
2. La ejecución histórica #47754018866 entrenó con 141 entradas anteriores; estas dos obras y las entradas portuguesas recientes no se atribuyen a ese entrenamiento.
3. Tras integrar los cambios, la próxima ejecución autorizada debe reportar 144 fuentes adquiridas, 30 idiomas base y la contribución efectiva por obra.
4. No se declara entrenamiento, cobertura de variantes ni mejora de comprensión hasta obtener recibo de entrenamiento y evaluación holdout disjunta.

## Evidencia

- https://www.gutenberg.org/ebooks/62916
- https://www.gutenberg.org/ebooks/62916.txt.utf-8
- https://www.gutenberg.org/ebooks/12844
- https://www.gutenberg.org/ebooks/12844.txt.utf-8
