# Propuesta de integración CI para el paquete Área 1

**Estado:** propuesta documentada; no se modifica ningún archivo fuera de \`1/\`.

## Hallazgo

El workflow existente \`.github/workflows/motor-literario-typescript.yml\` filtra cambios en:
- \`base de datos/Motor-Literario/**\`;
- el propio archivo de workflow;
- \`docs/ANALISIS-LITERARIO-ESTADO.md\`.

Su directorio de trabajo es \`base de datos/Motor-Literario/typescript\`. Por tanto, un commit limitado a \`1/**\` no activa ese flujo ni ejecuta el \`package.json\` autónomo de esta área.

## Cambio externo propuesto

Crear o coordinar un workflow separado para el área 1 (o ampliar el existente bajo acuerdo), con:
- filtro de cambios \`1/**\` y del propio workflow;
- \`working-directory: 1\`;
- Node.js 22.13 o superior;
- instalación de dependencias de desarrollo de \`1/package.json\`;
- secuencia obligatoria \`npm run typecheck\`, \`npm run build\` y \`node --test tests/*.test.mjs\` (el comando \`npm test\` ya orquesta los tres pasos);
- retención del resumen y logs de fallo vinculados al SHA exacto de \`main\`.

No ejecutar benchmarks o herramientas de otra carpeta como sustituto de las pruebas del paquete de ingesta.

## Criterios de aceptación CI

1. Cambios únicamente bajo \`1/\` disparan el job.
2. El job muestra SHA, versión de Node, versión de TypeScript instalada y resultado individual de typecheck/build/tests.
3. Un fallo de cualquier etapa deja el job fallido; no se permite que el conteo estático de pruebas se interprete como ejecución.
4. El artefacto/registro identifica el SHA probado y no mezcla resultados de distintos commits concurrentes.
5. La ejecución completa prueba todos los \`tests/*.test.mjs\` del mismo checkout.

## Estado local de esta tanda

El checkout del repositorio no está disponible en el contenedor y la red no permite clonar GitHub; por ello no se ejecutó \`npm test\` para esta tanda. La validación del módulo integrado permanece pendiente. La existencia del workflow mencionado no constituye evidencia de CI para \`1/\`.
