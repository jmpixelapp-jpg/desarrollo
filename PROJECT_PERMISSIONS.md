# Política del propietario — referencia externa exclusivamente

**Política vigente:** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`

## Alcance

Se autoriza consultar recursos externos de forma lícita únicamente como referencia técnica, conceptual o documental para desarrollar componentes originales e independientes del proyecto.

## Prohibiciones

Esta autorización NO autoriza descargar, importar, copiar, almacenar, procesar ni reutilizar corpus o colecciones externas, aunque se presenten como CC0 o dominio público. Tampoco autoriza incorporar textos externos a fixtures, datasets, muestras, pruebas, evaluación, benchmarks, entrenamiento, validación, calibración ni producto.

No se permite transformar corpus externos en derivados, extractos, índices, perfiles, estadísticas o artefactos para eludir esta restricción. No se permite ejecutar lectores, adaptadores, extractores, evaluadores o pipelines de corpus externos.

## Desarrollo y pruebas permitidos

- Desarrollar código original e independiente.
- Consultar documentación, especificaciones y referencias técnicas sin adquirir ni procesar los corpus o colecciones subyacentes.
- Usar exclusivamente textos, ejemplos, fixtures y datos sintéticos originales del proyecto para pruebas automatizadas.
- Crear pruebas unitarias, de integración, seguridad, rendimiento y conformidad con datos sintéticos originales.
- Mantener los recursos externos históricos en cuarentena, sin uso ni procesamiento.

## Separación de áreas

RUNTIME-30, DATA-30 y COMPRENSIÓN-30 avanzan simultáneamente. Ningún gate de un área bloquea el desarrollo independiente de otra. Los contratos versionados y fixtures originales/sintéticos permiten integrar sin importar corpus externos.

## Autoridad y cambios

Esta política prevalece sobre autorizaciones conversacionales anteriores más amplias. Cualquier cambio requiere una modificación explícita y verificable de la política del propietario en el repositorio; una conversación o una lista allowlist no habilita excepciones por sí sola.
