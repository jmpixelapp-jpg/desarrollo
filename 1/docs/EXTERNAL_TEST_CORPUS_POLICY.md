> **Aclaración de alcance — 2026-12-06:** este documento regula exclusivamente el flujo de corpus de prueba privado que identifica y sus restricciones de privacidad. Su finalidad «test-only» no limita otros usos de corpus externos autorizados para desarrollo en RUNTIME-30, DATA-30 o COMPRENSIÓN-30. La autorización transversal de datos está en [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md); los pipelines de entrenamiento de RUNTIME-30 conservan sus políticas y allowlist específicas.

> **AVISO DE VIGENCIA — 2026-12-06:** este documento describe el permiso estadístico original. Su frase «únicamente entrenamiento estadístico» queda ampliada por `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`: también se autoriza entrenamiento privado de un motor neuronal propio con las mismas 30 fuentes exactas. No habilita otras fuentes ni modelos de terceros. La norma completa es [RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md](RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md).

# Área 1 — política vigente de corpus externo para RUNTIME-30

**Entrenamiento estadístico autorizado para la allowlist exacta de 30 fuentes.**

La fuente normativa vigente es [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md), con las instrucciones obligatorias en [AGENTS.md](../../AGENTS.md).

## Autorización concreta

El propietario permite adquirir y utilizar para entrenamiento estadístico únicamente las 30 fuentes registradas en `data/external-corpus/authorized-literature-sources-v1.json`. La política tiene identificador `OWNER-CC0-PD-TRAINING-2026-12-05`.

Se permite entrenar perfiles privados derivados de n-gramas de caracteres Unicode, probarlos en el runtime y registrar procedencia/licencias/hashes/contadores. No se permite guardar ni imprimir texto bruto, frases, extractos, OCR ni n-gramas literales. Los artefactos privados pueden incluir claves SHA-256 y frecuencias derivadas.

## Exclusiones

Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y los adaptadores antiguos/genéricos siguen bloqueados. No se admite ampliar la allowlist por analogía, y no se copia código de terceros.

## Interpretación correcta

El primer entrenamiento será un perfil ortográfico/estadístico, no un modelo neuronal. Es útil como evidencia candidata para el runtime, pero no equivale a un parser morfológico o sintáctico, un modelo semántico, una comprensión pragmática ni validación lingüística independiente. Mantener esos indicadores separados.

## Privacidad

El texto bruto solo puede permanecer en memoria o en temporales privados durante la adquisición del escaneo OCR. Los temporales se eliminan al finalizar. No subir corpus bruto ni contenido fuente a GitHub Actions artifacts; se permite subir únicamente el perfil derivado hasheado y su informe de procedencia, con retención limitada.
