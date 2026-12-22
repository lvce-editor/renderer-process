interface Listener {
  readonly params?: readonly unknown[]
}

type WheelCommandMap = ReadonlyMap<unknown, readonly number[]>

interface WheelCommands {
  readonly commands: WheelCommandMap
  speed: number
}

const views = new Map<number, WheelCommands>()

const sets = new Map<number | string, WheelCommandMap>()

const normalize = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 10 ? value : 1)

const getCommands = (listeners: readonly Listener[]): WheelCommandMap => {
  const commands = new Map<unknown, readonly number[]>()
  for (const { params = [] } of listeners) {
    const indices: number[] = []
    for (let i = 1; i < params.length; i++) {
      if (params[i] === 'event.deltaX' || params[i] === 'event.deltaY') indices.push(i)
    }
    if (indices.length > 0) commands.set(params[0], indices)
  }
  return commands
}

const setCommands = (uid: number, commands: WheelCommandMap | undefined, speed: unknown): void => {
  views.delete(uid)
  if (commands && commands.size > 0) views.set(uid, { commands, speed: normalize(speed) })
}

export const register = (uid: number, listeners: readonly Listener[], speed: unknown = 1): void => {
  setCommands(uid, getCommands(listeners), speed)
}

export const registerSet = (key: number | string, listeners: readonly Listener[]): void => {
  sets.set(key, getCommands(listeners))
}

export const setSet = (uid: number, key: number | string, speed: unknown = 1): void => {
  setCommands(uid, sets.get(key), speed)
}

export const set = (uid: number, speed: unknown): void => {
  const view = views.get(uid)
  if (view) view.speed = normalize(speed)
}

export const apply = (uid: number, args: readonly any[]): readonly any[] => {
  const view = views.get(uid)
  const indices = view?.commands.get(args[0])
  if (!view || !indices || view.speed === 1) return args
  const scaled = [...args]
  for (const index of indices) scaled[index] *= view.speed
  return scaled
}

export const dispose = (uid: number): void => {
  views.delete(uid)
}
