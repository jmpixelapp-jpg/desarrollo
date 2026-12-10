# DATA-193 — diagnóstico reproducible MASSIVE por idioma y variante

**Fecha:** 2026-12-10  
**Alcance:** exclusivamente Área 2 / DATA-30  
**Commit de evidencia:** `7ab2af0539a32975e0f9c11b02069661a1f98c8f`  
**Ejecución:** [GitHub Actions 48599207318](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48599207318)  
**Artefacto:** `data30-massive-1.1-aggregate-report`

## 1. Adquisición verificada

- Fuente: Amazon MASSIVE 1.1, archivo oficial, licencia CC BY 4.0.
- SHA-256 del archivo: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- 479.109 registros adquiridos; 333.906 train, 58.957 validation y 86.246 test.
- 29 tags regionales y 28 idiomas base. Los 29 tags presentes están completos para el subconjunto de MASSIVE.
- Checo (`cs`) y ucraniano (`uk`) no están en esta fuente. MASSIVE no demuestra cobertura de 30 idiomas ni de 97 variantes.
- Los datos fuente se procesaron en staging privado y se eliminaron al terminar. El artefacto público contiene métricas/modelo atribuido, no las frases ni identificadores de trabajadores.

## 2. Comparación con la referencia anterior

Mismo conjunto de test reportado en la comparación documentada de DATA-191:

| Métrica | Referencia inverse-sqrt | Jerárquico suavizado 0,25 | Cambio |
|---|---:|---:|---:|
| Exactitud | 43,4385 % | 43,5452 % | +0,1067 pp |
| Macro-F1 | 39,3017 % | 39,4245 % | +0,1228 pp |
| Entropía cruzada | 2,18724 | 2,18102 | -0,00622 |

La mejora global es pequeña. No es evidencia suficiente para declarar resuelto el desequilibrio lingüístico ni para promover este clasificador como modelo general de lenguaje. El test no se usó para elegir hiperparámetros.

## 3. Test por locale — resultado que debe guiar el siguiente ciclo

Todos los locales evaluados tienen 2.974 ejemplos en test.

| Locale | Exactitud | Macro-F1 |
|---|---:|---:|
| hi-IN | 38,67 % | 31,77 % |
| ta-IN | 39,61 % | 31,95 % |
| ar-SA | 38,00 % | 32,20 % |
| ur-PK | 38,67 % | 33,33 % |
| zh-CN | 39,37 % | 35,21 % |
| el-GR | 41,49 % | 35,67 % |
| bn-BD | 40,55 % | 36,14 % |
| zh-TW | 39,71 % | 36,67 % |
| de-DE | 42,97 % | 37,02 % |
| tr-TR | 42,40 % | 37,18 % |
| he-IL | 41,86 % | 37,54 % |
| th-TH | 42,70 % | 37,58 % |
| fa-IR | 43,51 % | 37,80 % |
| fr-FR | 42,06 % | 38,25 % |
| ru-RU | 42,80 % | 38,56 % |
| vi-VN | 44,15 % | 38,76 % |
| nl-NL | 44,35 % | 39,08 % |
| ja-JP | 43,21 % | 39,83 % |
| id-ID | 43,81 % | 40,56 % |
| ro-RO | 43,64 % | 41,44 % |
| pl-PL | 43,98 % | 41,51 % |
| ko-KR | 44,82 % | 41,68 % |
| es-ES | 45,09 % | 42,63 % |
| en-US | 47,81 % | 43,60 % |
| it-IT | 47,85 % | 43,78 % |
| sv-SE | 49,29 % | 45,18 % |
| pt-PT | 48,86 % | 45,26 % |
| nb-NO | 49,13 % | 46,72 % |
| da-DK | 52,42 % | 47,70 % |

## 4. Diagnóstico y acciones correctivas priorizadas

1. **No aumentar el peso global a ciegas.** La estrategia jerárquica 0,25 solo mejora ligeramente el agregado. El siguiente experimento debe comparar exponentes y pesos por idioma usando validation, conservar test intacto y publicar métricas desglosadas.
2. **Mejorar la representación para escrituras de baja puntuación.** Comparar el extractor actual de n-gramas de caracteres con subpalabras BPE y respaldo UTF-8 byte-level en el mismo modelo, con idénticos splits, presupuesto y semilla. Reportar por idioma longitud/token, cobertura, pérdida y macro-F1.
3. **Auditar clases y anotaciones.** Revisar en validation los idiomas hi-IN, ta-IN, ar-SA, ur-PK y zh-CN: soporte por intención, clases ausentes, matriz de confusión y calibración. No generar ejemplos sintéticos y contarlos como datos reales.
4. **Aumentar adquisición complementaria.** MASSIVE no incluye cs ni uk y no cubre 97 variantes. Incorporar solo fuentes públicas con licencia/procedencia verificable por registro, deduplicar entre fuentes y separar train/validation/test por documento/fuente para medir generalización.
5. **Separar tareas.** MASSIVE evalúa clasificación de intención/slots; no mide generación de lenguaje, comprensión narrativa, personajes, eventos o causalidad.
6. **Promoción controlada.** Mantener el modelo actual como candidato auxiliar. Solo promover una variante si mejora macro-F1 por idioma y variantes de baja cobertura sin empeorar pérdida de validación ni generalización.

## 5. Estado y límites

- Entrenamiento MASSIVE real: completado en Actions 48599207318.
- Build y suite de Área 2 dentro de integración transversal: completados en Actions 48599207472.
- Transformer causal Wikisource: ejecución separada todavía en curso al momento de este registro; no declarar resultado hasta que Actions publique su recibo.
- No hay evaluación held-out de comprensión narrativa en este experimento.
- Este informe registra un diagnóstico y prioridades; no presenta la mejora pequeña como una solución final.

## 6. Próximo paso verificable

Ejecutar una comparación controlada del mismo clasificador con tres representaciones (n-gramas actuales, BPE con fallback de caracteres, BPE con fallback de bytes), y publicar pérdida, perplejidad cuando corresponda, exactitud y macro-F1 por cada uno de los 29 locales. Mantener el test cerrado hasta congelar la configuración elegida en validation.
