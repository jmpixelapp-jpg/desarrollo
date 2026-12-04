# DATA-147 — CI de diagnóstico paralelo para adquisición real

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30, corpus, adquisición, calidad y trazabilidad

## Frentes añadidos al workflow Área 2→3

- Workspace privado: 30 idiomas × 97 tags × 2 familias. Prepara 194 slots vacíos sin inventar contenido.
- Auditoría de intake: identifica disponibilidad, integridad, colisiones de identidad/texto y estados humanos/Ed25519 pendientes. Acepta estados no admisibles como diagnóstico, pero falla ante corrupción o bloqueos de integridad.
- Calidad DATA-119: métricas por idioma/tag sobre escritos propios, párrafos, diversidad aproximada y casi duplicados intralengua; informe fuera del repositorio.
- Solapamiento DATA-134: inspecciona solo corpus externo privado preparado y registrado. Sin ese corpus informa \`not-run\`, nunca “sin coincidencias”.

## Seguridad de la secuencia

No se crea escritura humana, autoría, revisión, licencia, firma, permiso ni texto Gold. No se modifican paquetes de Área 1, no se mezclan externos con DATA-30 y no se habilita interpretación. Los informes de diagnóstico excluyen contenido fuente e identificadores documentales.

G-DATA-30 y G-EXTRACT-30 permanecen abiertos hasta que se reciban obras propias en cada objetivo y se verifiquen las revisiones correspondientes.

## DATA-147.1 — corrección de ejecución y resultado del primer diagnóstico

La primera ejecución de DATA-147 (workflow 47245624290) confirmó el intake: workspace de 30 idiomas/97 tags/194 slots, 0 documentos recibidos, 194 no recibidos, 0 slots bloqueados y 0 conflictos de identidad/texto. El solapamiento DATA-134 devolvió correctamente el estado no ejecutado por falta de corpus privado preparado; no se interpreta como “sin coincidencias”.

El primer job falló al resumir DATA-119 porque el wrapper de npm añadió su banner al JSON y el parser intentó leer el log completo. El proceso auditor había escrito su informe; el error fue únicamente del resumen en CI. Se cambia a invocación directa con Node y salida JSON limpia. También se corrige la ruta relativa del workspace a .private-source-intake (el directorio de trabajo de npm --prefix 2 ya es 2/) y el wrapper falla ante cualquier código de salida que no sea 0/3/4, sin ocultar errores internos.
