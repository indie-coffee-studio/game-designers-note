import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('desktop', {
  getState: () => ipcRenderer.invoke('desktop:get-state'),
  openNotes: () => ipcRenderer.invoke('desktop:open-notes'),
  openEditor: () => ipcRenderer.invoke('desktop:open-editor'),
  openBrowser: () => ipcRenderer.invoke('desktop:open-browser'),
  chooseWorkspace: () => ipcRenderer.invoke('desktop:choose-workspace'),
  restartServer: () => ipcRenderer.invoke('desktop:restart-server'),
  onState: (callback) => {
    const listener = (_event, state) => callback(state)
    ipcRenderer.on('desktop:state', listener)
    return () => ipcRenderer.removeListener('desktop:state', listener)
  },
})
