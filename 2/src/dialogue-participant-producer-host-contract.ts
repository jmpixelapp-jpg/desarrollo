/**
 * Comprobación de tipos del borde host sin importar fuentes de otras carpetas.
 *
 * El productor anfitrión declara una entrada que extiende el contexto mínimo
 * (incluye sus listas de intervenciones, segmentos y entidades) y un resultado
 * con assignments/status/processedInterventions. Esta comprobación asegura que
 * el contrato genérico del adaptador admite esa forma de función síncrona.
 */
import type {
  NarrativeDialogueParticipantProducerContext,
  NarrativeDialogueParticipantProducerInvocationDocument,
  NarrativeDialogueParticipantProducerResult
} from "./dialogue-participant-assignments-adapter.js";

interface HostResolutionInput extends NarrativeDialogueParticipantProducerContext {
  readonly interventions: readonly unknown[];
  readonly dialogueSegments: readonly unknown[];
  readonly entities: readonly unknown[];
  readonly baseOffset?: number;
  readonly maxAssignments?: number;
}

interface HostResolutionResult extends NarrativeDialogueParticipantProducerResult {
  readonly assignments: readonly unknown[];
}

type Assert<T extends true> = T;

type HostResolutionFunction = (
  input: HostResolutionInput
) => HostResolutionResult;

type ExpectedHostCallback =
  NarrativeDialogueParticipantProducerInvocationDocument<HostResolutionInput>["resolve"];

type HostInputExtendsMinimumContext = Assert<
  HostResolutionInput extends NarrativeDialogueParticipantProducerContext ? true : false
>;

type HostResultMatchesWireProjectionInput = Assert<
  HostResolutionResult extends NarrativeDialogueParticipantProducerResult ? true : false
>;

type HostFunctionFitsInjectedCallback = Assert<
  HostResolutionFunction extends ExpectedHostCallback ? true : false
>;

/** Export type-only symbol to retain this compile-time contract in declarations. */
export type NarrativeDialogueParticipantHostCompatibility = readonly [
  HostInputExtendsMinimumContext,
  HostResultMatchesWireProjectionInput,
  HostFunctionFitsInjectedCallback
];
