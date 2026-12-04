# Inventario acumulado de escritos originales — 30 idiomas / 97 tags

**Corte:** 3 de diciembre de 2026. **Responsable:** Área 2. **Estado:** DATA-107, DATA-110, DATA-115 (27 escritos no CJK) y DATA-136 restauración integradas en `main`; 3 CJK DATA-115 permanecen en staging separado.

## Resultado acumulado

El inventario contiene **3.076 escritos originales únicos del proyecto** entre DATA-30 y los suplementos DATA-92 a DATA-105, DATA-107, DATA-110, DATA-115 (27 no CJK) y DATA-136 restauración. DATA-106 permanece fuera de `main` y no se suma. DATA-30 permanece separado en 1.940 documentos; los 1.136 suplementos no se fusionan al núcleo ni alteran gates.

| Fuente | Escritos | Cobertura |
|---|---:|---|
| DATA-30 principal | 1.940 | 20 por tag × 97 tags |
| DATA-92 a DATA-99 | 776 | ocho lotes de 97, uno por tag |
| DATA-100 | 30 | uno por idioma base |
| DATA-101 | 9 | tres por idioma CJK base: zh, ja, th |
| DATA-102 | 10 | ocho tags zh, ja-JP y th-TH |
| DATA-103 | 30 | uno por idioma base |
| DATA-104 | 67 | uno por tag regional no base |
| DATA-105 | 97 | uno por tag objetivo: 30 base + 67 regionales |
| DATA-107 | 30 | uno por idioma/tag base; sin variante regional |
| DATA-110 | 30 | uno por idioma base; incluye zh/ja/th y entra al minero CJK |
| DATA-115 | 27 | uno por idioma base no CJK; tres CJK permanecen en staging y no se cuentan |
| DATA-136 restauración | 30 | uno por idioma base; incluye zh/ja/th y entra al minero CJK |
| **Total** | **3.076** | **30 idiomas / 97 tags catalogados** |

## Recuento por tipo de tag

| Clase | Tags | Escritos por tag | Total |
|---|---:|---:|---:|
| Base no CJK | 27 | 35 | 945 |
| Base CJK (zh, ja, th) | 3 | 37 | 111 |
| Regional no CJK | 57 | 30 | 1.710 |
| Regional CJK | 10 | 31 | 310 |
| **Total** | **97** | **30–37** | **3.076** |

## Aporte DATA-107

DATA-107 añade 30 notas originales de infraestructura hídrica, una por cada idioma base. El preflight de contenido confirma 30 textos únicos, 30 IDs de documento y fuente, tres párrafos en cada texto, mínimo de 223 puntos de código por documento y 19.834 puntos de código acumulados. CI confirma 30/30 adquisiciones completas, 0 parciales, deduplicación frente a 2.959 documentos anteriores y 0 discrepancias de escritura/dirección. Métricas posteriores: 18.906 grafemas, 6.661 unidades y 656 grafemas no resueltos (zh 163, ja 172, th 321).

Los tres nuevos documentos CJK (zh, ja, th) se añaden al minero de secuencias residuales con partición documental. El minero mantiene la política de no insertar candidatos automáticamente y exige revisión manual.

## Alcance y límites

- Los textos enumerados son escritos originales del proyecto asistidos por IA; no son escritura humana certificada, corpus gold ni revisión nativa.
- DATA-107, DATA-110, los 27 documentos integrados de DATA-115 y DATA-136 restauración cubren tags base. DATA-110 y DATA-136 aportan tres escritos CJK cada uno al minero. Los tres CJK DATA-115 siguen en staging separado y no se suman al inventario ni al minero.
- Los tags regionales siguen siendo objetivos de adquisición; el volumen de muestras no certifica naturalidad dialectal.
- Cada suplemento mantiene archivos, registro y preparador independientes; la deduplicación se ejecuta frente a los lotes previos cuando el preparador pasa.
- La adquisición técnica completa prueba el recorrido por `acquireSourceText`; no demuestra comprensión semántica ni naturalidad regional.
- Tatoeba y cualquier otra fuente externa de entrenamiento se mantienen fuera del inventario de escritos propios.
- DATA-30 principal sigue en 1.940. Ningún gate cambia ni se inicia interpretación narrativa por este resumen.

Informe JSON: `reports/owned-written-corpus-inventory-2026-12-03.json`. CI específica y transversal de DATA-115: ambas `success` en la rama integrada; el commit de fusión es el que registra GitHub. DATA-107 está integrada en `main` mediante PR #100 (merge commit `6317569c9e2dd56da1946b52e31d6c7cf7594dff`). DATA-115 está integrada mediante PR #263; 27 escritos no CJK se cuentan y sus tres CJK en staging se excluyen. DATA-110 y DATA-136 restauración están activos en main; el total versionado es 3.076. Los 3 CJK de DATA-115 en staging no se incluyen.
