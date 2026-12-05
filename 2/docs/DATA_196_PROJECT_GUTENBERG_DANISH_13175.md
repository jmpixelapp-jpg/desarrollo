# DATA-196 — adquisición privada del eBook danés Project Gutenberg 13175

**Fecha de revisión:** 5 de diciembre de 2026.  
**Estado:** adquisición real, auditoría y entrenamiento estadístico privado completados en GitHub Actions el 5 de diciembre de 2026.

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

## Resultado real del workflow (5 de diciembre de 2026)

Run [#47505005758](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505005758) y diagnóstico ampliado [#47505343322](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505343322): ambos `success`. Build, 4 pruebas específicas DATA-196, suite completa de Área 2 (1.311/1.311) y adquisición real desde el mirror oficial terminaron correctamente.

| Métrica | Resultado |
|---|---:|
| Bytes del texto preparado | 233.050 |
| Puntos de código observados | 229.620 |
| Unidades procesadas | 229.620 |
| Chunks | 1 |
| Párrafos | 2.851 |
| Líneas | 7.549 |
| Líneas con apariencia de diálogo | 1.303 |
| Marcas de puntuación | 13.106 |
| Segmentos de palabra ICU | 39.897 |
| Segmentos de oración ICU | 8.933 |
| Warnings | 26 |
| Omisiones | 0 |
| Completitud | `true` |
| Ajuste idioma/escritura/dirección | `consistent / consistent / consistent` |
| SHA-256 bruto/preparado | ambos verificados |

Los SHA-256 exactos del archivo bruto y preparado se conservaron en `manifest.json` e `index.json` privados y se recalcularon en la auditoría. El informe público no imprime hashes por fuente; solo comunica la verificación y métricas agregadas. El perfil privado DATA-194/196 generó `derived/character-ngram-profile.json` con SHA-256 `ca05f6281e22a2b963ad292c01d0dc6e29276db7eed6c68405338eaf3048fc73`, 1 fuente, 1 idioma y 229.620 puntos; obtuvo `profile-audit-passed`.

El workspace privado del runner, incluido el texto y el perfil, fue eliminado al finalizar. No hay una copia persistente en el repositorio. La siguiente ejecución incluirá categorías de warnings y conteos de escrituras para un diagnóstico más fino. La métrica 1.303 cuenta líneas con apariencia de diálogo, no turnos dialogales semánticamente validados.

## Cobertura acreditable

Solo tag base `da`. **No acredita `da-DK`** por inferencia. No suma al corpus original propio, ni a G-DATA-30, producto, gold o RUNTIME-30. Esta adquisición externa acredita una fuente de desarrollo en un tag base; los contadores del corpus original permanecen sin cambios.

## Validación y próximos pasos

1. Confirmar que el workflow efectúa una descarga real del mirror oficial y supera el parser de identidad.
2. Verificar hashes, byteLength, completitud, idioma/escritura/dirección, warnings, omisiones y métricas estructurales.
3. **Completado:** se entrenó solo tras obtener observación completa, cero omisiones y ajuste consistente; el perfil fue vuelto a auditar con `profile-audit-passed`.
4. Mantener una copia local privada fuera de Git si se necesita persistir el texto.
5. Investigar fuentes individualizadas y derechos para los otros idiomas y variantes sin cobertura. No inferir variantes a partir del idioma base.
6. No abrir la fase COMPRENSIÓN-30 ni alterar sus gates hasta demostrar adquisición de escritos originales en los 30 idiomas y 97 variantes.

## Criterio de finalización

El código y las pruebas sintéticas no cuentan como adquisición real. DATA-196 solo se marcará ejecutado después de una ejecución satisfactoria del workflow con descarga real, doble verificación de hashes, auditoría lingüística completa y perfil privado entrenado y auditado (siempre que los diagnósticos permitan entrenar).


## Trazabilidad y persistencia de hashes

Los hashes SHA-256 exactos del archivo fuente bruto y del texto preparado se guardan en `DATA196-DA-VED-VEJEN-13175/manifest.json` e `index.json` dentro del workspace privado. La CLI no imprime hashes individuales, de acuerdo con la política de informes agregados. En GitHub Actions el workspace se elimina después de la validación. Para conservar el escrito y consultar esos hashes, ejecutar localmente `npm --prefix 2 run acquire:project-gutenberg-danish-development`; el workspace `2/.private-pg-danish-corpus/` está excluido de Git. La copia local debe permanecer privada y fuera de cualquier commit.
