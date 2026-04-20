import { ElectronAPI } from "@electron-toolkit/preload";
import type { ProcessRequest, ProcessResult } from "../main/lib/image/types";
import type { ProgressPhase } from "../main/lib/dispatcher";

declare global {
  interface Window {
    electron: ElectronAPI;
    api: {
      getVersion: () => Promise<string>;
      getPathForFile: (file: File) => string;
      processImage: (req: ProcessRequest) => Promise<ProcessResult>;
      processBatch: (
        batchId: string,
        requests: ProcessRequest[],
      ) => Promise<ProcessResult[]>;
      cancelBatch: (batchId: string) => Promise<boolean>;
      onBatchProgress: (
        batchId: string,
        listener: (evt: ProgressPhase) => void,
      ) => () => void;
      chooseOutDir: () => Promise<string | null>;
    };
  }
}

export {};
