> **DIRECTIVA VIGENTE — 2026-12-06:** la evaluación operativa de RUNTIME-30 la realiza el asistente mediante IA; no se exige validación humana externa. Las menciones de este documento a revisión por hablantes, adjudicación humana o gold independiente son límites/historial de evidencia, no puertas de aceptación. Seguir [RUNTIME30_AI_EVALUATION_POLICY.md](RUNTIME30_AI_EVALUATION_POLICY.md). No ampliar las fuentes autorizadas por la política de corpus.

# RUNTIME-30 — interpretación de sentidos por contexto

**Módulo:** `src/language-semantic-context.ts`  
**Integración:** `processLanguageDocument(input)` → perfiles de significado contextual  
**Contrato de salida:** 1.0.0 · **Motor:** 0.3.0  
**Estado:** desambiguación conservadora de sentidos declarados; no es comprensión semántica abierta.

## Entrada y admisión

El motor recibe un bloque/oración, offset UTF-16 absoluto y una colección cargada por `loadApprovedLanguageSemanticContextFromPackage`. El paquete debe ser de origen propio, declarar la variante BCP-47 exacta, tener revisión aprobada y superar las comprobaciones de UTF-8, longitud y SHA-256 de los bytes reales. Un array construido manualmente no puede usarse como si fuese un paquete verificado.

Cada entrada declara una forma superficial, un sentido, dominio, pistas contextuales positivas y pistas contradictorias, mínimo de aciertos y, opcionalmente, distancia máxima de las pistas al término.

## Puntuación y margen de evidencia — motor 0.3.0

Para cada aparición se calculan:
- `positiveCueHits`: pistas positivas encontradas;
- `counterCueHits`: pistas contradictorias encontradas;
- `score`: positivas menos contradictorias.

Una lectura solo es elegible si alcanza `minimumEvidenceHits` y su puntuación es positiva. El recurso puede añadir `minimumScoreMargin` (entero de 1 a 8; valor por defecto 1). Para resolver el sentido, la ventaja del mejor candidato sobre el siguiente debe alcanzar el mayor margen exigido por ambos candidatos. Si no alcanza el umbral, la aparición queda `ambiguous` con razón `competing-senses-do-not-meet-required-score-margin`; no se selecciona una lectura por una diferencia débil.

Un empate exacto mantiene la razón `competing-senses-have-equal-evidence`. Si no hay evidencia suficiente, el resultado es `abstained`. El margen no crea evidencia ni hace elegible un candidato que no cumple el mínimo de aciertos.

Las formas y pistas se buscan con NFC y Unicode full case folding sensible al turco. Los spans de evidencia se proyectan al texto original y conservan offsets UTF-16. Las pistas repetidas por diferencia de capitalización se rechazan al cargar el recurso para impedir doble conteo.

## Estados y límites

- `resolved`: un único candidato elegible con ventaja suficiente.
- `ambiguous`: hay lecturas competidoras sin margen suficiente.
- `abstained`: no existe evidencia positiva suficiente.
- `unavailable`: falta recurso aprobado para la variante exacta.
- `rejected`: entrada, recurso, hash, locale u offsets inválidos.

La evidencia se limita al mismo bloque/oración; no se buscan referencias en oraciones anteriores ni posteriores. No se aplica stemming, traducción, lematización automática ni inferencia de relaciones entre oraciones. La precisión depende de la cobertura y calidad de las pistas revisadas. La aprobación técnica del recurso no equivale a aceptación por hablantes ni a gold.

## Pruebas

`tests/language-semantic-context.test.mjs` cubre selección contextual, ambigüedad, abstención, Unicode, offsets, límites de pistas y los dos casos de margen mínimo: un diferencial insuficiente conserva ambigüedad; un diferencial suficiente permite resolver. Son fixtures sintéticos del contrato, no validación humana independiente.
