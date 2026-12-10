# DATA-190 — orquestación paralela de corpus autorizados y entrenamiento auxiliar

**Fecha:** 2026-12-10  
**Área:** 2 — DATA-30  
**Estado:** orquestador implementado y pruebas unitarias añadidas; ejecución integral pendiente en un runner con Node 22.13+ y acceso HTTPS.

## Ejecución conjunta

Desde la carpeta `2`:

```bash
npm run train:data30-authorized-parallel
```

La ejecución del comando inicia en paralelo tres pipelines independientes, sin secretos ni claves. En la validación de PR se ejecuta además un tercer workflow independiente para el seed público Wikisource, también sin secretos; así adquisición, clasificación supervisada y entrenamiento subléxico pueden avanzar simultáneamente:

1. **MASSIVE 1.1:** descarga el archivo oficial, valida su hash/estructura y los 29 locales exactos; después entrena el clasificador neuronal auxiliar de intenciones usando ponderación jerárquica suavizada (exponente 0,25), la configuración que superó al baseline en la comparación controlada. Conserva train/validation/test separados y las métricas por idioma.
2. **Tatoeba CC0:** descarga exclusivamente el export CC0 oficial, valida origen HTTPS, formato, integridad y elegibilidad de texto; después prepara el corpus privado y entrena perfiles auxiliares de superficie lingüística.

3. **Wikisource público — tercer proceso del orquestador:** descarga solo las 35 revisiones fijadas en el manifiesto revisado por IA (30 idiomas base, 33 obras), verifica pageId, revisionId, licencia de transcripción y SHA-256; prepara texto privado y entrena un Transformer causal subléxico experimental con los 30 idiomas base. El seed usa 34 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0, por lo que el recibo conserva la atribución/licencia por registro. El checkpoint queda en almacenamiento efímero privado y se elimina al finalizar; solo se publica el recibo agregado. No se crea una partición de prueba artificial: el resultado es train-only y no acredita calidad generativa ni comprensión narrativa.

Los resultados no se mezclan entre datasets. MASSIVE es supervisión de intención/slots; Tatoeba es material de frases para perfiles lingüísticos. Ninguno se etiqueta como corpus narrativo gold ni como cobertura probada de comprensión narrativa. Los textos permanecen en staging privado y los informes agregados/modelos derivados son los únicos artefactos destinados a publicación.

Para fijar una versión reproducible:

```bash
npm run train:data30-authorized-parallel -- --dataset-version 2026-12-10
```

## Límites y seguridad

- No requiere `MDC_API_KEY`, token de Hugging Face ni credenciales externas.
- No incorpora el contenido externo al inventario de escritos originales DATA-30.
- No infiere variantes regionales que no estén explícitas en la fuente.
- Los 29 tags MASSIVE corresponden a 28 idiomas base; checo y ucraniano no están en MASSIVE.
- Tatoeba CC0 solo cubre los registros del export CC0; no se sustituye por el export general CC-BY.
- La ejecución paralela coordina procesos independientes; no combina splits ni permite que test participe en optimización.

## Validación pendiente

Las pruebas unitarias comprueban el plan de ejecución, el identificador de snapshot y el contrato de entrenamiento subléxico con 30 idiomas. El orquestador inicia adquisición, tokenización, entrenamiento causal y generación smoke en el tercer proceso, concurrente con MASSIVE y Tatoeba. El workflow Wikisource de PR ejecuta además las mismas verificaciones automáticamente cuando cambia el manifiesto, el código o las pruebas. El checkpoint privado se elimina y solo se conserva el informe agregado. El experimento no tiene held-out y no permite afirmar comprensión o producción. La ejecución integral se considera realizada únicamente cuando Actions adjunte un recibo nuevo exitoso.
