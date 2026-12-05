# DATA-196 — adquisición privada del eBook danés Project Gutenberg 13175

**Fecha de revisión:** 5 de diciembre de 2026.  
**Estado:** implementación propuesta; adquisición real pendiente del workflow de push.

## Finalidad

Añadir una fuente externa controlada para el tag base danés `da`, que no estaba cubierto por el primer lote DATA-185. Se desarrolla un flujo real de descarga, identificación, preparación, observación lingüística, trazabilidad y perfil estadístico de entrenamiento. Esta pieza no reemplaza ni amplía el corpus de escritos originales propios.

**Recurso único:** *Ved Vejen*, Herman Bang (1857–1912), obra identificada por Project Gutenberg como publicada en 1886, idioma danés, eBook 13175. La ficha atribuye la producción digital a Steen y Heidi Christensen y Distributed Proofreaders Europe; fecha de publicación electrónica 13-08-2004 y actualización 28-10-2024.

- Ficha: https://www.gutenberg.org/ebooks/13175
- Descarga automatizada desde mirror: https://gutenberg.pglaf.org/cache/epub/13175/pg13175.txt
- Lista oficial de mirrors: https://www.gutenberg.org/MIRRORS.ALL
- Licencia: https://www.gutenberg.org/policy/license
- Lei 9.610/1998: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

## Derechos y límites

Project Gutenberg indica que el eBook es de dominio público en EE. UU. y ordena a usuarios de otros países revisar la normativa local. El artículo 41 de la ley brasileña establece un plazo patrimonial de vida del autor más 70 años, calculado desde el 1 de enero del año siguiente al fallecimiento. Tomando 1912 como año de fallecimiento del catálogo, el plazo terminó el 31 de diciembre de 1982 y la obra original quedó en dominio público en Brasil el 1 de enero de 1983.

Es una revisión documentada de proyecto para este uso privado y no una opinión jurídica profesional. La atribución, ficha, licencia y advertencias se conservan en el manifiesto privado. La fuente no se declara CC0. No se redistribuye el texto ni se usa la marca Project Gutenberg como aval o promoción del producto.

**Limitación editorial esencial:** Project Gutenberg advierte que sus eBooks pueden derivar de varias ediciones impresas y no necesariamente coincidir con una edición física concreta. DATA-196 no afirma que este archivo sea un facsímil ni una transcripción exacta del ejemplar de 1886 de la Biblioteca Real de Dinamarca. Se usa únicamente para desarrollo de ingesta, Unicode, segmentación y un perfil ortográfico privado; no es edición crítica, gold, texto original propio ni muestra validada por hablantes nativos.

## Implementación ejecutable

- Adaptador: `scripts/acquire-project-gutenberg-danish-development.mjs`.
- Extensión estricta del trainer DATA-194: excepción para el único eBook 13175, su ID, política y procedencia. La ruta DATA-185 PD/PD/CC0 original sigue intacta y no se generalizan los permisos a otros eBooks.
- Pruebas sintéticas: `tests/project-gutenberg-danish-development.test.mjs`.
- Workflow: `.github/workflows/area2-data196-project-gutenberg-danish.yml`.
- Workspace privado excluido de Git: `2/.private-pg-danish-corpus/`.

El adaptador fija el eBook, host y ruta del mirror; usa HTTPS, timeout, límite de tamaño, lectura en streaming y validación del destino final. Exige título, autor, idioma, ID, fecha, actualización, créditos y marcadores exactos de inicio y fin. Rechaza UTF-8 inválido y BOM. Guarda el archivo bruto byte por byte y un preparado que únicamente extrae el cuerpo, convierte saltos de línea a LF y normaliza Unicode NFC. No traduce, no moderniza ortografía, no une líneas partidas ni reescribe puntuación o diálogo.

La auditoría recalcula SHA-256 y byteLength tanto del bruto como del preparado, y confirma que el preparado se reproduce desde el bruto. La observación segmenta solo en límites de grafema y mide completitud, ajuste de idioma/escritura/dirección, warnings, omisiones, párrafos, líneas, líneas con apariencia de diálogo, puntuación, palabras y oraciones.

Solo se genera perfil si la observación está completa, sin omisiones y con ajuste consistente en idioma, escritura y dirección. El perfil contiene frecuencias de n-gramas Unicode 1/2/3 con claves SHA-256; no almacena texto bruto, citas ni n-gramas literales. Es una línea base ortográfica estadística, no un modelo neuronal ni comprensión semántica.

## Ejecución local

```bash
npm --prefix 2 run acquire:project-gutenberg-danish-development
npm --prefix 2 run audit:project-gutenberg-danish-development
```

Para indicar un workspace privado concreto:

```bash
npm --prefix 2 run acquire:project-gutenberg-danish-development -- --workspace=/RUTA/PRIVADA/data196
```

## Cobertura acreditable

Solo tag base `da`. **No acredita `da-DK`** por inferencia. No suma al corpus original propio, ni a G-DATA-30, producto, gold o RUNTIME-30. Si el workflow verifica la adquisición, podrá añadirse una fuente externa de desarrollo y un tag base observado; los contadores del corpus original permanecen sin cambios.

## Validación y próximos pasos

1. Confirmar que el workflow efectúa una descarga real del mirror oficial y supera el parser de identidad.
2. Verificar hashes, byteLength, completitud, idioma/escritura/dirección, warnings, omisiones y métricas estructurales.
3. Solo entrenar si pasa todos los diagnósticos; después volver a auditar perfil y hash.
4. Mantener una copia local privada fuera de Git si se necesita persistir el texto.
5. Investigar fuentes individualizadas y derechos para los otros idiomas y variantes sin cobertura. No inferir variantes a partir del idioma base.
6. No abrir la fase COMPRENSIÓN-30 ni alterar sus gates hasta demostrar adquisición de escritos originales en los 30 idiomas y 97 variantes.

## Criterio de finalización

El código y las pruebas sintéticas no cuentan como adquisición real. DATA-196 solo se marcará ejecutado después de una ejecución satisfactoria del workflow con descarga real, doble verificación de hashes, auditoría lingüística completa y perfil privado entrenado y auditado (siempre que los diagnósticos permitan entrenar).
