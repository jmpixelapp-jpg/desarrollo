/**
 * Reusable black-box conformance checks for a host implementation of
 * NarrativeActionRelationGraphHistoryStoragePort.
 *
 * The caller must return independent client handles over the same backing
 * store. For crash/restart durability, call this factory after reopening the
 * real backend in a separate process as an additional integration test.
 */
function invariant(condition, message) {
  if (!condition) throw new Error("Storage port conformance: " + message);
}

function isRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function canonical(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  return "{" + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ":" + canonical(value[key])
  ).join(",") + "}";
}

function assertPort(port, label) {
  invariant(isRecord(port), label + " debe devolver un objeto de puerto.");
  invariant(typeof port.read === "function", label + " no implementa read().");
  invariant(typeof port.compareAndSwap === "function", label + " no implementa compareAndSwap().");
}

function assertToken(value, label) {
  invariant(typeof value === "string" && value.length > 0 && value.length <= 512 &&
    value.trim() === value, label + " debe ser un token opaco no vacío y acotado.");
}

function assertKeys(value, expected, label) {
  const ownKeys = Reflect.ownKeys(value);
  invariant(ownKeys.every(key => typeof key === "string"),
    label + " no admite claves Symbol.");
  const actual = ownKeys.slice().sort();
  const wanted = [...expected].sort();
  invariant(actual.length === wanted.length && actual.every((key, index) => key === wanted[index]),
    label + " contiene campos distintos a los definidos por el contrato.");
  for (const key of actual) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    invariant(descriptor && descriptor.enumerable && "value" in descriptor,
      label + " no admite getters/setters ni propiedades no enumerables.");
  }
}

function assertReadResult(result, expectedStatus, label) {
  invariant(isRecord(result), label + " debe devolver un objeto plano.");
  if (expectedStatus === "not-found") {
    assertKeys(result, ["status", "versionToken"], label);
    invariant(result.status === "not-found", label + " devolvió status inesperado.");
    invariant(result.versionToken === null, label + " not-found debe usar versionToken null.");
    return;
  }
  assertKeys(result, ["status", "versionToken", "state"], label);
  invariant(result.status === "found", label + " devolvió status inesperado.");
  assertToken(result.versionToken, label + ".versionToken");
  invariant(isRecord(result.state), label + " found debe incluir un estado JSON de objeto.");
}

function assertCommit(result, expectedStatus, label) {
  invariant(isRecord(result), label + " debe devolver un objeto.");
  if (expectedStatus === "conflict") {
    assertKeys(result, ["status"], label);
    invariant(result.status === "conflict", label + " devolvió status inesperado.");
    return;
  }
  assertKeys(result, ["status", "versionToken"], label);
  invariant(result.status === "committed", label + " devolvió status inesperado.");
  assertToken(result.versionToken, label + ".versionToken");
}

function emptyHistory(projectId) {
  return {
    contractVersion: "1.0.0",
    projectId,
    lastSequence: 0,
    entries: []
  };
}

function validProjectId(value, label) {
  invariant(typeof value === "string" && value.length >= 1 && value.length <= 256 &&
    value.trim() === value, label + " debe ser un projectId válido.");
  return value;
}

/**
 * Executes read, commit, token rotation, independent-client visibility,
 * cross-project isolation, stale-write rejection and simultaneous CAS checks.
 *
 * createClient() must return a new client instance each time, connected to
 * the same persistent backing store. projectIdPrefix must be unique per run.
 */
export async function runNarrativeActionRelationGraphHistoryStoragePortConformance(input) {
  invariant(isRecord(input), "input debe ser un objeto.");
  invariant(typeof input.createClient === "function", "createClient() es obligatorio.");
  const prefix = validProjectId(
    input.projectIdPrefix ?? "narrative-history-conformance",
    "projectIdPrefix"
  );
  const projectA = prefix + ":primary";
  const projectB = prefix + ":isolated";
  validProjectId(projectA, "projectId principal");
  validProjectId(projectB, "projectId aislado");

  const clientA = await input.createClient();
  const clientB = await input.createClient();
  assertPort(clientA, "clientA");
  assertPort(clientB, "clientB");
  invariant(clientA !== clientB, "createClient() debe entregar instancias de cliente independientes.");

  const checks = [];

  // A newly observed project must not inherit another project's record.
  const initial = await clientA.read(projectA);
  assertReadResult(initial, "not-found", "lectura inicial proyecto A");
  const isolatedInitial = await clientB.read(projectB);
  assertReadResult(isolatedInitial, "not-found", "lectura inicial proyecto B");
  checks.push("isolated-project-initial-read");

  // The first null-token CAS creates exactly one project-scoped record.
  const initialState = emptyHistory(projectA);
  const firstCommit = await clientA.compareAndSwap({
    contractVersion: "1.0.0",
    projectId: projectA,
    expectedVersionToken: null,
    nextState: initialState
  });
  assertCommit(firstCommit, "committed", "primer CAS");
  invariant(firstCommit.versionToken !== initial.versionToken,
    "el primer commit debe crear un token distinto del token null.");
  const readAfterCommit = await clientA.read(projectA);
  assertReadResult(readAfterCommit, "found", "lectura tras commit");
  invariant(readAfterCommit.versionToken === firstCommit.versionToken,
    "read debe devolver el token del último commit.");
  invariant(canonical(readAfterCommit.state) === canonical(initialState),
    "read debe devolver el estado completo escrito.");
  checks.push("atomic-create-and-complete-state-readback");

  // A second client handle must observe the same durable project record.
  const reopenedClient = await input.createClient();
  assertPort(reopenedClient, "reopenedClient");
  invariant(reopenedClient !== clientA && reopenedClient !== clientB,
    "createClient() debe entregar una instancia nueva para cada handle.");
  const reopened = await reopenedClient.read(projectA);
  assertReadResult(reopened, "found", "lectura desde cliente independiente");
  invariant(reopened.versionToken === firstCommit.versionToken &&
    canonical(reopened.state) === canonical(initialState),
  "un cliente independiente no observa el último estado/token persistido.");
  checks.push("independent-client-readback");

  // Project B can be written without exposing or replacing project A.
  const projectBState = emptyHistory(projectB);
  const projectBCommit = await clientB.compareAndSwap({
    contractVersion: "1.0.0",
    projectId: projectB,
    expectedVersionToken: null,
    nextState: projectBState
  });
  assertCommit(projectBCommit, "committed", "CAS proyecto B");
  const projectAUnchanged = await clientA.read(projectA);
  assertReadResult(projectAUnchanged, "found", "relectura proyecto A");
  invariant(projectAUnchanged.versionToken === firstCommit.versionToken &&
    canonical(projectAUnchanged.state) === canonical(initialState),
  "una escritura del proyecto B modificó el proyecto A.");
  checks.push("project-isolation");

  // A successful commit must rotate the opaque token. The payload is kept
  // valid and identical so this isolates token behavior from graph semantics.
  const secondCommit = await clientA.compareAndSwap({
    contractVersion: "1.0.0",
    projectId: projectA,
    expectedVersionToken: firstCommit.versionToken,
    nextState: initialState
  });
  assertCommit(secondCommit, "committed", "segundo CAS");
  invariant(secondCommit.versionToken !== firstCommit.versionToken,
    "un commit exitoso reutilizó el token anterior.");
  checks.push("version-token-rotation");

  // A stale token must conflict and leave the committed state untouched.
  const staleResult = await clientB.compareAndSwap({
    contractVersion: "1.0.0",
    projectId: projectA,
    expectedVersionToken: firstCommit.versionToken,
    nextState: emptyHistory(projectA)
  });
  assertCommit(staleResult, "conflict", "CAS con token obsoleto");
  const afterStale = await clientA.read(projectA);
  assertReadResult(afterStale, "found", "lectura tras conflicto obsoleto");
  invariant(afterStale.versionToken === secondCommit.versionToken &&
    canonical(afterStale.state) === canonical(initialState),
  "un CAS obsoleto alteró el estado persistido.");
  checks.push("stale-token-rejected-without-write");

  // Two clients reading the same token must never both win the same CAS race.
  const raceBase = await clientA.read(projectA);
  assertReadResult(raceBase, "found", "lectura base de carrera");
  const raceStateOne = emptyHistory(projectA);
  const raceStateTwo = emptyHistory(projectA);
  const raceResults = await Promise.all([
    clientA.compareAndSwap({
      contractVersion: "1.0.0",
      projectId: projectA,
      expectedVersionToken: raceBase.versionToken,
      nextState: raceStateOne
    }),
    clientB.compareAndSwap({
      contractVersion: "1.0.0",
      projectId: projectA,
      expectedVersionToken: raceBase.versionToken,
      nextState: raceStateTwo
    })
  ]);
  const committed = raceResults.filter(result => result?.status === "committed");
  const conflicts = raceResults.filter(result => result?.status === "conflict");
  invariant(committed.length === 1 && conflicts.length === 1,
    "una carrera con el mismo token debe producir exactamente un committed y un conflict.");
  const afterRace = await reopenedClient.read(projectA);
  assertReadResult(afterRace, "found", "lectura tras carrera CAS");
  invariant(afterRace.versionToken === committed[0].versionToken,
    "el estado final no conserva el token del único ganador de la carrera.");
  checks.push("simultaneous-cas-single-winner");

  // The host must not allow a state whose embedded project differs from the
  // storage key. Either a clear rejection or conflict is safe; commit is not.
  let foreignOutcome = "rejected";
  try {
    const foreignResult = await clientA.compareAndSwap({
      contractVersion: "1.0.0",
      projectId: projectA,
      expectedVersionToken: afterRace.versionToken,
      nextState: emptyHistory(projectB)
    });
    if (foreignResult?.status === "committed") foreignOutcome = "committed";
    else if (foreignResult?.status === "conflict") foreignOutcome = "conflict";
    else foreignOutcome = "invalid";
  } catch {
    foreignOutcome = "rejected";
  }
  invariant(foreignOutcome === "rejected" || foreignOutcome === "conflict",
    "el host confirmó estado de un proyecto distinto bajo la clave del proyecto A.");
  const afterForeign = await reopenedClient.read(projectA);
  assertReadResult(afterForeign, "found", "lectura tras intento cross-project");
  invariant(afterForeign.versionToken === afterRace.versionToken &&
    canonical(afterForeign.state) === canonical(afterRace.state),
  "un intento de escritura cross-project modificó el proyecto A.");
  checks.push("cross-project-state-rejected");

  return Object.freeze({
    contractVersion: "1.0.0",
    projectIdPrefix: prefix,
    checks: Object.freeze(checks),
    passed: checks.length
  });
}
