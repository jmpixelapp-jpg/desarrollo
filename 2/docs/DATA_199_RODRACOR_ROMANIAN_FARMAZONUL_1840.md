# DATA-199 — adquisición privada de una obra rumana RoDraCor

**Fecha de revisión:** 5 de diciembre de 2026.  
**Estado inicial:** fuente individual documentada; adquisición real y aptitud de entrenamiento pendientes del workflow DATA-199.

## Obra única autorizada para evaluación

- Obra: *Farmazonul din Hârlău*, de Vasile Alecsandri.
- Idioma original: rumano `ro`.
- Identificador TEI: `ro000021`.
- Fuente original declarada por TEI: `La Cantora Foaiei Sătești, Iași, 1840`, marcada public domain.
- Fuente digital declarada: Biblioteca Metropolitană Bucureşti, con licencia CC-BY-3.0.
- Repositorio de codificación: `dracor-org/rodracor`.
- Commit de contenido fijado: `973767c79485fc66d27c13cb0b87b798c6481dfc`.
- Archivo fijado: `tei/alecsandri-farmazonul-din-harlau.xml`.
- El corpus.xml del repositorio declara CC0 para la colección/codificación; el LICENSE raíz contiene CC0 1.0. Esto se aplica al aporte de datos/markup de RoDraCor, no sustituye el análisis de derechos de la obra ni de la fuente digital.

## Capas de derechos y atribución

DATA-199 distingue tres objetos:
1. **Obra/edición original de 1840:** Vasile Alecsandri falleció en 1890. Aplicando el plazo brasileño de vida más 70 años desde el 1 de enero siguiente al fallecimiento (Lei 9.610/1998 art. 41), el plazo patrimonial terminó el 31-12-1960 y la obra original está en dominio público en Brasil desde 01-01-1961.
2. **Fuente digital de la Biblioteca Metropolitana de Bucarest:** el TEI la identifica por separado y declara CC-BY-3.0. El manifiesto retiene institución, URI bibliográfica y atribución.
3. **Codificación TEI de RoDraCor:** el encabezado de publicación de TEI, corpus.xml y LICENSE del repositorio declaran CC0 1.0 para la contribución de marcado/colección. No se etiqueta la fuente digital de origen como CC0.

Esta es una evaluación documentada del proyecto para el alcance privado de desarrollo/entrenamiento descrito aquí, no una opinión jurídica profesional. La adquisición se limita al ítem `ro000021`; no habilita las otras 92 obras rumanas ni otras ediciones o traducciones.

## Implementación

- Adaptador: `scripts/acquire-rodracor-romanian-development.mjs`.
- Fuente fijada: repositorio, commit y ruta exactos indicados arriba.
- Evidencia recuperada y archivada de forma privada: TEI completo, `corpus.xml` y LICENSE.
- Preparación: extrae solo el body TEI después de comprobar identidad, autor, título, edición y licencias; conserva speaker, stage direction, párrafos, escenas, divisiones y encabezados; decodifica solo entidades XML predefinidas/numeradas; normaliza finales de línea a LF y Unicode a NFC. No moderniza grafía histórica, no traduce ni repara OCR automáticamente.
- Workspace privado ignorado por Git: `2/.private-rodracor-ro-corpus/`.
- Manifiesto privado: autor, obra, edición, proveedor, CC-BY digital, CC0 markup, jurisdicción, revisiones, pin de Git, byteLength, SHA-256 raw/preparado y pasos de preparación.

## Uso local

```bash
npm --prefix 2 run acquire:rodracor-romanian-development
npm --prefix 2 run audit:rodracor-romanian-development
```

La adquisición crea el workspace privado `2/.private-rodracor-ro-corpus/`. No se sube texto fuente ni texto preparado a Git. Para entrenamiento combinado se puede pasar esa ruta como `--data199-workspace` en DATA-197.

## Calidad y cobertura

El adaptador observa idioma/escritura/dirección, integridad, advertencias, omisiones, chunks en límites de grafema y estructura. La señal de 1.840 como fecha original y `xml:lang=ro` son metadatos de procedencia; no sustituyen una revisión nativa ni una prueba independiente.

Solo puede acreditar el tag base `ro` si la adquisición se completa y el documento pasa sus controles. No infiere `ro-RO` o `ro-MD`, no suma como escrito original del proyecto, no suma a gold ni producto y no abre COMPRENSIÓN-30.

## Validación y próximos pasos

1. Ejecutar parser y pruebas sintéticas; rechazar cualquier cambio en la ficha de derechos.
2. Ejecutar adquisición real desde el commit fijado y auditar SHA-256/byteLength bruto y preparado.
3. Revisar languageFit/scriptFit/directionFit y warnings. No forzar entrenamiento si el resultado es mixed o incompleto.
4. Ejecutar DATA-197 con DATA-199 añadido; el perfil solo incluirá la obra rumana si supera el mismo filtro de calidad.
5. Investigar recursos de indonesio y otros idiomas sin cobertura, obra por obra y jurisdicción por jurisdicción.
