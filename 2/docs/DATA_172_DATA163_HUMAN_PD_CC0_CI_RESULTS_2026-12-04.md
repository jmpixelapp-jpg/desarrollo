# DATA-172 — resultado de adquisición humana privada y auditoría DATA-163

**Fecha:** 4 de diciembre de 2026  
**Repositorio:** `jmpixelapp-jpg/desarrollo`, rama `main`, Área 2  
**Ejecución CI:** [47443343299](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47443343299)  
**Commit de catálogo/fuentes:** `72b8eb9e3b1b7675ce90ca4a19b33cc39ca0da0f`  
**Resultado del workflow:** `success`

## 1. Qué se ejecutó

El workflow compiló Área 2, pasó las pruebas del auditor y las guardas de adquisición, adquirió cinco muestras humanas PD/CC0 por separado, generó informes agregados privados y eliminó los cinco workspaces temporales al terminar. Ningún escrito se subió al repositorio, se publicó en los informes ni se incorporó al corpus DATA-30.

## 2. Resultado medido por idioma base

| Idioma base | Bytes de fuente | Puntos de código | Documentos completos | Parciales | Advertencias | Auditoría |
|---|---:|---:|---:|---:|---:|---|
| `ta` | 242.149 | 90.253 | 1 | 0 | 33 | passed |
| `es` | 398.336 | 387.660 | 1 | 0 | 54 | passed |
| `en` | 169.479 | 169.137 | 1 | 0 | 26 | passed |
| `fr` | 207.502 | 198.439 | 1 | 0 | 27 | passed |
| `pt` | 371.322 | 364.716 | 1 | 0 | 52 | passed |
| **Total de la ejecución** | **1.388.788** | **1.210.205** | **5** | **0** | **192** | **5/5 passed** |

En las cinco muestras se verificó el SHA-256 de la fuente adquirida; las cuatro fuentes fijadas a GitHub manifestaron coincidencia de la evidencia CC0 registrada y la muestra tamil coincidencia de su evidencia CC0/Wikisource. Cada informe individual tenía `resourceCount=1`, `distinctTextCount=1`, `completeDocumentCount=1` y `partialDocumentCount=0`.

## 3. Lectura de calidad

El resultado `auditStatus=passed` significa que se cumplieron las condiciones técnicas y documentales de adquisición configuradas para esa fuente. No significa que el texto esté libre de errores ni que el idioma o su semántica hayan sido validados por especialistas nativos.

- `ta`: el informe conserva advertencias de ajuste de idioma/escritura mixta y marcas ortográficas indicadas por el observador; revisar adecuación lingüística antes de cualquier evaluación posterior.
- `es`: fuente OCR de calidad conocida, con discrepancias de línea y correcciones manuales basadas en escaneos; su informe también registra señales de ajuste mixto. Requiere cotejo de calidad adicional.
- `en`: transcripción respaldada por escaneos de la primera edición de 1855; la auditoría técnica no sustituye la revisión de fidelidad.
- `fr`: transcripción de la edición Beuchot de 1829 que incluye prefacio y notas editoriales; separar la capa editorial cuando se diseñen pruebas de narrativa.
- `pt`: transcripción de la edición de 1881 con correcciones estructurales de encabezados y retirada de dos números de página según la nota upstream; tiene 52 advertencias de observación por revisar.

Las advertencias son resultados observacionales, no fallos del job. Se conservan para revisión; no se eliminan ni se convierten en aprobaciones lingüísticas automáticas.

## 4. Alcance y no-alcance

- Prueba privada técnica ejecutada en cinco idiomas base: `ta`, `es`, `en`, `fr`, `pt`.
- Cinco workspaces independientes, un documento por workspace, 5/5 documentos completos y 0 parciales.
- Los informes por workspace dicen `coverageStatus=incomplete`; cada uno representa un solo idioma y un solo tag.
- No existe aún un corpus humano persistente combinado 5/30, ni cobertura 30/30.
- No se acredita ninguna variante regional por inferencia: `pt-BR` es el locale de origen de la muestra portuguesa, pero el tag validable en este registro es `pt`.
- Los escritos no son gold, no han recibido revisión nativa acreditada y no se admiten a DATA-30.
- No se autorizan entrenamiento, producto, runtime, publicación ni redistribución.
- La limpieza de los cinco workspaces fue un paso CI explícito y terminó `success`.

## 5. Próximos pasos obligatorios

1. Revisar y clasificar las advertencias observadas por idioma; resolver las señales `language-fit-mixed` de `ta` y `es` y cotejar el OCR español con los escaneos antes de usarlo en validaciones lingüísticas.
2. Mantener estas cinco muestras únicamente como smoke tests privados; no convertir su aprobación técnica en gold o benchmark.
3. Identificar, documentar y revisar derechos de obra, edición y transcripción para cada idioma base restante. Rechazar provisionalmente cualquier fuente que no permita identificar la capa moderna de edición/transcripción o sus derechos.
4. Repetir adquisición y auditoría aisladas por idioma con fuentes aprobadas; solo después preparar una matriz de cobertura humana empírica de los 30 idiomas.
5. Mantener bloqueadas la interpretación multilingüe y COMPRENSIÓN-30 hasta que DATA-30 y la extracción/acquisición correspondiente cumplan los gates actuales.

## 6. Evidencia

- Workflow DATA-163: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47443343299
- Catálogo PD/CC0 GitHub: `2/data/human-test-corpus/verified-github-source-catalog.json`
- Catálogo Wikisource/Tamil: `2/data/human-test-corpus/verified-source-catalog.json`
- Informe individual portugués: `2/docs/DATA_171_PT_MACHADO_ASSIS_PRIVATE_PD_CC0_SAMPLE.md`
- Registro continuo: `2/ESTADO_FASE_2_DATOS_30_IDIOMAS.md`

Los informes publicados por CI omitieron deliberadamente texto fuente, títulos, autores, URLs privadas de adquisición, IDs de documento, hashes y paths privados.
