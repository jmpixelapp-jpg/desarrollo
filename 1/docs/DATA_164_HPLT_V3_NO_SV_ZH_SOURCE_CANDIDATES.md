# DATA-164 — candidatos HPLT v3 para noruego, sueco y mandarín

**Fecha de revisión:** 2026-12-03  
**Área:** 1 — Adquisición y preparación de corpus  
**Estado:** metadatos de cinco candidatos incorporados; todos bloqueados para descarga/entrenamiento hasta revisión de derechos y correspondencia lingüística.

## Motivo

El catálogo Common Voice 27.0 consultado identificó 27 coincidencias exactas de 30 idiomas base. Las tres bases sin coincidencia exacta fueron noruego (`no`), sueco (`sv`) y chino mandarín (`zh`). HPLT v3.0 ofrece entradas lingüísticas relacionadas:

| Candidato | Locale HPLT | Archivos | Bytes comprimidos | Documentos | Tokens |
|---|---|---:|---:|---:|---:|
| Noruego Bokmål | `nob_Latn` | 7 | 75.045.286.971 | 36.487.123 | 51.155.082.868 |
| Noruego Nynorsk | `nno_Latn` | 6 | 2.240.496.096 | 1.509.659 | 1.587.730.934 |
| Sueco | `swe_Latn` | 10 | 168.795.124.727 | 97.717.372 | 111.783.273.471 |
| Chino mandarín simplificado | `cmn_Hans` | 91 | 5.402.586.694.656 | 2.213.652.648 | 2.972.084.260.448 |
| Chino mandarín tradicional | `cmn_Hant` | 9 | 245.606.215.268 | 113.442.082 | 147.201.685.060 |

Las cifras son contadores del manifiesto oficial HPLT v3.0, no descargas ni registros aceptados por Motor Literario. Los tamaños son enormes, especialmente chino simplificado (aprox. 5,40 TB), por lo que no se lanza una descarga completa.

## Correspondencia lingüística

- El código base del proyecto `no` está registrado como Norwegian Bokmål (`nob`). El candidato `nob_Latn` es la correspondencia más directa; `nno_Latn` es Nynorsk y queda separado como variedad que requiere un mapeo explícito. No se combinarán ambos automáticamente.
- `swe_Latn` es Swedish en escritura latina y un candidato lingüístico para `sv`; aun así no soluciona sus derechos sobre los textos fuente.
- `cmn_Hans` y `cmn_Hant` representan mandarín en escrituras simplificada y tradicional. Se mantienen en paquetes candidatos distintos; no se asignan automáticamente a `zh-CN`, `zh-HK` o `zh-TW`, ni se fusionan sin decisión de variante/script revisada.

## Derechos y restricciones

HPLT v3.0 declara que no es propietario de los textos web extraídos. Su CC0 cubre el empaquetado, no concede ni garantiza los derechos de cada documento fuente. HPLT dispone de un procedimiento de aviso y retirada y establece que el usuario debe garantizar el cumplimiento del marco legal aplicable.

Por ello, los cinco candidatos:
- quedan en estado `blocked-...` en `source-candidate-review.json`;
- no se descargaron, importaron, auditaron ni usaron para entrenamiento;
- no aumentan la cobertura empírica ni los totales de registros;
- requieren filtros y evidencia de derechos por fuente/documento, robots/takedown, PII y calidad antes de cualquier ingesta privada.

## Metadatos oficiales

- Dataset: https://hplt-project.org/datasets/v3.0
- Manifiesto: https://data.hplt-project.org/three/sorted/manifest.json
- Mapas por locale:
  - https://data.hplt-project.org/three/sorted/nob_Latn.map
  - https://data.hplt-project.org/three/sorted/nno_Latn.map
  - https://data.hplt-project.org/three/sorted/swe_Latn.map
  - https://data.hplt-project.org/three/sorted/cmn_Hans.map
  - https://data.hplt-project.org/three/sorted/cmn_Hant.map

La existencia de los mapas solo prueba que HPLT publica metadatos de esos paquetes; no prueba permiso sobre los textos que contienen ni que los filtros del proyecto se hayan aplicado.
