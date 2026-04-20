// 主进程 IPC 注册
// - image:process       单图处理（保留，简单场景用）
// - image:processBatch  批量处理，含进度推送与取消
// - image:cancel        取消某批次
// - dialog:chooseOutDir 弹出系统对话框选输出目录

import { ipcMain, dialog, BrowserWindow } from "electron";
import { dispatch, dispatchBatch } from "./lib/dispatcher";
import type { ProcessRequest, ProcessResult } from "./lib/image/types";

// 批次 ID → AbortController 的映射，用于取消
const activeBatches = new Map<string, AbortController>();

export function registerIpc(): void {
  ipcMain.handle(
    "image:process",
    (_e, req: ProcessRequest): Promise<ProcessResult> => {
      return dispatch(req);
    },
  );

  ipcMain.handle(
    "image:processBatch",
    async (
      e,
      payload: { batchId: string; requests: ProcessRequest[] },
    ): Promise<ProcessResult[]> => {
      const { batchId, requests } = payload;
      const ac = new AbortController();
      activeBatches.set(batchId, ac);
      try {
        return await dispatchBatch(requests, {
          signal: ac.signal,
          onProgress: (evt) => {
            // 窗口可能已关闭；保护一下
            if (!e.sender.isDestroyed()) {
              e.sender.send(`image:progress:${batchId}`, evt);
            }
          },
        });
      } finally {
        activeBatches.delete(batchId);
      }
    },
  );

  ipcMain.handle("image:cancel", (_e, batchId: string): boolean => {
    const ac = activeBatches.get(batchId);
    if (!ac) return false;
    ac.abort();
    return true;
  });

  ipcMain.handle("dialog:chooseOutDir", async (e): Promise<string | null> => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const result = await dialog.showOpenDialog(win ?? new BrowserWindow(), {
      title: "选择输出文件夹",
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });
}
