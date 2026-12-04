# DATA-173 — ampliación privada de fuentes en portugués, italiano, checo y ucraniano

**Corte:** 4 de diciembre de 2026  
**Área:** 2 — corpus, adquisición, calidad y trazabilidad  
**Rama:** `data163-multiscript-bn-pl-20261204`  
**Alcance:** DATA-163, pruebas privadas exclusivamente. No se admite material en DATA-30 ni cambia ningún gate.

## 1. Nuevos recursos revisados

Los cuatro registros apuntan al commit upstream fijo `9b46e42725b2a7409d057eed93498682a3801099`. La licencia CC0 de la colección cubre su curación, metadatos, notas y representación Markdown; obra y edición se revisan de forma separada. La jurisdicción del plazo de autor es Brasil (Lei 9.610/1998, art. 41).

| Base | Recurso | Publicación / edición transcrita | Autor / fallecimiento | Fin de plazo BR | Calidad y alcance |
|---|---|---|---|---:|---|
| pt | `A Escrava Isaura` | 1875 / 1875 | Bernardo Guimarães / 1884 | 1954 | Primera edición de Garnier/Belhatte; la transcripción aplana abreviaturas tipográficas y elimina notas del transcriptor. Prosa larga. |
| it | `Le avventure di Pinocchio` | 1883 / 1902 | Carlo Collodi / 1890 | 1960 | Edición Bemporad 1902 cotejada con facsímil; ilustraciones de Chiostri y sus leyendas no se reproducen. Prosa larga. |
| cs | `Babička` | 1855 / 1924 (7.ª impresión) | Božena Němcová / 1862 | 1932 | Transcripción ProofreadPage; Wikisource señala hoja introductoria de 1913 y una nota editorial propia. Prosa larga. |
| uk | `Кобзарь` | 1840 / 1840 | Taras Shevchenko / 1861 | 1931 | Primera edición scan-backed en yaryzhka, con elisiones de censura reproducidas. Ocho poemas; útil para escritura y poesía, **no** equivale a prosa/dialogo. |

El plazo se calcula conforme al art. 41: 70 años a partir del 1 de enero del año siguiente al fallecimiento. Los años fin de tabla son el último año del plazo patrimonial; la entrada en dominio público se produce el 1 de enero siguiente. La comprobación de fecha no es dictamen jurídico.

### Portugués — `pt-escrava-isaura-1875-pd-cc0`

- **Edición/obra:** primera edición Rio de Janeiro: B. L. Garnier / Paris: E. Belhatte, 1875.
- **Evidencia de edición y autoría:** [Brasiliana Digital / USP](https://digital.bbm.usp.br/handle/bbm/7584), que cataloga el libro de Bernardo Guimarães (1825–1884), editor Garnier/Belhatte y fecha 1875; [Project Gutenberg eBook #74475](https://www.gutenberg.org/ebooks/74475) identifica la publicación original y el archivo deriva de imágenes compartidas por Brasiliana.
- **Calidad:** la ficha upstream declara que las abreviaturas impresas en superíndice se aplanan, se omiten las notas del transcriptor, se promueven las líneas de capítulo a encabezados y se quita el índice de portada duplicado. No esconder estas transformaciones; no usar como gold.

### Italiano — `it-pinocchio-bemporad-1902-pd-cc0`

- **Edición transcrita:** R. Bemporad & Figlio, Firenze, 1902; el archivo se identifica como texto de esa edición, no como la edición crítica moderna de 1983.
- **Evidencia:** [archivo escaneado de Wikisource](https://it.wikisource.org/wiki/File:Le_avventure_di_Pinocchio.djvu), [registro editorial y cotejo con scan](https://libridominiopubblico.it/fonti/) y [Treccani — Carlo Lorenzini](https://www.treccani.it/enciclopedia/carlo-lorenzini/), que indica fallecimiento en 1890 y publicación en volumen en 1883.
- **Calidad:** las ilustraciones de Carlo Chiostri y los marcadores de sus leyendas se excluyen del texto. No se han importado imágenes.

### Checo — `cs-babicka-1924-pd-cc0`

- **Edición transcrita:** séptima impresión, Praha: Česká grafická unie, 1924; primera publicación de la obra en 1855.
- **Evidencia:** [Wikisource checo](https://cs.wikisource.org/wiki/Babi%C4%8Dka) declara la edición de 1924; [Memorial of National Literature — autoridad de Božena Němcová](https://arl.pamatniknarodnihopisemnictvi.cz/arl-pnp/cs/detail-pnp_us_auth-0000416-Nemcova-Bozena-18201862/) registra 1820–1862.
- **Calidad:** la página también señala que la hoja introductoria procede de una edición de 1913 y separa los tres párrafos iniciales como sección propia; se conserva esa advertencia como contexto de cotejo.

### Ucraniano — `uk-kobzar-1840-pd-cc0`

- **Edición transcrita:** primera edición, Sankt Petersburg: E. Fisher, 1840; colección de ocho poemas.
- **Evidencia:** [Library of Congress](https://www.loc.gov/item/2021666579/) cataloga el primer ejemplar, su contenido ucraniano y a Shevchenko (1814–1861); [British Library Archives](https://searcharchives.bl.uk/catalog/040-002753432) registra una reproducción facsimilar de esa primera edición.
- **Calidad:** transcripción ProofreadPage respaldada por scans, ortografía histórica yaryzhka preservada, filas de puntos de censura reproducidas. No equivale a narrativa en prosa o diálogo ni certifica variantes regionales modernas.

## 2. Comprobaciones de derechos y aislamiento

- En cada obra se revisa plazo del autor conforme a la jurisdicción BR. El plazo de la obra no se confunde con CC0 de la rendición Markdown.
- Las ediciones señaladas son anteriores a 1929 y se describen individualmente en el manifiesto fijado; no se reutiliza la etiqueta global del repositorio como única evidencia.
- No se incluyen ilustraciones, traducciones modernas, aparato editorial posterior ni archivos facsimilares en Git.
- Los originales solo se adquieren en workspaces privados separados del runner para la prueba DATA-163. No se permite DATA-30, entrenamiento, producto, runtime, gold, redistribución ni publicación de los textos.
- Cada ejecución exigirá SHA-256, frontmatter/manifiesto exacto, escritura esperada y auditoría agregada. Un test técnico PASS no significa revisión lingüística nativa.

## 3. Fixtures y pruebas

- Se añaden cuerpos sintéticos originales en portugués, italiano, checo y ucraniano; los textos reales del corpus no se copian a fixtures.
- Las pruebas positivas de Unicode verifican las cuatro escrituras latinas y cirílicas en el test unitario.
- La matriz de adquisición recorre automáticamente cada sampleId aprobado y comprueba hash, derechos, documento completo, privacidad y exclusión de DATA-30.
- El workflow privado realiza cuatro etapas nuevas en workspaces independientes, publica solo informes agregados y limpia cada directorio al final.

## 4. Próximos pasos

1. **P1:** ejecutar build y 30/30 pruebas unitarias de DATA-163 (26 previas más cuatro nuevos tests de adquisición, sin incrementar el número de tests genéricos de escritura).
2. **P1:** completar las cuatro adquisiciones privadas y revisar sus informes por separado: SHA-256, warnings, `languageFit`, tamaño, integridad y `coverageStatus`.
3. **P1:** revisar manualmente las señales mixtas ya detectadas en tamil, español y bengalí; revisar también las nuevas muestras sin asumir que un warning bajo equivale a calidad nativa.
4. **P2:** buscar más fuentes para alemán, neerlandés, sueco, griego, hebreo y otras bases con candidatas no bloqueadas.
5. **P2:** localizar fuentes independientes para indonesio, rumano y danés, ausentes en el manifiesto previamente inspeccionado.
6. **P2:** mantener separadas las medidas de prosa, poesía, diálogo y variantes regionales; no afirmar cobertura narrativa por la sola presencia de poemas.

**Estado:** propuesta en rama; el workflow y las pruebas deben completar antes de contar estos cuatro idiomas como adquiridos.


## DATA-173 — resultados de ejecución real de diez muestras (4 de diciembre de 2026)

**Workflow:** [DATA-163 #47439732690](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439732690) · **commit ejecutado:** `20397b0b949132380bbbfedfa7deb1dde67b968a`.

- Resultado: **success**, todos los pasos completados. Build de Área 2 PASS; suite DATA-163 **30/30 PASS**; diez adquisiciones aisladas PASS; resumen agregado PASS; limpieza de los diez workspaces temporales PASS.
- Las diez fuentes verificaron SHA-256. Las auditorías individuales reportaron `auditStatus=passed`, un documento completo, cero documentos parciales y `coverageStatus=incomplete` (cada ejecución contiene un recurso/base, no toda la matriz).
- Cobertura representada: **10/30 bases y 10/97 tags** (ta, es, en, fr, bn, pl, pt, it, cs, uk). Ucraniano es poesía; no equivale a prosa ni diálogo.

| Base | Muestra | Bytes de fuente | Code points | Warnings | Señal `language-fit-mixed` |
|---|---|---:|---:|---:|---|
| ta | `ta-arignan-cc0` | 242.149 | 90.253 | 33 | sí |
| es | `es-tomochic-1911-pd-cc0` | 398.336 | 387.660 | 54 | sí |
| en | `en-leaves-grass-1855-pd-cc0` | 169.479 | 169.137 | 26 | no observada |
| fr | `fr-candide-beuchot-1829-pd-cc0` | 207.502 | 198.439 | 27 | no observada |
| bn | `bn-kapalkundala-1870-pd-cc0` | 403.287 | 151.920 | 32 | sí |
| pl | `pl-pan-tadeusz-1834-pd-cc0` | 89.700 | 83.181 | 26 | no observada |
| pt | `pt-escrava-isaura-1875-pd-cc0` | 319.501 | 313.237 | 54 | sí |
| it | `it-pinocchio-bemporad-1902-pd-cc0` | 246.628 | 240.304 | 26 | no observada |
| cs | `cs-babicka-1924-pd-cc0` | 477.114 | 424.530 | 52 | no observada |
| uk | `uk-kobzar-1840-pd-cc0` | 61.382 | 35.737 | 27 | sí |
| **Total** | **10** | **2.615.078** | **2.094.398** | **357** | **5 para revisar** |

Los estados de mezcla son señales del analizador, no veredictos de idioma. Tamil, español, bengalí, portugués y ucraniano deben quedar abiertos para revisión. La falta de la señal en las otras cinco muestras no certifica calidad nativa. Ninguna se convierte en gold.

### Privacidad y gates

En los diez informes: `sourceTextIncluded=false`, `trainingUse=false`, `goldUse=false`, `redistribution=false` y `data30Admission=false`. La limpieza de los diez workspaces terminó success. Los textos externos continúan fuera de DATA-30, runtime, producto, entrenamiento, gold y distribución. Los tres gates no cambian; `COMPRENSIÓN-30` sigue BLOCKED.

### Fixtures

Los cuatro cuerpos sintéticos añadidos para pt/it/cs/uk se compactaron con `.repeat(180)`, manteniendo la cobertura de escritura y reduciendo el archivo de pruebas de 121.950 a 9.376 bytes. DATA-174 añade un undécimo candidato noruego; su adquisición está pendiente.


## DATA-174 — ejecución noruega verificada (4 de diciembre de 2026)

[Workflow #47440264745](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47440264745): success; build Área 2 y suite 31/31 PASS; el noruego `no-markens-grode-1917-pd-cc0` se adquirió y auditó en workspace efímero, con hash SHA-256 y evidencia CC0 verificados, resumen agregado y limpieza PASS. Métricas: 653.238 bytes, 643.966 code points, 78 advertencias, `auditStatus=passed`, `coverageStatus=incomplete`; sin alerta automática `language-fit-mixed` (esto no certifica calidad nativa). Detalle: [DATA-174](DATA_174_NORWEGIAN_HUMAN_PD_CC0_SOURCE.md).

**Cobertura acumulada:** once bases de treinta y once tags de noventa y siete (ta/es/en/fr/bn/pl/pt/it/cs/uk/no). Total de los once informes: 3.268.316 bytes de fuentes, 2.738.364 code points y 435 advertencias. Cinco señales mixtas ta/es/bn/pt/uk siguen abiertas. Ningún material externo se incorpora a DATA-30/gold/producto/runtime/entrenamiento/distribución.


## DATA-175 — siguiente fuente sueca en allowlist

Se registra `sv-bannlyst-1918-pd-cc0`, novela sueca de Selma Lagerlöf, primera edición Albert Bonniers, Stockholm, 1918. La ficha Litteraturbanken identifica la edición, da CC0 para su propia e-text y su estudio bibliográfico documenta la primera edición; el archivo upstream preserva dos líneas del imprint que DATA-163 verificará directamente contra el fichero. La autora falleció en 1940; el plazo BR terminó en 2010. La revisión, los controles y los límites están en [DATA-175](DATA_175_SWEDISH_HUMAN_PD_CC0_SOURCE.md). El recurso aún está pendiente de adquisición.


## DATA-175 — adquisición sueca y acumulado de doce bases

[Workflow #47440935071](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47440935071): success, build Área 2 y suite 33/33 PASS; doce adquisiciones separadas, SHA-256/CC0, informes agregados y limpieza de workspaces PASS. La fuente sueca obtuvo 442.823 bytes, 420.321 code points, 52 warnings, `auditStatus=passed` y sin señal automática `language-fit-mixed`. El adaptador verificó las dos frases del imprint en los bytes de la fuente antes de extraer. Ficha: [DATA-175](DATA_175_SWEDISH_HUMAN_PD_CC0_SOURCE.md).

Cobertura acumulada: **12/30 bases**, 12/97 tags; **3.711.139 bytes**, **3.158.685 code points**, **487 warnings**. Cinco señales mixtas anteriores (ta/es/bn/pt/uk) siguen abiertas. Ninguna de las muestras se vuelve gold.
