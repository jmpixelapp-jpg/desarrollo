# DATA-191 — verdad operativa de DATA-30: permisos, documentación y ejecución

**Fecha:** 2026-12-06  
**Ámbito:** Área 2 — DATA-30, 30 idiomas base y 97 variantes  
**Estado:** consolidación documental parcial actualizada el 2026-12-06; no certifica la migración de importadores ni la ausencia total de contradicciones.

## 1. Regla normativa única

1. DATA-30 está autorizado por el propietario a buscar, adquirir, descargar, almacenar de forma privada, preparar, analizar y utilizar corpus externos para desarrollo y entrenamiento **cuando los derechos, licencias, términos de acceso y privacidad del recurso concreto cubran la operación prevista**.
2. DATA-30 no hereda la allowlist cerrada de RUNTIME-30. La allowlist de RUNTIME-30 pertenece exclusivamente a RUNTIME-30.
3. La evaluación lingüística de DATA-30 la realiza el asistente de IA conforme a DATA-189. No existe requisito de revisión lingüística humana, nativa o independiente externa.
4. La evaluación IA no sustituye la revisión de derechos/licencias, la privacidad, las declaraciones de autoría/firmas que correspondan al intake de originales propios ni las pruebas técnicas.
5. Los materiales externos, los originales escritos/asistidos por IA, los originales humanos propios y los fixtures sintéticos se conservan como clases separadas. Un corpus externo no se convierte en escrito propio ni en gold por ser procesado o evaluado.
6. El desarrollo de las áreas puede continuar en paralelo. La aceptación de DATA-30 para integración dependiente exige evidencia real de adquisición y preparación en los 30 idiomas y 97 variantes antes de declarar satisfecha la puerta que habilita la interpretación de ese corpus. Las tareas independientes de COMPRENSIÓN-30 no quedan prohibidas por esa puerta.

**Fuentes normativas:** AGENTS.md, PROJECT_PERMISSIONS.md, [DATA-159](DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md) y [DATA-189](DATA_189_AI_LINGUISTIC_EVALUATION_PROTOCOL.md).

## 2. Estado técnico real a la fecha de esta revisión

| Componente | Estado verificado | Consecuencia |
|---|---|---|
| Permiso general DATA-30 | Concedido, condicionado por recurso | No pedir otra autorización general; revisar cada recurso y operación |
| Allowlist RUNTIME-30 | Separada y cerrada | No aplicarla a DATA-30 |
| Wrappers npm de corpus externo en 2/package.json | Varios comandos delegan en 1/scripts/external-corpus-policy-block.mjs | Terminan bloqueados antes de ejecutar la operación |
| Guard compartido | Mensaje y código de salida 9 inspeccionados | Bloquea técnicamente operaciones genéricas; no expresa correctamente la política normativa de DATA-30 |
| Adaptador Wikisource | Script y pruebas existen; wrapper npm redirigido al guard | No está operativamente habilitado por el comando documentado |
| Contrato de variante Wikisource | DATA-151/152 todavía contiene human-native-language-review | Esquema legado; no satisface DATA-189; migración pendiente |
| Workflows de Área 2 | Varios pasos de adquisición/auditoría conservan if:false | Permanecen desactivados por seguridad técnica; comentarios antiguos reference-only se corrigieron para señalar migración/rights review pendiente |
| Revisión de derechos por obra | Sigue siendo necesaria | No se elimina ni sustituye por evaluación lingüística IA |
| Adquisición real 30/97 | No acreditada por esta tanda documental | No declarar cobertura ni puerta superada |
| Entrenamiento real | No ejecutado por esta tanda | No declarar modelos entrenados ni mejoras medidas |

La diferencia esencial es: **permiso normativo ≠ entrypoint ejecutable ≠ adquisición realizada ≠ cobertura validada**. Cada estado requiere evidencia independiente.

## 3. Regla para leer documentos antiguos

Los documentos fechados antes de la aclaración del propietario pueden contener expresiones como reference-only, test-only, «solo consulta», «no descargar» o «revisión nativa humana». Deben leerse como evidencia histórica de la política o de una ejecución concreta, salvo que indiquen explícitamente que siguen vigentes bajo DATA-159/DATA-189.

No borrar el historial ni cambiar retroactivamente los resultados de lotes anteriores. Añadir una nota de supersesión y un enlace a la norma vigente. Una limitación histórica de un lote test-only sigue describiendo ese lote, pero no se convierte en prohibición global para nuevas adquisiciones DATA-30.

## 4. Evidencia mínima de una adquisición válida

Por fuente/release y, cuando corresponda, por obra, edición, traducción, transcripción/OCR, anotación y compilación, registrar:

- proveedor, título/recurso, release o snapshot, URL exacta y fecha;
- autor/titular/compilador y capas de derechos;
- idioma original, escritura y tag exacto con evidencia; no inferir variante;
- licencia, versión, URL, atribución, jurisdicción y términos de acceso;
- privacidad, campos autorizados, retención y restricciones de redistribución/entrenamiento;
- operación autorizada: consulta, descarga, almacenamiento, transformación, evaluación, entrenamiento o distribución;
- bytes, codificación, SHA-256, integridad, transformaciones y partición;
- resultado de preparación y evaluación IA, con versión, casos, métricas, errores, confianza y abstenciones.

Si una licencia o condición no cubre una operación, bloquear esa operación para ese recurso y continuar buscando otra fuente válida. No eludir autenticación, paywalls, cuotas, límites API ni términos del proveedor.

## 5. Evaluación lingüística IA

Aplicar DATA-189 por idioma/tag. Registrar los casos ejecutados y su evidencia; usar estados not-run, running, passed-internal-ai, failed, partial, blocked-rights o abstained-insufficient-evidence. No etiquetar resultados como human-gold, independent-gold o native-certified. Una muestra pequeña acredita únicamente esa muestra.

## 6. Documentos que recibieron corrección de precedencia en esta tanda

- DATA-148/INSTRUCCIONES_IA: se corrige la afirmación de que Wikisource está habilitado; el wrapper y adaptador siguen bloqueados hasta migrar guard y esquema.
- DATA-151/152: el requisito human-native-language-review queda identificado como contrato legado pendiente de migración, no como regla lingüística vigente.
- DATA-162: el catálogo de referencias se conserva como inventario de candidatos, no como prohibición reference-only.
- DATA-78: sus restricciones de consulta-only quedan rotuladas como política histórica sustituida.
- DATA-188/DATA-190: se añade el bloqueo técnico real y se distingue de la autorización normativa.
- DATA-78.3/78.4/78.5, DATA-153 y DATA-126: se corrigen banners reference-only que todavía parecían vigentes.
- AREA1_AREA2_LOCAL_INGESTION_0.1.0: los estados pending-native-speaker-review quedan identificados como etiquetas históricas de esquema; evaluación IA DATA-189 pendiente de migración/ejecución.
- El auditor de gobernanza ahora distingue el ámbito RUNTIME-30 de la autorización explícita DATA-30 y tiene seis pruebas; se incorpora como paso read-only al workflow Area 2-3 para verificar la política real sin descargar corpus ni habilitar importadores.
- Workflows de Área 2: se corrigen comentarios obsoletos que atribuían los if:false a una prohibición reference-only; los pasos siguen desactivados hasta migrar guards, manifiestos y controles de derechos/privacidad.
- 2/INSTRUCCIONES_IA.md, 2/README.md y 2/INDICE_OPERATIVO.md: se corrige el estado de habilitación de Wikisource, el alcance de la autorización DATA-30 y la evaluación IA DATA-189.
- PROPIO-01 y prioridades P0: se elimina la prohibición general de corpus externos y se separa el desarrollo propio de código de la autorización de datos.
- DATA-149/150, DATA-14.2/14.3/14, DATA-17/45/47/49/51/182: se identifica como legado el requisito de revisión lingüística humana; derechos, privacidad, autoría y firmas permanecen separados.
- DATA-100/103/110/117/118/119/135, DATA-78 y DATA-162: se aclara precedencia actual sobre corpus externos, evaluación IA y estados históricos.

La ficha antigua DATA-159 reference-only permanece solo como archivo histórico. La autoridad actual es la ficha DATA-159 de autorización de desarrollo.

## 7. Alcance y límites de esta auditoría

Se confirmó que 2/docs/ contiene 257 archivos Markdown. Se completó un barrido léxico 257/257 buscando políticas reference-only y estados de revisión nativa; 12 fichas sin nota de precedencia se corrigieron. Una segunda pasada léxica 257/257 no encontró coincidencias sin nota de precedencia para los patrones buscados. La revisión semántica integral sigue pendiente. **No se declara completada una lectura semántica integral de los 257 documentos ni de toda la documentación de las tres áreas.** Los documentos históricos extensos y los registros de bitácora todavía pueden contener frases antiguas; deben conservarse con etiquetas de supersesión y se seguirán auditando por lotes.

No se descargó corpus, no se ejecutó entrenamiento y no se modificaron contadores de cobertura ni gates en esta tanda.

## 8. Próximos pasos obligatorios

1. Completar la auditoría por lotes de los 257 documentos de 2/docs/ y de las instrucciones raíz/área que gobiernan DATA-30.
2. Actualizar cada documento activo que presente reglas históricas como vigentes; mantener intactos los datos históricos y añadir notas de supersesión.
3. Migrar los guards npm de DATA-30 a controles propios por fuente/operación, sin debilitar los controles de RUNTIME-30.
4. Migrar el manifiesto, adaptador y auditor Wikisource del campo humano legado a evidencia DATA-189, manteniendo revisión de derechos por obra.
5. Ejecutar pruebas unitarias, auditor documental, typecheck/build y workflows sobre el HEAD final.
6. Solo después de que los entrypoints estén habilitados con controles legales/técnicos, realizar adquisiciones reales y medir progreso por idioma/tag hasta demostrar 30/30 y 97/97.
7. Mantener bloqueada la declaración de cobertura completa y la interpretación dependiente del corpus hasta que esa evidencia exista.

---
**Regla de honestidad:** ninguna nota, fixture, catálogo, prueba de código o permiso general se contará como adquisición real. Los informes deben distinguir siempre permiso, implementación, ejecución y resultado.
