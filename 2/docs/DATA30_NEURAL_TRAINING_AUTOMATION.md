# DATA-30 — automatización de entrenamiento neuronal

## Cambio incorporado

Se añadió un job `data30-neural-training` al workflow existente `.github/workflows/area-2-3-integration.yml`, en la raíz del repositorio. Esta excepción de ubicación es necesaria porque GitHub Actions solo descubre workflows en `.github/workflows/`; el entrenador, los datos y esta documentación siguen dentro de `2/`. Se descartó el workflow independiente de prueba porque GitHub registró el evento, pero no creó jobs para él.

El job se ejecuta en los eventos `pull_request` que ya cubren cambios en `2/**` o `3/**`, en los `push` a `main` configurados por el workflow existente y mediante `workflow_dispatch`.

## Qué ejecuta

Comando real:

```bash
npm run train:data30-neural-motor --prefix 2
```

Configuración inicial acotada para la prueba:

- Node.js 22.
- 3 épocas como máximo configurado.
- Presupuesto máximo configurado de 2.400 muestras.
- Entrenamiento externo desactivado por defecto; no requiere API keys.
- Dos modelos experimentales: MLP subword y Transformer subword.
- Separación estratificada train/validation/test por las 97 etiquetas de variante.
- Evaluación held-out por 30 idiomas y 97 variantes, más prueba de generación por idioma.
- Checkpoints por época reanudables y checkpoints finales.

## Privacidad y artefactos

El entrenador escribe en un directorio temporal privado del runner, fuera del repositorio. El artefacto de Actions conserva durante 14 días los checkpoints de ambos modelos y `report.json`. No incluye textos del corpus ni el archivo del tokenizador. Los checkpoints contienen parámetros y metadatos de entrenamiento; el informe contiene métricas y trazabilidad resumida.

El runner de GitHub es temporal: los artefactos se conservan durante el plazo configurado, no son almacenamiento permanente. Para conservarlos más tiempo habría que configurar un destino persistente autorizado.

## Interpretación obligatoria

El corpus de partida contiene 1.940 textos originales del proyecto, clasificados como generados con asistencia del proyecto, no escritos por humanos, no gold y sin contenido de terceros. La presencia de 30 idiomas y 97 etiquetas en el inventario no demuestra por sí sola dominio lingüístico ni comprensión narrativa.

Un entrenamiento exitoso solo acredita que el código ejecutó los optimizadores y produjo evaluación/checkpoints bajo esta configuración. No demuestra comprensión narrativa, razonamiento, calidad humana, generalización independiente ni aptitud de producción. Los modelos permanecen experimentales y `productionEligible=false`.

## Estado de validación

La primera prueba del workflow independiente no llegó a ejecutar jobs. El job se trasladó al workflow de integración existente, que ya se había ejecutado en el PR. El job integrado debe considerarse no probado hasta que una ejecución nueva termine y se inspeccionen su resumen, métricas y artefacto. Un fallo del entrenador no debe interpretarse como entrenamiento completado.

En el HEAD previo a esta automatización, los pasos de typecheck/build de las áreas 2 y 3 pasaron, pero la suite de pruebas de Área 2 falló en varios contratos de memoria de personajes, candidatos de relaciones con polaridad y validación de evidencia narrativa. Esos fallos son independientes del nuevo workflow de entrenamiento y siguen requiriendo reparación y nueva CI.
