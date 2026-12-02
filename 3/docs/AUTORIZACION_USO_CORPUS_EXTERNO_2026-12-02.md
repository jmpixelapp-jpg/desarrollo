# Autorización de uso de corpus externos — Área 3

**Fecha:** 2026-12-02  
**Autorización:** expresa del propietario en esta fecha.  
**Ámbito de trabajo:** exclusivamente `3/` (COMPRENSIÓN-30 / análisis literario).  
**Propósito:** acelerar el desarrollo de interpretación multilingüe de 30 idiomas.

## Alcance autorizado

Se autoriza usar corpus externos como datos de referencia, investigación lingüística, entrenamiento de algoritmos propios cuando exista un protocolo viable, calibración y evaluación. El uso queda condicionado a que la licencia del documento concreto permita el propósito previsto, con procedencia, checksum, atribución, idioma/variante y restricciones registrados.

## Lo que no se autoriza

- Copiar o adaptar código de terceros.
- Incorporar bibliotecas, frameworks, SDK, APIs, servicios o motores externos.
- Usar modelos preentrenados, pesos o servicios de IA de terceros como capacidad del producto.
- Presentar textos externos como propios o fixtures sintéticos como corpus humano.
- Saltarse las responsabilidades entre áreas o adquirir fuentes desde Área 3 cuando la adquisición corresponde a Área 2.

## Protocolo operativo

1. Priorizar corpus con licencia clara y uso compatible; excluir licencias NC si el destino comercial no está descartado y excluir derechos ambiguos.
2. Mantener un registro por documento/release: fuente, versión, URL/ID, checksum, licencia, atribución, idioma, variante, género, finalidad, fecha y revisión.
3. Separar los datos de entrenamiento, validación y test para evitar contaminación entre particiones.
4. No usar idioma detectado automáticamente como etiqueta gold; exigir revisión independiente y adjudicación cuando se evalúe precisión lingüística.
5. Mantener intacto el texto original y sus offsets; registrar transformaciones sin sobrescribir la fuente.
6. Área 3 consume paquetes autorizados entregados por Área 2; las necesidades de adquisición se remiten mediante contrato/documentación, sin modificar otras carpetas.
7. No afirmar entrenamiento, cobertura ni comprensión validada hasta ejecutar el pipeline y publicar métricas reproducibles por idioma y fenómeno.

## Candidatos ya documentados

- Universal Dependencies: hay una selección preliminar de treebanks para 30 idiomas, pero la auditoría previa de README/LICENSE no equivale a aprobación de cada texto fuente. Deben excluirse o bloquearse los casos con licencia NC, conflictos o derechos no aclarados según el uso previsto.
- PleIAs Common Corpus: candidato documentado para 12 idiomas objetivo en la ficha visible; no está admitido automáticamente y requiere inventario por release y licencia por documento.

## Efecto sobre la política

La enmienda correspondiente se incorpora a `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. La autorización cubre datos externos únicamente; el código, arquitectura, analizadores y algoritmos continúan siendo propios.

## Estado al registrar la autorización

- Corpus externo descargado/admitido por Área 3: **0**.
- Entrenamiento de modelo ejecutado en esta sesión: **no**.
- Fuentes candidatas documentadas: UD (30 candidatos preliminares) y Common Corpus (12 códigos objetivo declarados en la ficha consultada).
- Próximo paso: formalizar la solicitud de paquetes/datasets permitidos a Área 2 y construir el protocolo de ingestión/particiones de entrenamiento-evaluación dentro del contrato existente.
