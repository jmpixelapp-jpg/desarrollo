# Inventario acumulado de escritos originales — 30 idiomas / 97 tags

**Corte:** 3 de diciembre de 2026. **Responsable:** Área 2. **Estado:** DATA-107 integrada en `main`; DATA-115 propuesta con 27 escritos no CJK integrados y 3 CJK en staging separado.

## Resultado acumulado

El inventario de esta rama contiene **3.016 escritos originales únicos del proyecto** entre DATA-30 y sus suplementos versionados DATA-92 a DATA-105, DATA-107 y DATA-115. DATA-106 permanece en una PR no integrada y no se suma aquí. El inventario principal DATA-30 permanece separado en 1.940 documentos; los 1.076 documentos suplementarios tampoco se fusionan ni alteran gates.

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
| DATA-115 | 27 | uno por idioma base no CJK; 3 CJK permanecen en staging y no se cuentan |
| **Total** | **3.016** | **30 idiomas / 97 tags catalogados** |

## Recuento por tipo de tag

| Clase | Tags | Escritos por tag | Total |
|---|---:|---:|---:|
| Base no CJK | 27 | 33 | 891 |
| Base CJK (zh, ja, th) | 3 | 35 | 105 |
| Regional no CJK | 57 | 30 | 1.710 |
| Regional CJK | 10 | 31 | 310 |
| **Total** | **97** | **30–35** | **3.016** |

## Aporte DATA-107

DATA-107 añade 30 notas originales de infraestructura hídrica, una por cada idioma base. El preflight de contenido confirma 30 textos únicos, 30 IDs de documento y fuente, tres párrafos en cada texto, mínimo de 223 puntos de código por documento y 19.834 puntos de código acumulados. CI confirma 30/30 adquisiciones completas, 0 parciales, deduplicación frente a 2.959 documentos anteriores y 0 discrepancias de escritura/dirección. Métricas posteriores: 18.906 grafemas, 6.661 unidades y 656 grafemas no resueltos (zh 163, ja 172, th 321).

Los tres nuevos documentos CJK (zh, ja, th) se añaden al minero de secuencias residuales con partición documental. El minero mantiene la política de no insertar candidatos automáticamente y exige revisión manual.

## Alcance y límites

- Los textos enumerados son escritos originales del proyecto asistidos por IA; no son escritura humana certificada, corpus gold ni revisión nativa.
- DATA-107 y los 27 documentos integrados de DATA-115 cubren solo tags base; no aumentan el recuento de variantes regionales. Los otros 3 documentos de DATA-115 (zh/ja/th) siguen en staging separado y no se suman al inventario hasta coordinar minero, holdout y auditoría.
- Los tags regionales siguen siendo objetivos de adquisición; el volumen de muestras no certifica naturalidad dialectal.
- Cada suplemento mantiene archivos, registro y preparador independientes; la deduplicación se ejecuta frente a los lotes previos cuando el preparador pasa.
- La adquisición técnica completa prueba el recorrido por `acquireSourceText`; no demuestra comprensión semántica ni naturalidad regional.
- Tatoeba y cualquier otra fuente externa de entrenamiento se mantienen fuera del inventario de escritos propios.
- DATA-30 principal sigue en 1.940. Ningún gate cambia ni se inicia interpretación narrativa por este resumen.

Informe JSON: `reports/owned-written-corpus-inventory-2026-12-03.json`. CI Área 2→3 #47081647060 e integración transversal #47081647017: ambos `success` en HEAD `bb12bc43d602ba702c54e189e2726a7ee265fad0`. DATA-107 está integrada en `main` mediante PR #100 (merge commit `6317569c9e2dd56da1946b52e31d6c7cf7594dff`). DATA-115 se incorpora en PR #263; el conteo de 3.016 corresponde al estado propuesto de esa rama, sujeto a CI y fusión. Los 3 CJK en staging no se incluyen.
