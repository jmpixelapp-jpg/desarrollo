# Inventario acumulado de escritos originales — 30 idiomas / 97 tags

**Corte:** 3 de diciembre de 2026. **Responsable:** Área 2. **Rama de trabajo:** DATA-133 en revisión.

## Resultado acumulado

El inventario de esta rama contiene **3.086 escritos originales únicos del proyecto** entre DATA-30 y sus suplementos DATA-92 a DATA-107 y DATA-133. DATA-106 permanece en una PR no integrada y no se suma aquí. El inventario principal DATA-30 permanece separado en 1.940 documentos; los 1.146 documentos suplementarios tampoco se fusionan ni alteran gates.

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
| DATA-133 | 97 | uno por tag objetivo: 30 base + 67 regionales |
| **Total** | **3.086** | **30 idiomas / 97 tags catalogados** |

## Recuento por tipo de tag

| Clase | Tags | Escritos por tag | Total |
|---|---:|---:|---:|
| Base no CJK | 27 | 33 | 891 |
| Base CJK (zh, ja, th) | 3 | 36 | 108 |
| Regional no CJK | 57 | 31 | 1.767 |
| Regional CJK | 10 | 32 | 320 |
| **Total** | **97** | **31–36** | **3.086** |

## Aporte DATA-107

DATA-107 añade 30 notas originales de infraestructura hídrica, una por cada idioma base. El preflight de contenido confirma 30 textos únicos, 30 IDs de documento y fuente, tres párrafos en cada texto, mínimo de 223 puntos de código por documento y 19.834 puntos de código acumulados. CI confirma 30/30 adquisiciones completas, 0 parciales, deduplicación frente a 2.959 documentos anteriores y 0 discrepancias de escritura/dirección. Métricas posteriores: 18.906 grafemas, 6.661 unidades y 656 grafemas no resueltos (zh 163, ja 172, th 321).

Los tres nuevos documentos CJK (zh, ja, th) se añaden al minero de secuencias residuales con partición documental. El minero mantiene la política de no insertar candidatos automáticamente y exige revisión manual.

## Alcance y límites

- Los textos enumerados son escritos originales del proyecto asistidos por IA; no son escritura humana certificada, corpus gold ni revisión nativa.
- DATA-107 cubre solo tags base; DATA-133 añade un documento por los 97 tags y no modifica el inventario principal DATA-30.
- Los tags regionales siguen siendo objetivos de adquisición; el volumen de muestras no certifica naturalidad dialectal.
- Cada suplemento mantiene archivos, registro y preparador independientes; la deduplicación se ejecuta frente a los lotes previos cuando el preparador pasa.
- La adquisición técnica completa prueba el recorrido por `acquireSourceText`; no demuestra comprensión semántica ni naturalidad regional.
- Tatoeba y cualquier otra fuente externa de entrenamiento se mantienen fuera del inventario de escritos propios.
- DATA-30 principal sigue en 1.940. Ningún gate cambia ni se inicia interpretación narrativa por este resumen.

Informe JSON: `reports/owned-written-corpus-inventory-2026-12-03.json`. CI Área 2→3 #47081647060 e integración transversal #47081647017: ambos `success` en HEAD `bb12bc43d602ba702c54e189e2726a7ee265fad0`. DATA-133 está en una rama de trabajo; no sumar sus 97 documentos al inventario de `main` hasta integrar su PR y ejecutar el CI del HEAD exacto.
