# Corte integrado de cobertura de corpus externos — 2026-12-02

> Matriz detallada por idioma y fuente: [`language-source-signals-2026-12-02.json`](../data/external-corpus/language-source-signals-2026-12-02.json). Pruebas: `tests/external-corpus-language-source-signals.test.mjs`.

## Resumen verificable

| Evidencia | Resultado | Qué significa |
|---|---:|---|
| Tatoeba, adquisición temporal real, límite de 1 registro por idioma | 29 de 30 idiomas con una muestra | 29 frases recibidas en el runner temporal; no es corpus completo ni entrenamiento |
| Common Voice Scripted Speech 27.0 | 27 de 30 locales base exactos | 410 entradas públicas examinadas; son fichas de metadatos, no descargas |
| Common Voice, variantes regionales | 4 (`sv-SE`, `zh-CN`, `zh-HK`, `zh-TW`) | Candidatos separados; no se suman a las coincidencias base exactas |
| Señal positiva combinada | 30 de 30 idiomas objetivo | Unión de 29 muestras Tatoeba y 27 fichas Common Voice exactas; cada idioma tiene al menos una señal de fuente en esta revisión |
| Common Voice descargado / importado | 0 / 0 | El catálogo se consultó sin descargar archivos |
| Entrenamiento de modelo ejecutado | 0 | Se preparan y verifican datos; todavía no se han entrenado parámetros |

**Importante:** 30/30 significa señal de disponibilidad entre dos fuentes, no 30 corpus completos, ni cobertura equilibrada, ni datos persistidos listos para entrenar. En particular, Tatoeba aportó una muestra de una frase por idioma respondido y el resultado de Common Voice es solo metadatos.

## Resultado real de Tatoeba

El workflow de GitHub Actions consultó los 30 idiomas con `--max-per-language=1` y las licencias admitidas CC0 1.0 y CC BY 2.0 FR. Obtuvo **29 registros temporales en 29 idiomas**. El único idioma sin registro fue `fa` (persa).

Distribución de licencias:

- CC0 1.0: 20 muestras.
- CC BY 2.0 FR: 9 muestras. La adquisición conserva los campos de colaborador y atribución exigidos por esta licencia.

En ambos casos, Tatoeba devolvió HTTP 400 al consultar `fa` con el código `fas`: un error por cada licencia. No convertir automáticamente `fas` a `pes` ni `prs`; primero debe decidirse qué variedad persa representa el objetivo del proyecto.

La auditoría de las 29 muestras temporales devolvió `pass-with-coverage-gaps` y **0 problemas de integridad**. Esto confirma que los registros recibidos superaron comprobaciones estructurales, de licencia, procedencia e integridad; no confirma revisión humana, calidad nativa, representatividad ni suficiencia estadística.

**Retención:** los 29 registros y manifiestos existieron solo en almacenamiento temporal del runner. El workflow registró `storedInRepository: false`, `uploadedAsArtifact: false` y `runnerTempOnly: true`. No se subió texto de Tatoeba a Git y no quedó persistido tras terminar el runner.

## Resultado real de Common Voice Scripted Speech 27.0

La consulta pública sin filtro de texto reportó y leyó **410 entradas**. Después de filtrar por tarea ASR, licencia CC0-1.0, release Scripted Speech 27.0 y organización oficial, encontró **27 locales base exactos**:

`ar, bn, cs, da, de, el, en, es, fa, fr, he, hi, id, it, ja, ko, nl, pl, pt, ro, ru, ta, th, tr, uk, ur, vi`.

También encontró cuatro variantes regionales que se conservan por separado: `sv-SE`, `zh-CN`, `zh-HK` y `zh-TW`. No se cuentan como coincidencias base de `sv` o `zh`. Los tres códigos sin coincidencia exacta base en la consulta son `no`, `sv` y `zh`; `sv` y `zh` tienen los candidatos regionales señalados.

**Descargas e importación:** `downloadedPackageCount: 0`. La consulta del catálogo no descargó paquetes Common Voice. La descarga requiere acceso autenticado y aceptación de términos en el portal. El importador local solo admite `train.tsv` o `train.tsv.gz`, requiere confirmar release/licencia/locale y descarta IDs de hablantes, rutas, audio y datos demográficos.

## Cobertura combinada de los 30 objetivos

La muestra Tatoeba cubre 29 idiomas y le falta `fa`. La lista de 27 paquetes Common Voice exactos sí incluye `fa`. Por tanto, la unión entre ambas fuentes ofrece al menos una señal positiva para los **30/30 idiomas objetivo** en este corte. Esta unión no eleva los contadores de descargas, importación o entrenamiento y no valida las variantes regionales.

## Siguiente trabajo prioritario

1. Resolver la correspondencia de `fa` y los HTTP 400 de `fas` sin asumir que `pes` o `prs` son equivalentes.
2. Ejecutar la prueba end-to-end acotada en CI (`[live-tatoeba-e2e]`): hasta 100 registros por idioma en almacenamiento temporal, auditoría, manifiesto privado y lectura streaming verificada; no publicar corpus ni entrenar el modelo.
3. Descargar Common Voice únicamente desde una cuenta autorizada y en almacenamiento privado; verificar cada TSV, hash, release, tarea, locale y licencia antes de importar.
4. Decidir explícitamente si se admiten las variantes `sv-SE`, `zh-CN`, `zh-HK` y `zh-TW`, conservando su etiqueta regional.
5. Ejecutar `prepare-external-training-manifest.mjs` y `read-external-training-manifest.mjs` sobre datos privados reales para verificar la unión adquisición → auditoría → manifiesto → lectura en streaming. Esto todavía no entrena un modelo.
6. Mantener HPLT v2 y MaCoCu-Genre bloqueados hasta revisar derechos del texto subyacente por documento; una licencia CC0 del empaquetado no autoriza automáticamente cada texto web.

## Reglas de conteo

- Catálogo/listado no equivale a descarga.
- Una muestra temporal de una frase no equivale a corpus suficiente ni persistido.
- Corpus descargado no equivale a importación auditada.
- Manifiesto verificado/lector en streaming no equivale a entrenamiento ejecutado.
- Corpus externo CC0 o CC BY no equivale a datos originales propios ni a validación lingüística humana.
- No publicar en Git corpus, audio, TSV, JSONL de entrenamiento, manifiestos privados, claves API ni pesos resultantes.
