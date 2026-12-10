# COMPRENSIÓN-30 — aislamiento de particiones por obra con SHA-256

**Cambio:** 2026-12-10  
**Rama:** `fix/comprension30-sha256-work-isolation-20261210`  
**Base:** `comprension30/hard-mining-area3-2026-12-10`

## Hallazgo

El motor secuencial persistía `trainingWorkHashes` usando FNV-1a de 32 bits. La evaluación comparaba las huellas de las obras de calibración/test contra ese inventario para impedir que una misma obra apareciera en particiones distintas. Un hash corto tiene un espacio de colisiones insuficiente a medida que crece el corpus; una colisión puede hacer que la comparación de identidad de obra deje de ser fiable y debilite la barrera anti-fuga.

## Corrección

- Sustituye la huella de obra por SHA-256 con namespace de dominio `comprension30-sequence-work\0`.
- Conserva el identificador de obra original fuera del artefacto: solo se persiste la huella.
- Incrementa la versión del artefacto secuencial de `0.5.0` a `0.5.1` para no interpretar checkpoints antiguos con el nuevo contrato de huellas.
- Añade una regresión que exige huellas hexadecimales de 64 caracteres, unicidad y cardinalidad consistente con las obras de entrenamiento.

## Límites y validación

Esta corrección refuerza la separación train/calibration/test; no mejora por sí misma recall ni comprensión narrativa. La prueba añadida está pendiente de ejecución en CI sobre esta rama. No se ejecutó entrenamiento con corpus externo ni se incorporaron datos. Los 29 archivos históricos en cuarentena permanecen intactos.
