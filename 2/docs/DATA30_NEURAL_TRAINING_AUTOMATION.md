# DATA-30 — automatización de entrenamiento neuronal

## Cambio incorporado

Se añadió `.github/workflows/data30-neural-training.yml` en la raíz del repositorio. Esta excepción de ubicación es necesaria porque GitHub Actions solo descubre workflows en `.github/workflows/`; el código, los datos y la documentación del proyecto siguen dentro de `2/`.

El workflow se ejecuta al cambiar el entrenador, el modelo subword, el tokenizador, el almacén de checkpoints o el corpus original de DATA-30. También permite ejecución manual desde GitHub Actions.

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

El workflow nuevo debe considerarse no probado hasta que su ejecución de GitHub Actions termine y se inspeccionen su resumen, métricas y artefacto. Un fallo del entrenador no debe interpretarse como entrenamiento completado.

En el HEAD previo a esta automatización, los pasos de typecheck/build de las áreas 2 y 3 pasaron, pero la suite de pruebas de Área 2 falló en varios contratos de memoria de personajes, candidatos de relaciones con polaridad y validación de evidencia narrativa. Esos fallos son independientes del nuevo workflow de entrenamiento y siguen requiriendo reparación y nueva CI.
