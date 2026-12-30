import * as ScrollSpeed from '../ScrollSpeed/ScrollSpeed.ts'
import * as MeasureBidi from '../MeasureBidi/MeasureBidi.ts'
import * as EditorKeymap from '../EditorKeymap/EditorKeymap.ts'
import * as MenuViewport from '../MenuViewport/MenuViewport.ts'
import * as Tauri from '../Tauri/Tauri.ts'
import * as HotReload from '../HotReload/HotReload.ts'
import * as SessionReplay from '../SessionReplay/SessionReplay.ts'
import * as Audio from '../Audio/Audio.ts'
import * as ApplicationHost from '../ApplicationHost/ApplicationHost.ts'
import * as Clipboard_ from '../ClipBoard/ClipBoard.ts'
import * as ConfirmPrompt from '../ConfirmPrompt/ConfirmPrompt.ts'
import * as Css from '../Css/Css.ts'
import * as Developer from '../Developer/Developer.ts'
import * as DirectViewRpcRegistry from '../DirectViewRpcRegistry/DirectViewRpcRegistry.ts'
import * as DragAndDropWorker from '../DragAndDropWorker/DragAndDropWorker.ts'
import * as Download from '../Download/Download.ts'
import * as DropData from '../DropData/DropData.ts'
import * as FileHandles from '../FileHandles/FileHandles.ts'
import * as FilePicker from '../FilePicker/FilePicker.ts'
import * as FileSystem from '../FileSystem/FileSystem.ts'
import * as FileSystemHandle from '../FileSystemHandle/FileSystemHandle.ts'
import * as InitData from '../InitData/InitData.ts'
import * as IpcParent from '../IpcParent/IpcParent.ts'
import * as Layout from '../Layout/Layout.ts'
import * as Location from '../Location/Location.ts'
import * as MeasureTextBlockHeight from '../MeasureTextBlockHeight/MeasureTextBlockHeight.ts'
import * as MeasureTextHeight from '../MeasureTextHeight/MeasureTextHeight.ts'
import * as Meta from '../Meta/Meta.ts'
import * as ModernUi from '../ModernUi/ModernUi.ts'
import * as Notification from '../Notification/Notification.ts'
import * as ObjectUrl from '../ObjectUrl/ObjectUrl.ts'
import * as OffscreenCanvas from '../OffscreenCanvas/OffscreenCanvas.ts'
import * as Menu from '../OldMenu/Menu.ts'
import * as OpenUrl from '../Open/Open.ts'
import * as Performance from '../Performance/Performance.ts'
import * as PreloadPendingIcons from '../PreloadPendingIcons/PreloadPendingIcons.ts'
import * as Prompt from '../Prompt/Prompt.ts'
import * as ScreenCapture from '../ScreenCapture/ScreenCapture.ts'
import * as TestFramework from '../TestFrameWork/TestFrameWork.ts'
import * as Transferrable from '../Transferrable/Transferrable.ts'
import * as TypeAhead from '../TypeAhead/TypeAhead.ts'
import * as Viewlet from '../Viewlet/Viewlet.ts'
import * as WebStorage from '../WebStorage/WebStorage.ts'
import * as WebStorageChanges from '../WebStorageChanges/WebStorageChanges.ts'
import * as Window from '../Window/Window.ts'
import * as Favicon from '../Favicon/Favicon.ts'
import * as WindowTitle from '../WindowTitle/WindowTitle.ts'
import * as KeyBindings from '../KeyBindings/KeyBindings.ts'
import * as PointerCapture from '../PointerCapture/PointerCapture.ts'
import * as PersistentFileHandle from '../PersistentFileHandle/PersistentFileHandle.ts'
import * as GetFilePathElectron from '../GetFilePathElectron/GetFilePathElectron.ts'
import * as HandleMessagePort from '../HandleMessagePort/HandleMessagePort.ts'
import * as RendererWorkerCommands from '../RendererWorkerCommands/RendererWorkerCommands.ts'
import * as WebView from '../WebView/WebView.ts'
import * as WebRtc from '../WebRtc/WebRtc.ts'
import * as VirtualDom from '../VirtualDom/VirtualDom.ts'
import * as Workers from '../Workers/Workers.ts'

export const commandMap = {
  'ApplicationHost.fileSaved': ApplicationHost.fileSaved,
  'Audio.play': Audio.play,
  'ClipBoard.execCopy': Clipboard_.execCopy,
  'ClipBoard.read': Clipboard_.read,
  'ClipBoard.readImage': Clipboard_.readImage,
  'ClipBoard.readText': Clipboard_.readText,
  'ClipBoard.write': Clipboard_.write,
  'ClipBoard.writeImage': Clipboard_.writeImage,
  'ClipBoard.writeText': Clipboard_.writeText,
  'ConfirmPrompt.prompt': ConfirmPrompt.confirm,
  'Css.addCssStyleSheet': Css.addCssStyleSheet,
  'Css.getSelectionText': Css.getSelectionText,
  'Css.removeCssStyleSheet': Css.removeCssStyleSheet,
  'Developer.showState': Developer.showState,
  'DirectView.getFocusedUid': DirectViewRpcRegistry.getFocusedViewUid,
  'DirectView.getUid': DirectViewRpcRegistry.getViewUid,
  'Download.downloadFile': Download.downloadFile,
  'DragAndDrop.handleMessagePort': DragAndDropWorker.handleMessagePort,
  'DropData.get': DropData.get,
  'EditorKeymap.register': EditorKeymap.register,
  'EditorKeymap.remove': EditorKeymap.remove,
  'Favicon.set': Favicon.set,
  'FileHandles.get': FileHandles.get,
  'FilePicker.showDirectoryPicker': FilePicker.showDirectoryPicker,
  'FilePicker.showFilePicker': FilePicker.showFilePicker,
  'FilePicker.showSaveFilePicker': FilePicker.showSaveFilePicker,
  'FileSystem.writeFile': FileSystem.writeFile,
  'FileSystemHandle.addFileHandle': FileSystemHandle.addFileHandle,
  'FileSystemHandle.getFilePathElectron': GetFilePathElectron.getFilePathElectron,
  'FileSystemHandle.requestPermission': FileSystemHandle.requestPermission,
  'GetFilePathElectron.getFilePathElectron': GetFilePathElectron.getFilePathElectron,
  'HandleMessagePort.handleMessagePort': HandleMessagePort.handleMessagePort,
  'HotReload.getStatus': HotReload.getStatus,
  'HotReload.request': HotReload.request,
  'InitData.getInitData': InitData.getInitData,
  'IpcParent.create': IpcParent.create,
  'IpcParent.dispose': IpcParent.dispose,
  'KeyBindings.setIdentifiers': KeyBindings.setIdentifiers,
  'Layout.getBounds': Layout.getBounds,
  'Location.getHref': Location.getHref,
  'Location.getPathName': Location.getPathName,
  'Location.hydrate': Location.hydrate,
  'Location.setHash': Location.setHash,
  'Location.setPathName': Location.setPathName,
  'Location.setWorkspaceUri': Location.setWorkspaceUri,
  'Main.openUri': RendererWorkerCommands.openUri,
  'MeasureBidi.measurePrefix': MeasureBidi.measurePrefix,
  'MeasureTextBlockHeight.measureTextBlockHeight': MeasureTextBlockHeight.measureTextBlockHeight,
  'MeasureTextHeight.measureTextHeight': MeasureTextHeight.measureTextHeight,
  'Menu.focusIndex': Menu.focusIndex,
  'Menu.getViewport': MenuViewport.getMenuViewport,
  'Menu.hide': Menu.hide,
  'Menu.hideSubMenu': Menu.hideSubmenu,
  'Menu.showControlled': Menu.showControlled,
  'Menu.showMenu': Menu.showMenu,
  'Meta.setThemeColor': Meta.setThemeColor,
  'Notification.create': Notification.create,
  'Notification.createWithOptions': Notification.createWithOptions,
  'Notification.dispose': Notification.dispose,
  'Notification.showWithOptions': Notification.showWithOptions,
  'Notification.update': Notification.update,
  'ObjectUrl.create': ObjectUrl.createObjectUrl,
  'ObjectUrl.revoke': ObjectUrl.revokeObjectUrl,
  'OffscreenCanvas.create': OffscreenCanvas.create,
  'OffscreenCanvas.create2': OffscreenCanvas.create2,
  'OffscreenCanvas.createForPreview': OffscreenCanvas.createForPreview,
  'Open.openUrl': OpenUrl.openUrl,
  'Open.redirectToUrl': OpenUrl.redirectToUrl,
  'Open.replaceUrl': OpenUrl.replaceUrl,
  'Performance.getMemory': Performance.getMemory,
  'Performance.measureUserAgentSpecificMemory': Performance.measureUserAgentSpecificMemory,
  'PersistentFileHandle.addHandle': PersistentFileHandle.addHandle,
  'PointerCapture.mock': PointerCapture.mock,
  'PointerCapture.unmock': PointerCapture.unmock,
  'Prompt.prompt': Prompt.prompt,
  'ScreenCapture.start': ScreenCapture.start,
  'SessionReplay.configure': SessionReplay.configure,
  'SessionReplay.configureProxy': SessionReplay.configureProxy,
  'SessionReplay.flush': SessionReplay.flush,
  'SessionReplay.getSession': SessionReplay.getSession,
  'SessionReplay.getStatus': SessionReplay.getStatus,
  'SessionReplay.openLocalFile': SessionReplay.openLocalFile,
  'Tauri.isAvailable': Tauri.isAvailable,
  'Tauri.openFolder': Tauri.openFolder,
  'Tauri.openNewWindow': Tauri.openNewWindow,
  'Tauri.toggleDevtools': Tauri.toggleDevtools,
  'TestFrameWork.checkConditionError': TestFramework.checkConditionError,
  'TestFrameWork.checkMultiElementCondition': TestFramework.checkMultiElementCondition,
  'TestFrameWork.checkSingleElementCondition': TestFramework.checkSingleElementCondition,
  'TestFrameWork.createDropSession': TestFramework.createDropSession,
  'TestFrameWork.performAction': TestFramework.performAction,
  'TestFrameWork.performAction2': TestFramework.performAction2,
  'TestFrameWork.performKeyBoardAction': TestFramework.performKeyboardAction,
  'TestFrameWork.showOverlay': TestFramework.showOverlay,
  'TestFrameWork.showTestResults': TestFramework.showTestResults,
  'TestFrameWork.toMatchScreenShot': TestFramework.toMatchScreenShot,
  'TestFrameWork.transfer': Transferrable.transfer,
  'TestFrameWork.transferToWebView': Transferrable.transferToWebView,
  'TypeAhead.begin': TypeAhead.begin,
  'TypeAhead.end': TypeAhead.end,
  'Viewlet.addKeyBindings': Viewlet.addKeyBindings,
  'Viewlet.appendViewlet': Viewlet.appendViewlet,
  'Viewlet.dispose': Viewlet.dispose,
  'Viewlet.executeCommands': Viewlet.executeCommands,
  'Viewlet.focus': Viewlet.focus,
  'Viewlet.focusElementByName': Viewlet.focusElementByName,
  'Viewlet.focusSelector': Viewlet.focusSelector,
  'Viewlet.focusSelectorAfterRender': Viewlet.focusSelectorAfterRender,
  'Viewlet.getComponentDom': Viewlet.getComponentDom,
  'Viewlet.getDragData': Viewlet.getDragData,
  'Viewlet.handleError': Viewlet.handleError,
  'Viewlet.invoke': Viewlet.invoke,
  'Viewlet.loadModule': Viewlet.loadModule,
  'Viewlet.preloadPendingIcons': PreloadPendingIcons.preloadPendingIcons,
  'Viewlet.queueCommands': Viewlet.queueCommands,
  'Viewlet.refresh': Viewlet.refresh,
  'Viewlet.registerEventListeners': Viewlet.registerEventListeners,
  'Viewlet.registerEventListenerSet': Viewlet.registerEventListenerSet,
  'Viewlet.removeKeyBindings': Viewlet.removeKeyBindings,
  'Viewlet.scrollSelectorBy': Viewlet.scrollSelectorBy,
  'Viewlet.scrollSelectorIntoView': Viewlet.scrollSelectorIntoView,
  'Viewlet.send': Viewlet.invoke,
  'Viewlet.sendMultiple': Viewlet.sendMultiple,
  'Viewlet.setBounds': Viewlet.setBounds,
  'Viewlet.setComponentDom': Viewlet.setComponentDom,
  'Viewlet.setScrollSpeed': ScrollSpeed.set,
  'Viewlet.show': Viewlet.show,
  'VirtualDom.configure': VirtualDom.configure,
  'WebRtc.readMicLevels': WebRtc.readMicLevels,
  'WebRtc.setRemoteDescription': WebRtc.setRemoteDescription,
  'WebRtc.startWebRtcAudioStream': WebRtc.startWebRtcAudioStream,
  'WebRtc.stopWebRtcAudioStream': WebRtc.stopWebRtcAudioStream,
  'WebStorage.clear': WebStorage.clear,
  'WebStorage.getAll': WebStorage.getAll,
  'WebStorage.getItem': WebStorage.getItem,
  'WebStorage.getItems': WebStorage.getItems,
  'WebStorage.observeChanges': WebStorageChanges.observeChanges,
  'WebStorage.setItem': WebStorage.setItem,
  'WebStorage.setJsonObjects': WebStorage.setJsonObjects,
  'WebView.appendOnly': WebView.appendOnly,
  'WebView.create': WebView.create,
  'WebView.dispose': WebView.dispose,
  'WebView.load': WebView.load,
  'WebView.loadOnly': WebView.loadOnly,
  'WebView.setPort': WebView.setPort,
  'Window.canClose': Window.canClose,
  'Window.captureBrowserAddress': Window.captureBrowserAddress,
  'Window.close': Window.close,
  'Window.focusBrowserAddress': Window.focusBrowserAddress,
  'Window.handleBrowserFullWidthGesture': Window.handleBrowserFullWidthGesture,
  'Window.handleFullScreenChange': Window.handleFullScreenChange,
  'Window.maximize': Window.maximize,
  'Window.minimize': Window.minimize,
  'Window.onVisibilityChange': Window.onVisibilityChange,
  'Window.prepareClose': Window.prepareClose,
  'Window.reload': Window.reload,
  'Window.rememberBrowserParent': Window.rememberBrowserParent,
  'Window.restoreBrowserParent': Window.restoreBrowserParent,
  'Window.restoreCodingFocus': Window.restoreCodingFocus,
  'Window.revealBrowserTab': Window.revealBrowserTab,
  'Window.toggleFullScreen': Window.toggleFullScreen,
  'Window.unmaximize': Window.unmaximize,
  'WindowTitle.set': WindowTitle.set,
  'Workbench.setModernUi': ModernUi.setModernUi,
  'Workers.getWorkers': Workers.getWorkers,
  'Workers.terminate': Workers.terminate,
  'Workspace.setUri': RendererWorkerCommands.setUri,
}
