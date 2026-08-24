/**
 * Portal Desktop preload — 向页面暴露有限 API（无 nodeIntegration）
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('portalDesktop', {
  isDesktop: true,
  platform: process.platform,
  getInfo: () => ipcRenderer.invoke('portal:get-info'),
  openProduct: (product, url) => ipcRenderer.invoke('portal:open-product', { product, url }),
  showSurface: (surface, opts = {}) => ipcRenderer.invoke('portal:show-surface', { surface, ...opts }),
  focusPortal: (url) => ipcRenderer.invoke('portal:focus-portal', { url }),
  focusProduct: (product) => ipcRenderer.invoke('portal:focus-product', { product }),
  getServerUrl: () => ipcRenderer.invoke('portal:get-server-url'),
  testServerUrl: (url) => ipcRenderer.invoke('portal:test-server-url', { url }),
  setServerUrl: (url) => ipcRenderer.invoke('portal:set-server-url', { url }),
  openServerSetup: () => ipcRenderer.invoke('portal:show-server-setup'),
});
