> **Política operativa central:** RUNTIME-30 (1/), DATA-30 (2/) y COMPRENSIÓN-30 (3/) se desarrollan simultáneamente. Mantener sus inventarios, evidencias y gates separados; una dependencia concreta no detiene el trabajo independiente de las otras áreas.

# Instrucciones obligatorias del propietario

## Corpus externo autorizado

## Entrenamiento estadístico y derivados privados

El uso autorizado está limitado al entrenamiento estadístico de perfiles privados derivados a partir de la allowlist exacta. No versionar corpus bruto, frases, extractos u OCR; conservar solo hashes de n-gramas, metadatos de procedencia/licencia y métricas agregadas.


**Separación de ámbitos:** RUNTIME-30 solamente está autorizado por la política base para `1/`. La extensión DATA-185 permite un uso auxiliar independiente en DATA-30 (`2/`) sobre las mismas 30 obras exactas. No concede autorización externa a COMPRENSIÓN-30 (`3/`).


La política base RUNTIME-30 es OWNER-CC0-PD-TRAINING-2026-12-05. La extensión expresa DATA-30 vigente es OWNER-DATA30-CC0-PD-AUXILIARY-TRAINING-2026-12-05. Ambas se limitan a la lista cerrada 1/data/external-corpus/authorized-literature-sources-v1.json, con exactamente 30 obras CC0/dominio público verificadas por obra y jurisdicción.

- 1/ puede entrenar perfiles estadísticos privados y ejecutar validación funcional de RUNTIME-30 con esas 30 obras.
- 2/ puede usar las mismas 30 obras únicamente mediante el adaptador específico DATA-185 para adquisición, observación de superficie/estructura y perfil estadístico auxiliar.
- Los datos externos siempre permanecen separados de escritos originales propios, intake humano, QA sintético y gold. No aumentan la cobertura de los 97 tags ni cambian los gates DATA-30.
- Texto bruto solo en memoria; OCR solo en temporales privados borrados al terminar. No versionar, imprimir, subir o publicar textos, extractos, frases, OCR o n-gramas literales.
- Los únicos outputs conservables son hashes, metadatos de procedencia/licencia, métricas agregadas y perfiles privados de n-gramas hasheados.

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, Common Corpus/PleIAs, Wikisource y cualquier recurso no incluido exactamente en la allowlist siguen bloqueados para adquisición/entrenamiento bajo esta política. No habilitar adaptadores genéricos antiguos ni ampliar la lista por analogía. Una fuente nueva requiere revisión y autorización específica. No copiar código, eludir autenticación, paywalls, cuotas, límites API ni términos del proveedor.

## Cinco desarrollos RUNTIME-30 en paralelo

1. Comprensión morfológica y sintáctica.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Validación lingüística independiente por hablantes competentes.

Estas cinco capas comparten contratos tipados y pruebas cruzadas; ninguna espera a las otras para desarrollarse. DATA-30 y COMPRENSIÓN-30 continúan en paralelo con sus propios contratos y criterios de aceptación.

## Validación y registro

No declarar comprensión completa ni idiomas aceptados por fixtures sintéticos, adquisición de textos sin anotación gold o perfiles estadísticos. La aceptación humana exige dos revisores independientes competentes, adjudicación por una tercera persona y autenticación externa de identidad/credenciales. Distinguir CI aprobada, fallida, cancelada y en ejecución. Documentar cada cambio con commit, rutas, pruebas, límites y próximos pasos.
