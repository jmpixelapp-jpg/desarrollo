# DATA-30 — Entrenamiento con narrativas originales DATA-95 y DATA-105

Fecha: 18-12-2026. Alcance: exclusivamente carpeta 2.

Se conectan DATA-95 (97 microhistorias) y DATA-105 (97 relatos de historia oral): 194 documentos, 30 idiomas y 97 tags. Son escritos originales asistidos por IA, no gold y no certificados como humanos.

El cargador valida directamente los JSONL: identidad, cobertura exacta, procedencia, estructura de párrafos, normalización NFC, géneros base y regionales, y ausencia de duplicados. No depende del paquete opcional de observación que requiere artefactos compilados. Solo promueve documentos de development a train. No modifica el corpus principal de 1.940 documentos ni los conjuntos de validación y prueba.

El informe distingue ambas fuentes y registra consumo real por MLP y Transformer. La integración solo se considera efectiva cuando ambos optimizadores muestran muestras positivas de cada fuente. No se interpreta la predicción del siguiente token como comprensión narrativa.
