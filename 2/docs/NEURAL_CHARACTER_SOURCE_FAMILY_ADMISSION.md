# Admisión de familias de fuente para el modelo autoregresivo de caracteres

**Corte:** 2026-12-12

El clasificador no debe inferir que un corpus es original y entrenable por el mero hecho de usar un identificador con prefijo `AREA2-`.

La revisión de los registros versionados del repositorio identificó los datasets DATA-30, DATA-92 a DATA-107, DATA-110, DATA-115 y DATA-136 como escritos originales asistidos por IA, con `humanAuthored=false`, `goldStatus=not-gold` y `productIntakeEligible=false`. Estos materiales quedan fuera del entrenamiento/evaluación que pretenda demostrar comprensión narrativa auténtica.

Por ese motivo, `PROJECT_ORIGINAL_TRAINING_SOURCE_IDS` permanece vacío. Un ID solo puede añadirse tras verificar su registry, autoría, finalidad y admisión de producto. No se acepta un prefijo genérico ni un ID ausente.

Los IDs externos se mantienen en una allowlist separada y continúan sujetos a la política por release, licencia, procedencia y finalidad. La allowlist no sustituye los gates por documento/obra.

Los fixtures de software existentes usan un ID `synthetic-test:<family>` y requieren `allowSyntheticTestData=true` explícito. Se mantienen marcados como sintéticos incluso en los informes de pruebas; no se contabilizan como datos originales o externos autorizados. El flag se usa exclusivamente en pruebas y debe permanecer ausente del entrenamiento de producto.

El modelo valida cada `sourceId` antes de ajustar parámetros. Los IDs ausentes, no admitidos o sintéticos sin flag explícito deben fallar antes de comenzar el entrenamiento.
