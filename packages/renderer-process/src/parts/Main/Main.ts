import * as SessionReplay from '../SessionReplay/SessionReplay.ts'
import * as StartupAppearance from '../StartupAppearance/StartupAppearance.ts'
import { commandMap } from '../CommandMap/CommandMap.ts'
import { commandMapRef } from '../CommandMapRef/CommandMapRef.ts'
import * as ErrorHandling from '../ErrorHandling/ErrorHandling.ts'
import * as LaunchWorkers from '../LaunchWorkers/LaunchWorkers.ts'
import * as RendererWorkerTrace from '../RendererWorkerTrace/RendererWorkerTrace.ts'
import * as Result from '../Result/Result.ts'
import * as ViewletColorPicker from '../ViewletColorPicker/ViewletColorPicker.ts'
import * as ViewletEditorCodeGenerator from '../ViewletEditorCodeGenerator/ViewletEditorCodeGenerator.ts'
import * as ViewletEditorCompletion from '../ViewletEditorCompletion/ViewletEditorCompletion.ts'
import * as ViewletEditorCompletionDetails from '../ViewletEditorCompletionDetails/ViewletEditorCompletionDetails.ts'
import * as ViewletEditorHover from '../ViewletEditorHover/ViewletEditorHover.ts'
import * as ViewletEditorRename from '../ViewletEditorRename/ViewletEditorRename.ts'
import * as ViewletEditorSourceActions from '../ViewletEditorSourceActions/ViewletEditorSourceActions.ts'
import * as ViewletFindWidget from '../ViewletFindWidget/ViewletFindWidget.ts'
import * as ViewletModuleId from '../ViewletModuleId/ViewletModuleId.ts'
import * as ViewletState from '../ViewletState/ViewletState.ts'
import * as ViewletEventRouter from '../ViewletEventRouter/ViewletEventRouter.ts'
import * as ViewletTitleBar from '../ViewletTitleBar/ViewletTitleBar.ts'
import * as VirtualDom from '../VirtualDom/VirtualDom.ts'
import * as WindowListeners from '../WindowListeners/WindowListeners.ts'

export const main = async () => {
  StartupAppearance.initialize()
  if (await SessionReplay.initializeLayout(location.href)) return
  RendererWorkerTrace.initialize(location.search)
  Object.assign(commandMapRef, commandMap)
  WindowListeners.enable(window)
  ViewletState.state.modules[ViewletModuleId.ColorPicker] = ViewletColorPicker
  ViewletState.state.modules[ViewletModuleId.EditorCodeGenerator] = ViewletEditorCodeGenerator
  ViewletState.state.modules[ViewletModuleId.EditorCompletion] = ViewletEditorCompletion
  ViewletState.state.modules[ViewletModuleId.EditorCompletionDetails] = ViewletEditorCompletionDetails
  ViewletState.state.modules[ViewletModuleId.EditorHover] = ViewletEditorHover
  ViewletState.state.modules[ViewletModuleId.EditorRename] = ViewletEditorRename
  ViewletState.state.modules[ViewletModuleId.EditorSourceActions] = ViewletEditorSourceActions
  ViewletState.state.modules[ViewletModuleId.FindWidget] = ViewletFindWidget
  ViewletState.state.modules[ViewletModuleId.TitleBar] = ViewletTitleBar
  // TODO this is discovered very late
  const launchWorkersResult = await LaunchWorkers.launchWorkers()
  if (Result.isError(launchWorkersResult)) {
    await ErrorHandling.handleError(launchWorkersResult.error, true)
    return
  }
  VirtualDom.setIpc(ViewletEventRouter as Parameters<typeof VirtualDom.setIpc>[0])
}
