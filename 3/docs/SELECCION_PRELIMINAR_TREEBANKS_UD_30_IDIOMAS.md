# Selección preliminar de treebanks UD para auditoría de 30 idiomas

**Fecha:** 2026-11-30  
**Propósito:** pasar del catálogo general a una lista de candidatos concretos por idioma.  
**Estado global:** selección preliminar; ninguna licencia ni texto fuente se considera aprobado. No se descargaron archivos de corpus.

## 1. Criterio

Se eligió un treebank nombrado en la columna oficial “Treebanks in UD 2.19” para cada idioma objetivo. La selección prioriza una opción reconocible y un punto de partida por idioma, no necesariamente la mejor colección ni una fuente adecuada para literatura. La lista oficial también incluye alternativas que pueden resultar mejores tras examinar tamaño, género, variante, continuidad y derechos.

El catálogo oficial advierte que estar en la lista de lenguas no garantiza un treebank en el release; por ello se exige nombre concreto en la columna de treebanks 2.19. La página también indica el script principal de cada lengua. Fuente: https://universaldependencies.org/languages.html

## 2. Matriz de candidatos por idioma

| Código | Idioma objetivo | Treebank candidato UD 2.19 | Repositorio oficial candidato | Riesgo/validación específica | Estado licencia/texto |
|---|---|---|---|---|---|
| en | Inglés | EWT | https://github.com/UniversalDependencies/UD_English-EWT | inglés web; evaluar documentos completos | Pendiente |
| zh | Chino mandarín | GSD | https://github.com/UniversalDependencies/UD_Chinese-GSD | confirmar mandarín, script y excluir Cantonese/Yue | Pendiente |
| es | Español | AnCora | https://github.com/UniversalDependencies/UD_Spanish-AnCora | español periodístico y anotado; comprobar continuidad | Pendiente |
| fr | Francés | GSD | https://github.com/UniversalDependencies/UD_French-GSD | confirmar francés moderno y derechos del texto fuente | Pendiente |
| de | Alemán | GSD | https://github.com/UniversalDependencies/UD_German-GSD | confirmar fuente original y continuidad | Pendiente |
| ru | Ruso | SynTagRus | https://github.com/UniversalDependencies/UD_Russian-SynTagRus | revisar derechos, dominio y disponibilidad de texto completo | Pendiente |
| ja | Japonés | GSD | https://github.com/UniversalDependencies/UD_Japanese-GSD | validar mezcla de scripts y derechos de fuente | Pendiente |
| pt | Portugués | Bosque | https://github.com/UniversalDependencies/UD_Portuguese-Bosque | no mezclar pt-BR/pt-PT; identificar variedad | Pendiente |
| it | Italiano | ISDT | https://github.com/UniversalDependencies/UD_Italian-ISDT | validar género y derechos del texto | Pendiente |
| ar | Árabe | PADT | https://github.com/UniversalDependencies/UD_Arabic-PADT | árabe estándar; complementar dialectos por separado | Pendiente |
| ko | Coreano | GSD | https://github.com/UniversalDependencies/UD_Korean-GSD | validar Hangul, registro y fuente | Pendiente |
| nl | Neerlandés | Alpino | https://github.com/UniversalDependencies/UD_Dutch-Alpino | validar procedencia y variedad | Pendiente |
| hi | Hindi | HDTB | https://github.com/UniversalDependencies/UD_Hindi-HDTB | Devanagari; separar hindi nativo de aprendices | Pendiente |
| bn | Bengalí | BRU | https://github.com/UniversalDependencies/UD_Bengali-BRU | confirmar procedencia/región Bangladesh o India | Pendiente |
| ur | Urdu | UDTB | https://github.com/UniversalDependencies/UD_Urdu-UDTB | verificar escritura Nastaliq y texto original | Pendiente |
| tr | Turco | IMST | https://github.com/UniversalDependencies/UD_Turkish-IMST | excluir turco otomano y verificar fuente | Pendiente |
| pl | Polaco | PDB | https://github.com/UniversalDependencies/UD_Polish-PDB | verificar texto fuente y licencia | Pendiente |
| sv | Sueco | Talbanken | https://github.com/UniversalDependencies/UD_Swedish-Talbanken | distinguir sueco de Suecia y Finlandia | Pendiente |
| fa | Persa | PerDT | https://github.com/UniversalDependencies/UD_Persian-PerDT | separar persa/dari/tayiko; verificar script | Pendiente |
| id | Indonesio | GSD | https://github.com/UniversalDependencies/UD_Indonesian-GSD | distinguir indonesio de javanés y otras lenguas | Pendiente |
| vi | Vietnamita | VTB | https://github.com/UniversalDependencies/UD_Vietnamese-VTB | verificar región, género y derechos | Pendiente |
| el | Griego | GUD | https://github.com/UniversalDependencies/UD_Greek-GUD | confirmar que es griego moderno y no dialecto/antiguo | Pendiente |
| he | Hebreo | HTB | https://github.com/UniversalDependencies/UD_Hebrew-HTB | hebreo moderno; excluir antiguo | Pendiente |
| uk | Ucraniano | IU | https://github.com/UniversalDependencies/UD_Ukrainian-IU | verificar idioma original y evitar mezcla | Pendiente |
| ro | Rumano | RRT | https://github.com/UniversalDependencies/UD_Romanian-RRT | verificar rumano estándar y textos originales | Pendiente |
| cs | Checo | CAC | https://github.com/UniversalDependencies/UD_Czech-CAC | validar continuidad y licencia | Pendiente |
| th | Tailandés | TUD | https://github.com/UniversalDependencies/UD_Thai-TUD | revisar segmentación y fuente de textos | Pendiente |
| da | Danés | DDT | https://github.com/UniversalDependencies/UD_Danish-DDT | danés moderno y procedencia | Pendiente |
| no | Noruego | Bokmaal | https://github.com/UniversalDependencies/UD_Norwegian-Bokmaal | Bokmål; Nynorsk debe mantenerse separado | Pendiente |
| ta | Tamil | TTB | https://github.com/UniversalDependencies/UD_Tamil-TTB | tamil escrito; confirmar región y género | Pendiente |

**Interpretación del estado:** “Pendiente” significa que aún no se ha inspeccionado el README/License.txt del repositorio exacto ni se han comprobado los derechos del texto subyacente. La URL del repositorio es una referencia de localización, no confirmación de existencia/versión/descarga. Si el repositorio o nombre difiere, corregirlo a partir del enlace oficial de la página UD; no crear aliases ni asumir que el treebank tiene el mismo nombre que el repositorio.

## 3. Reglas de selección y exclusión

1. No aceptar automáticamente Parallel UD (PUD): son muestras paralelas y no representan producción originalmente escrita en cada idioma.
2. No equiparar idioma con variante: zh debe distinguir mandarín y Yue/Cantonese; ar debe distinguir MSA y dialectos; no separa Bokmål/Nynorsk; pt separa Brasil/Portugal; fa distingue persa/dari/tayiko.
3. No equiparar licencia de anotaciones con licencia de los textos fuente. La documentación UD dice que las licencias varían por treebank, y que algunos GSD declaran cubrir solo anotaciones mientras los textos subyacentes siguen perteneciendo a sus titulares.
4. No aceptar muestras de oraciones barajadas para tareas de continuidad, trama, voz o correferencia de largo alcance.
5. No usar recursos con NC si la finalidad prevista es comercial. No usar ND ni licencias incompatibles sin autorización expresa.
6. Un treebank sintáctico puede servir como referencia lingüística acotada, pero no sustituye corpus narrativos completos, diálogo, poesía y no ficción.
7. Para paquetes funcionales propios, el intake de Área 1 exige datos creados por el equipo o encargados con derechos a favor del proyecto. UD externo no rellena esos paquetes.
8. No descargar el release completo por su licencia mixta. Auditar el repositorio exacto y solo después valorar una descarga aislada para evaluación.

## 4. Secuencia de auditoría por candidato

Para cada uno de los 30 repositorios:
- confirmar que existe y que corresponde a UD 2.19;
- recuperar README.md y LICENSE.txt;
- extraer la línea License: y citar la versión exacta de licencia;
- identificar si la licencia cubre anotaciones, palabras, o ambos;
- identificar fuente textual, propietario/titular, país, género, periodo y método de muestreo;
- confirmar original vs traducción/paralelo y variante/script;
- comprobar si se distribuyen documentos completos o frases aisladas/barajadas;
- registrar tamaño por split y particiones a nivel de documento;
- decidir external-evaluation-eligible, blocked-rights, blocked-provenance, unsuitable-for-long-context o rejected;
- solo descargar tras aprobación del uso concreto y registrar URL, fecha, versión, bytes y SHA-256 de cada archivo original.

## 5. Corrección de la auditoría de catálogo anterior

La ficha CLARIN de UD 2.19 enumera muchos idiomas, pero la evidencia decisiva para disponibilidad de treebank por release es la columna “Treebanks in UD 2.19” de la página oficial de idiomas. Esta matriz selecciona un nombre de treebank por cada código objetivo; no debe resumirse como “30 corpus aprobados”. El número correcto es: **30 candidatos nominales seleccionados; 0 treebanks aprobados; 0 descargas; 0 corpus propios acreditados.**

## 6. Referencias

- UD Languages (columna de treebanks del release 2.19): https://universaldependencies.org/languages.html
- Descarga UD 2.19 (402 treebanks/226 lenguas, 15-11-2026): https://universaldependencies.org/download.html
- Política oficial de licencias: https://universaldependencies.org/contributing/licensing.html
- Paquete propio de Área 1 e intake: 1/docs/OWN_LANGUAGE_RESOURCE_INTAKE.md
- Contrato de evidencia Área 1 → Área 3: 3/docs/PUENTE_EVIDENCIA_CORPUS_AREA1_A_AREA3.md
