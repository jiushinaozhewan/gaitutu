import { useRef } from "react";
import { useAppStore, ImageItem } from "../store";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function ImageList(): JSX.Element {
  const {
    images,
    currentId,
    addImages,
    removeImage,
    clear,
    setCurrent,
    toggleSelected,
    selectAll,
  } = useAppStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePickFiles = (files: FileList | null): void => {
    if (!files) return;
    const items = Array.from(files).map((f) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: f.name,
      path: window.api?.getPathForFile(f) ?? "",
      size: f.size,
    }));
    addImages(items);
  };

  const allSelected = images.length > 0 && images.every((i) => i.selected);
  const someSelected = images.some((i) => i.selected);

  return (
    <aside className="flex flex-col w-60 border-r border-border bg-panel">
      <div className="flex gap-2 p-3 border-b border-border">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          + 添加图片
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => handlePickFiles(e.target.files)}
        />
      </div>

      {images.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 text-xs border-b border-border">
          <label className="flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={(e) => selectAll(e.target.checked)}
            />
            <span>全选</span>
          </label>
          <span className="text-neutral-500">
            {someSelected
              ? `已选 ${images.filter((i) => i.selected).length}`
              : ""}
          </span>
          <button
            onClick={clear}
            className="ml-auto text-neutral-500 hover:text-red-600"
            title="清空列表"
          >
            清空
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {images.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center text-sm text-neutral-400">
            <div className="text-4xl mb-2">📷</div>
            <div>把图片拖到这里</div>
            <div className="mt-1">或点击上方按钮添加</div>
          </div>
        ) : (
          <ul>
            {images.map((img) => (
              <ImageRow
                key={img.id}
                img={img}
                current={currentId === img.id}
                onPick={() => setCurrent(img.id)}
                onToggle={() => toggleSelected(img.id)}
                onRemove={() => removeImage(img.id)}
              />
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

function ImageRow({
  img,
  current,
  onPick,
  onToggle,
  onRemove,
}: {
  img: ImageItem;
  current: boolean;
  onPick: () => void;
  onToggle: () => void;
  onRemove: () => void;
}): JSX.Element {
  return (
    <li
      className={`flex items-center gap-2 px-3 py-2 text-sm border-b border-border cursor-pointer hover:bg-neutral-100 ${
        current ? "bg-blue-50" : ""
      }`}
      onClick={onPick}
    >
      <input
        type="checkbox"
        checked={img.selected}
        onClick={(e) => e.stopPropagation()}
        onChange={onToggle}
      />
      <div className="flex-1 min-w-0">
        <div className="truncate" title={img.name}>
          {img.name}
        </div>
        <div className="text-xs text-neutral-500">{formatSize(img.size)}</div>
      </div>
      <button
        className="text-neutral-400 hover:text-red-600 text-xs"
        title="移除"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        ✕
      </button>
    </li>
  );
}
