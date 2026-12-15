# DATA-30 — revisión de derechos y adquisición privada ELTeC-Rom

## Resultado de la revisión de cabeceras TEI

Se inspeccionaron transitoriamente las cabeceras de ocho XML fijados al commit de `v0.9.0`. No se guardó el texto completo en el repositorio ni en el staging de entrenamiento. La licencia de marcado observada es CC BY 4.0.

| Archivo | Autor / muerte | Fuente editorial | Decisión |
|---|---|---|---|
| ROM045 | Nicolae Filimon, 1865 | Impreso 1942, Scrisul românesc; edición al cuidado de Nicolae Cartojan (fallecido 1944); primera edición 1863 | Aprobado para adquisición privada |
| ROM044 | Alexandru Pelimon, 1881 | Primera edición 1873, Tipographia Naționale | Aprobado para adquisición privada |
| ROM036 | Eugenia Ianculescu-de Reus, 1938 | Primera edición 1902, Tipografia Speranța | Aprobado para adquisición privada; discrepancia de un año en nacimiento, no en fallecimiento |
| ROM004 | Bucura Dumbravă, 1926 | Primera edición 1908; fuente digital 1919, Editura Librăriei Școalelor C. Sfetea | Aprobado para adquisición privada |
| ROM073 | Ioan Slavici, 1925 | Impreso y primera edición 1920, Editura Librăriei SOCEC | Aprobado para adquisición privada; la fecha se obtuvo del encabezado TEI aunque faltaba en el TSV |
| ROM067 | Bogdan Petriceicu Hasdeu, 1907 | El encabezado no identifica fecha ni edición impresa | Retenido |
| ROM003 | Mihai Eminescu, 1889 | El encabezado identifica una edición impresa de 1977 | Retenido |
| ROM063 | Alexandru Antemireanu, 1910 | Reimpresión 1937; capa editorial no identificada | Retenido |

Además, ROM047 (Spiru Prasin) permanece retenido: el TSV lista 1864–1904, pero una referencia biográfica independiente difiere en el año de nacimiento y no corrobora la muerte en 1904.

## Decisión

**Cinco obras** quedan autorizadas sólo para adquisición privada, fijadas por commit, ruta, Git blob SHA-1 y bytes. Las cinco siguen con `trainingAuthorized=false`. La revisión usa evidencia biográfica, edición histórica, el plazo brasileño de 70 años y la licencia CC BY 4.0 del marcado. No es una certificación jurídica ni revisión humana independiente.

El texto completo de ocho XML fue recuperado transitoriamente para revisar cabeceras; no se guardó en el repositorio ni en staging de entrenamiento. No se añadió a DATA-30 ni se usó en el baseline neuronal.

## Auditoría reproducible

Comando: `npm --prefix 2 run audit:eltec-rom-rights-reviewed`
