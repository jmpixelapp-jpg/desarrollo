# Observador combinado de superficie 0.4.0

Seis capas de adquisición literal sobre el mismo snapshot, con identidad de documento/revisión y offsets UTF-16: (1) puntos de código/escritura/categoría/dirección aproximada, (2) grafemas, (3) estructura de líneas/párrafos/candidatos de segmento, (4) unidades ortográficas y candidatos léxicos/silábicos, (5) spans/delimitadores de cita, (6) secuencias numéricas literales.

DATA-09 agrega numericSequences mediante observeNarrativeNumericSequences. Reconoce ocho bloques decimales explícitos y separadores internos conservadores, conserva sistemas mezclados y no convierte valores. maxNumericCandidates: 100.000 por defecto, 250.000 máximo. El agotamiento se propaga al estado global partial y al offset pendiente mínimo.

No se detecta idioma/variante. Los rangos de escritura, grafemas, léxico CJK/Thai, citas y dígitos son subconjuntos versionados, no Unicode completo ni cobertura lingüística completa. La API directa no se convierte por ello en etapa DAG ni cambia contrato entre áreas.

La suite de integración usa fixtures sintéticas. Typecheck/build/CI finalizaron en success: [Área 2→3 #46562843172](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562843172) y [global #46562842963](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562842963). No se midió corpus gold auténtico. G-DATA-30 0/30; G-EXTRACT-30 0/30; Fase 2 BLOQUEADA.
