import {
  contextBridge,
  ipcRenderer,
  webUtils,
  IpcRendererEvent,
} from "electron";
import { electronAPI } from "@electron-toolkit/preload";
import type { ProcessRequest, ProcessResult } from "../main/lib/image/types";
import type { ProgressPhase } from "../main/lib/dispatcher";

const api = {
  getVersion: (): Promise<string> => ipcRenderer.invoke("app:version"),
  getPathForFile: (file: File): string => webUtils.getPathForFile(file),

  processImage: (req: ProcessRequest): Promise<ProcessResult> =>
    ipcRenderer.invoke("image:process", req),

  processBatch: (
    batchId: string,
    requests: ProcessRequest[],
  ): Promise<ProcessResult[]> =>
    ipcRenderer.invoke("image:processBatch", { batchId, requests }),

  cancelBatch: (batchId: string): Promise<boolean> =>
    ipcRenderer.invoke("image:cancel", batchId),

  // 订阅某批次的进度事件，返回取消订阅的函数
  onBatchProgress: (
    batchId: string,
    listener: (evt: ProgressPhase) => void,
  ): (() => void) => {
    const channel = `image:progress:${batchId}`;
    const handler = (_e: IpcRendererEvent, evt: ProgressPhase): void =>
      listener(evt);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  },

  chooseOutDir: (): Promise<string | null> =>
    ipcRenderer.invoke("dialog:chooseOutDir"),
};

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld("electron", electronAPI);
    contextBridge.exposeInMainWorld("api", api);
  } catch (error) {
    console.error(error);
  }
} else {
  // @ts-ignore fallback
  window.electron = electronAPI;
  // @ts-ignore fallback
  window.api = api;
}
