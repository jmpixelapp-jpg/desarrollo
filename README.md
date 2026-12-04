# Desarrollo — Motor Literario y creador de mundos

**Entrega objetivo:** 3 de diciembre de 2026.

## Permiso vigente para material externo

El propietario autoriza al agente a consultar lícitamente material externo —incluidos textos, corpus, diccionarios, traducciones, transcripciones, anotaciones, modelos/pesos preentrenados, recursos derivados y perfiles lingüísticos— **solo como referencia para desarrollar nuestros propios componentes de manera independiente**.

No copiar, adaptar, traducir, entrenar/ajustar modelos con material externo, redistribuirlo ni incorporarlo al producto, paquetes o datasets. Desarrollar nuestro propio código, reglas, ejemplos, diccionarios, perfiles y modelos desde cero. Respetar derechos de autor, licencias, condiciones de acceso y privacidad. La consulta no concede permiso de descarga/copia ni sustituye una licencia.

Documentación prevalente: [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md). Instrucciones obligatorias: [AGENTS.md](AGENTS.md). Esta regla sustituye las autorizaciones antiguas de entrenamiento e incorporación de material externo.

## Prioridad de desarrollo obligatoria

El orden solicitado por el propietario es:
1. **Carpeta 1:** conseguir que los 30 idiomas funcionen realmente en el runtime.
2. **Carpeta 2:** adquirir, preparar y almacenar datos de escritos en esos 30 idiomas, con procedencia y permisos verificables.
3. **Carpeta 3:** comprender lingüística y narrativamente esos escritos en los 30 idiomas.

La especificación vigente y la lista inmutable están en [ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md](ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## Estado inicial verificable

[Consultar estado de las tres fases](ESTADO_INICIAL_FASES_30_IDIOMAS.md). Línea base: RUNTIME-30 0/30; DATA-30 0/30; COMPRENSIÓN-30 0/30. Los recursos presentes 30/30 y los 90 borradores sintéticos no se confunden con esas puertas.

## Carpetas y responsables

| Carpeta | Responsabilidad | Plan operativo |
|---|---|---|
| 1/ | Runtime funcional de 30 idiomas | [Fase 1](1/RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md) · [Índice](1/INDICE_OPERATIVO.md) |
| 2/ | Adquisición y preparación de escritos | [Fase 2](2/RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md) · [Índice](2/INDICE_OPERATIVO.md) |
| 3/ | Comprensión de escritos en 30 idiomas | [Fase 3](3/RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md) · [Índice](3/INDICE_OPERATIVO.md) |
| base de datos/Motor-Literario/ | Runtime anfitrión, persistencia, sincronización e integración | [README del runtime](base%20de%20datos/Motor-Literario/README.md) |

## Alcance integral del producto

El programa también contempla crear idiomas ficticios, mundos, mapas, personajes, animales, criaturas, objetos, lugares e imágenes, y gestionar interacciones, cronologías, tramas y subtramas. Estas funciones permanecen en el alcance general, pero no desplazan el orden prioritario 30 idiomas → adquisición de escritos → comprensión.

## Reglas de trabajo

- No ampliar ni cambiar la lista oficial de 30 idiomas sin autorización.
- No sumar un idioma por catálogo, perfil, fixture, muestra aislada o métrica superficial.
- No presentar textos sintéticos de IA como escritos humanos o corpus empírico.
- El producto debe utilizar recursos creados independientemente por el proyecto. Los materiales externos sirven únicamente de referencia lícita durante el desarrollo; no se copian, entrenan ni incorporan al producto. Véase [PROJECT_PERMISSIONS.md](PROJECT_PERMISSIONS.md).
- No alterar manuscritos ni canon automáticamente.
- Cada avance se cierra con código/datos, pruebas, integración y evidencia.
- Documentación acompaña el trabajo; no sustituye implementación.

Consulta la [auditoría de capacidades y brechas](AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md) y el [sprint de entrega](SPRINT_ENTREGA_48_HORAS_2026-12-01.md).


**Regla vigente:** la documentación histórica sobre incorporación/entrenamiento externo queda supersedida. El material de terceros solo sirve como referencia lícita para desarrollo independiente, sin copia, incorporación ni entrenamiento. CC0/dominio público requieren aprobación específica documentada.
