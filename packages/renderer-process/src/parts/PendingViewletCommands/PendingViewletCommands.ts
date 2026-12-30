interface PendingViewletCommandBatch {
  readonly commands: readonly (readonly unknown[])[]
  committed: boolean
  readonly focusVersion: number
  readonly uid: number
}

const pendingBatches = new Map<number, PendingViewletCommandBatch>()
const state = {
  nextTransactionId: 1,
}

export const queue = (uid: number, commands: readonly (readonly unknown[])[], focusVersion = 0): number => {
  const transactionId = state.nextTransactionId++
  pendingBatches.set(transactionId, { commands, committed: false, focusVersion, uid })
  return transactionId
}

export const hasPending = (uid: number): boolean => {
  for (const batch of pendingBatches.values()) {
    if (batch.uid === uid) {
      return true
    }
  }
  return false
}

export const getCommands = (uid: number): readonly (readonly unknown[])[] => {
  return pendingBatches
    .values()
    .filter((batch) => batch.uid === uid)
    .flatMap((batch) => batch.commands)
    .toArray()
}

// The batch has no commit of its own. It is taken together with the earlier batches of the view.
export const queueCommitted = (uid: number, commands: readonly (readonly unknown[])[], focusVersion = 0): void => {
  const transactionId = queue(uid, commands, focusVersion)
  pendingBatches.get(transactionId)!.committed = true
}

const focusCommands = new Set(['Viewlet.focus', 'Viewlet.focusElementByName', 'Viewlet.focusSelector', 'Viewlet.focusSelectorAfterRender'])

export const take = (uid: number, transactionId: number, focusVersion = 0): readonly (readonly unknown[])[] => {
  const batch = pendingBatches.get(transactionId)
  if (!batch) {
    // An allocated transaction may have been discarded with its view. Late or
    // duplicate commits are harmless and must not affect a recreated root.
    if (transactionId > 0 && transactionId < state.nextTransactionId) return []
    throw new Error(`pending viewlet command transaction not found: ${transactionId}`)
  }
  if (batch.uid !== uid) {
    throw new Error(`pending viewlet command transaction ${transactionId} belongs to ${batch.uid}, not ${uid}`)
  }
  batch.committed = true
  const commands: (readonly unknown[])[] = []
  for (const [pendingTransactionId, pendingBatch] of pendingBatches) {
    if (pendingBatch.uid !== uid) {
      continue
    }
    if (!pendingBatch.committed) {
      break
    }
    for (const command of pendingBatch.commands) {
      if (pendingBatch.focusVersion === focusVersion || !focusCommands.has(command[0] as string)) {
        commands.push(command)
      }
    }
    pendingBatches.delete(pendingTransactionId)
  }
  return commands
}

export const clear = (): void => {
  pendingBatches.clear()
  state.nextTransactionId = 1
}

export const dispose = (uid: number): void => {
  for (const [transactionId, batch] of pendingBatches) {
    if (batch.uid === uid) pendingBatches.delete(transactionId)
  }
}
