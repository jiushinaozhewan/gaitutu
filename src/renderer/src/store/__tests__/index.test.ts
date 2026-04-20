import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "../index";

function mk(id: string, path = `C:\\img\\${id}.jpg`, size = 1024) {
  return { id, name: `${id}.jpg`, path, size };
}

describe("useAppStore", () => {
  beforeEach(() => {
    useAppStore.setState({
      images: [],
      currentId: null,
      activeTool: "resize",
    });
  });

  it("添加图片时去重（相同 path 不重复添加）", () => {
    const store = useAppStore.getState();
    store.addImages([mk("a"), mk("b")]);
    store.addImages([mk("a"), mk("c")]); // 'a' path 相同应被跳过
    const names = useAppStore
      .getState()
      .images.map((i) => i.id)
      .sort();
    expect(names).toEqual(["a", "b", "c"]);
  });

  it("首次添加图片自动设置 currentId", () => {
    useAppStore.getState().addImages([mk("a"), mk("b")]);
    expect(useAppStore.getState().currentId).toBe("a");
  });

  it("新增图片默认选中", () => {
    useAppStore.getState().addImages([mk("a")]);
    expect(useAppStore.getState().images[0].selected).toBe(true);
  });

  it("toggleSelected 反转选中态", () => {
    useAppStore.getState().addImages([mk("a")]);
    useAppStore.getState().toggleSelected("a");
    expect(useAppStore.getState().images[0].selected).toBe(false);
    useAppStore.getState().toggleSelected("a");
    expect(useAppStore.getState().images[0].selected).toBe(true);
  });

  it("selectAll(false) 取消全部，selectAll(true) 全部选中", () => {
    useAppStore.getState().addImages([mk("a"), mk("b"), mk("c")]);
    useAppStore.getState().selectAll(false);
    expect(useAppStore.getState().images.every((i) => !i.selected)).toBe(true);
    useAppStore.getState().selectAll(true);
    expect(useAppStore.getState().images.every((i) => i.selected)).toBe(true);
  });

  it("removeImage 移除并在删除当前项时回退 currentId", () => {
    useAppStore.getState().addImages([mk("a"), mk("b")]);
    useAppStore.getState().setCurrent("a");
    useAppStore.getState().removeImage("a");
    const s = useAppStore.getState();
    expect(s.images.map((i) => i.id)).toEqual(["b"]);
    expect(s.currentId).toBe("b");
  });

  it("删除非当前项不改变 currentId", () => {
    useAppStore.getState().addImages([mk("a"), mk("b")]);
    useAppStore.getState().setCurrent("a");
    useAppStore.getState().removeImage("b");
    expect(useAppStore.getState().currentId).toBe("a");
  });

  it("clear 清空列表与 currentId", () => {
    useAppStore.getState().addImages([mk("a")]);
    useAppStore.getState().clear();
    const s = useAppStore.getState();
    expect(s.images).toEqual([]);
    expect(s.currentId).toBeNull();
  });

  it("setActiveTool 正确切换当前工具", () => {
    useAppStore.getState().setActiveTool("idPhoto");
    expect(useAppStore.getState().activeTool).toBe("idPhoto");
    useAppStore.getState().setActiveTool("compress");
    expect(useAppStore.getState().activeTool).toBe("compress");
  });

  it("setCurrent 可以设为 null", () => {
    useAppStore.getState().addImages([mk("a")]);
    useAppStore.getState().setCurrent(null);
    expect(useAppStore.getState().currentId).toBeNull();
  });

  it("setOutDir 设置/清空输出目录", () => {
    useAppStore.getState().setOutDir("D:/out");
    expect(useAppStore.getState().outDir).toBe("D:/out");
    useAppStore.getState().setOutDir(null);
    expect(useAppStore.getState().outDir).toBeNull();
  });

  it("patchParams 部分更新各工具参数", () => {
    useAppStore.getState().patchParams("resize", { width: 800 });
    expect(useAppStore.getState().toolParams.resize.width).toBe(800);
    // 其他字段保留
    expect(useAppStore.getState().toolParams.resize.fit).toBe("inside");

    useAppStore.getState().patchParams("compress", { targetKB: 100 });
    expect(useAppStore.getState().toolParams.compress.targetKB).toBe(100);

    useAppStore.getState().patchParams("rotate", { degrees: 180 });
    expect(useAppStore.getState().toolParams.rotate.degrees).toBe(180);
  });

  it("setProcessing 切换处理中状态", () => {
    useAppStore.getState().setProcessing(true);
    expect(useAppStore.getState().processing).toBe(true);
    useAppStore.getState().setProcessing(false);
    expect(useAppStore.getState().processing).toBe(false);
  });

  it("setLastResults 写入与替换", () => {
    useAppStore.getState().setLastResults([
      {
        id: "1",
        ok: true,
        dstPath: "D:/out/a.jpg",
        bytesIn: 100,
        bytesOut: 50,
        durationMs: 10,
        srcName: "a.jpg",
      },
    ]);
    expect(useAppStore.getState().lastResults).toHaveLength(1);
    useAppStore.getState().setLastResults([]);
    expect(useAppStore.getState().lastResults).toEqual([]);
  });

  it("startBatch 重置批次状态并开启 processing", () => {
    useAppStore.getState().startBatch("b1", 5);
    const s = useAppStore.getState();
    expect(s.batchId).toBe("b1");
    expect(s.batchTotal).toBe(5);
    expect(s.batchDone).toBe(0);
    expect(s.processing).toBe(true);
    expect(s.batchProcessingIds.size).toBe(0);
  });

  it("onItemProcessing 标记正在处理的项", () => {
    useAppStore.getState().startBatch("b1", 3);
    useAppStore.getState().onItemProcessing("a");
    useAppStore.getState().onItemProcessing("b");
    expect(useAppStore.getState().batchProcessingIds.has("a")).toBe(true);
    expect(useAppStore.getState().batchProcessingIds.has("b")).toBe(true);
  });

  it("onItemDone 移出 processing 并累加 batchDone", () => {
    useAppStore.getState().startBatch("b1", 2);
    useAppStore.getState().onItemProcessing("a");
    useAppStore.getState().onItemDone("a");
    const s = useAppStore.getState();
    expect(s.batchProcessingIds.has("a")).toBe(false);
    expect(s.batchDone).toBe(1);
  });

  it("endBatch 清空批次状态并结束 processing", () => {
    useAppStore.getState().startBatch("b1", 3);
    useAppStore.getState().onItemProcessing("a");
    useAppStore.getState().endBatch();
    const s = useAppStore.getState();
    expect(s.batchId).toBeNull();
    expect(s.batchProcessingIds.size).toBe(0);
    expect(s.processing).toBe(false);
  });
});
