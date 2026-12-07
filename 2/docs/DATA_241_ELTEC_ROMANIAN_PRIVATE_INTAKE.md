# DATA-241 — adquisición externa ELTeC-ROM (rumano)

**Fecha:** 7 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Rama de implementación:** \`area2/data241-eltec-rom-intake-20261207\`  
**Estado:** adquisición completa ejecutada y validada en CI; retención persistente pendiente; RUNTIME-30 training gate cerrado por política CC BY 4.0.

## 1. Fuente fijada

- Repositorio: https://github.com/COST-ELTeC/ELTeC-rom
- Release: \`v0.9.0\` (abril de 2021)
- Commit fijado: \`d88f336cbe1606d804621f8c7a5d5eb7b1e3176d\`
- Git tree fijado: \`2b9689ecc258982f43a954222e5f05f27253c738\`
- DOI de la colección: https://doi.org/10.5281/zenodo.4662599
- Inventario del release: 95 XML TEI en \`level1/\`, 37.967.143 bytes en total.
- Idioma declarado: rumano (\`ro\`).

El README del release declara los textos subyacentes de dominio público y el marcado textual bajo CC BY 4.0. Los registros TEI también expresan la licencia de marcado por documento. El permiso del propietario para usar material externo no reemplaza los derechos de terceros: el importador conserva la atribución y la licencia CC BY 4.0, y no emite una opinión legal independiente sobre dominio público en todas las jurisdicciones.

## 2. Implementación

- \`data/external-training-sources/eltec-rom-v0.9.0.manifest.json\`: manifiesto inmutable con los 95 paths, tamaño y Git blob SHA-1 por archivo; fija commit, árbol y README.
- \`scripts/prepare-eltec-rom-training-corpus.mjs\`: verifica commit/tree, README de derechos, tamaño y blob Git de cada XML, UTF-8, idioma TEI y licencia declarada.
- El extractor toma párrafos del cuerpo TEI, aplica NFC, normaliza espacios y omite notas, elementos de paginación, figuras y tablas.
- Rechaza DTD, declaraciones de entidades, entidades XML desconocidas, estructura XML no balanceada, idioma no rumano y licencia de marcado distinta de la esperada.
- Cada registro conserva URL, release, commit, tree, SHA-1 del blob original, SHA-256 del archivo, SHA-256 del texto extraído, título, creador, año cuando existe, licencia y atribución.
- \`npm run prepare:eltec-rom\` ejecuta la adquisición. Admite \`--limit N\` para una prueba parcial; sin límite intenta los 95 documentos.

## 3. Privacidad y separación de inventarios

La salida predeterminada se guarda en \`2/.private-training-corpus/eltec-rom/v0.9.0/\`, cubierta por \`.gitignore\`. El JSONL privado contiene el texto extraído; el informe agregado conserva solo contadores, hashes y metadatos. El importador se niega a sobrescribir una carpeta de salida ya existente.

Este material permanece como **corpus externo**. No aumenta el inventario de originales propios DATA-30, no se presenta como escrito humano del proyecto y no se incorpora al intake de autoría propia. El tag de cobertura es exclusivamente \`ro\`; ninguna variante regional rumana se infiere desde el idioma base.

Los párrafos extraídos sirven actualmente para preparación y controles de calidad de la fuente. No constituyen etiquetas semánticas gold ni prueban comprensión narrativa.

**Restricción de entrenamiento:** el registro vigente de RUNTIME-30 en `1/data/external-corpus/authorized-literature-sources-v1.json` incluye `CC-BY-4.0` en su lista de licencias denegadas. Por eso DATA-241 declara este conjunto como candidato de datos externos preparado, no como entrada aprobada para entrenamiento neuronal. La transferencia al motor permanece bloqueada hasta que se revise por obra el dominio público subyacente y Área 1 admita expresamente la base jurídica, sin contradecir su política vigente.

## 4. Pruebas incorporadas

\`tests/prepare-eltec-rom-training-corpus.test.mjs\` cubre:

1. Entidades XML estándar y numéricas y rechazo de entidades desconocidas.
2. Extracción del cuerpo TEI, exclusión de notas y normalización Unicode NFC.
3. Rechazo de DTD, XML mal formado e idioma incorrecto.
4. Validación de pins, rutas y hashes del manifiesto.
5. Adquisición simulada con verificación de hashes, metadatos, atribución y salida privada.
6. Rechazo de contenido fuente que no coincide con el pin.
7. Protección contra sobrescritura de un workspace ya existente.

Los fixtures de prueba son sintéticos y se usan exclusivamente para pruebas técnicas. No se contabilizan como corpus real ni como evaluación gold. La ejecución real de los 95 archivos aún no se declara hasta obtener un resultado comprobado.

## 5. Resultado de la ejecución real (2026-12-07)

**GitHub Actions:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47915414613  
**Commit ejecutado:** `1debf19388102d4559bbbfa8abf2471ad169f0b8`  
**Resultado:** éxito; las siete pruebas específicas y la adquisición completa concluyeron correctamente.

- Documentos descargados, verificados y preparados: **95/95**.
- Bytes fuente adquiridos: **37.967.143**.
- Párrafos TEI extraídos: **175.786**.
- Puntos de código extraídos: **30.486.354**.
- Idioma/tag observado: `ro` (95 documentos).
- Efecto sobre el inventario de originales propios DATA-30: **ninguno**.
- Validación gold independiente: **no ejecutada**.

La adquisición se realizó en almacenamiento temporal del runner y el workflow eliminó el directorio al terminar. Por tanto, esta ejecución demuestra la adquisición y preparación técnica de la fuente, pero **no deja una copia privada persistente** disponible para futuras épocas de entrenamiento. Tampoco demuestra entrenamiento neuronal ni mejora del motor.

## 6. Límites y siguientes pasos

- [ ] Ejecutar la suite de Área 2 y corregir cualquier regresión.
- [ ] Ejecutar primero una adquisición parcial pequeña y auditar el informe de errores sin imprimir texto fuente.
- [ ] Ejecutar los 95 XML cuando la prueba parcial sea satisfactoria; registrar documentos, bytes, párrafos, puntos de código, hashes y fallos por código de error.
- [ ] Auditar duplicados contra fuentes externas ya adquiridas mediante fingerprints privados, sin publicar texto ni n-gramas literales.
- [ ] Comprobar atribución y obligaciones CC BY 4.0 para el uso downstream previsto.
- [ ] Entregar los registros admitidos al formato de entrenamiento/consumo acordado con RUNTIME-30, mediante contrato versionado; no importar código ni modelos de terceros.
- [ ] Mantener separada la cobertura de rumano base de la cobertura de variantes regionales.

**No declarar:** entrenamiento, mejora neuronal, comprensión rumana ni cobertura de variantes. Los 95 documentos son una fuente externa rumana preparada; no se admiten en RUNTIME-30 mientras CC-BY-4.0 permanezca denegada y falte la revisión jurídica por obra.
## 7. Verificación de integración del commit de derechos (2026-12-07)

**Commit evaluado:** `de905487d69a94895aa4f65f71e74f8a41887b5c)

- [Integración Área 2–3 #47916189448](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47916189448): **success**. Compilación independiente de Áreas 2 y 3, suite de Área 2, auditoría QA y suite de Área 3; la prueba real de integración Área 2 → Área 3 también terminó en éxito.
- [Integración cruzada Áreas 1–2–3 #47916189548](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47916189548): **failure global**. Compilaron las tres áreas, la ingesta original local, las auditorías de paquetes, la suite de Área 2, QA 30/97, la suite de Área 3 y la prueba real de integración cruzada. La suite de Área 1 figura como fallida; el log disponible termina después de 434 resultados individuales `ok`, sin resumen TAP ni mensaje de error recuperable. La causa exacta no está determinada. Ningún archivo de Área 1 fue modificado por esta PR.
- La verificación de CI dedicada a DATA-241 del código inicial continúa documentada en [#47915414613](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47915414613): adquisición completa 95/95 y métricas agregadas. El cambio posterior de estado/gate se cubre por la suite completa de Área 2 en #47916189448.
- La ejecución pull-request dedicada más reciente #47916189118 quedó en estado `pending` sin jobs asignados; no se cuenta como aprobada.

**Conclusión:** DATA-241 está implementado y las pruebas completas de Área 2 y su integración con Área 3 pasan. La integración global no queda verde por el fallo de la suite de Área 1, cuya causa no se pudo identificar en los logs disponibles. No se declara terminado el proyecto DATA-30 ni la cobertura de 30 idiomas/97 variantes.
