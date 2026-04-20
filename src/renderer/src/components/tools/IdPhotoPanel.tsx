import { useAppStore } from "../../store";
import { Field, NumberInput, Select, Section } from "./fields";

// 尺寸预设（与 main/lib/image/id-photo-presets.ts 保持一致）
const PRESET_OPTIONS = [
  { label: "一寸 (25×35mm · 295×413)", value: "one-inch" },
  { label: "小一寸 (22×32mm · 260×378)", value: "small-one-inch" },
  { label: "二寸 (35×49mm · 413×579)", value: "two-inch" },
  { label: "护照 (33×48mm · 390×567)", value: "passport" },
  { label: "公务员 (26×32mm · 307×378)", value: "civil-servant" },
  { label: "驾驶证 (22×32mm · 260×378)", value: "driver-license" },
];

const STANDARD_COLORS = [
  { label: "白底", hex: "#FFFFFF" },
  { label: "蓝底", hex: "#438EDB" },
  { label: "红底", hex: "#D93B3B" },
];

export default function IdPhotoPanel(): JSX.Element {
  const p = useAppStore((s) => s.toolParams.idPhoto);
  const patch = useAppStore((s) => s.patchParams);

  return (
    <Section title="证件照" desc="尺寸预设 + 换底色 + 压到指定 KB">
      <Field label="尺寸">
        <Select
          value={p.presetKey}
          onChange={(v) => patch("idPhoto", { presetKey: v })}
          options={PRESET_OPTIONS}
        />
      </Field>

      <Field label="背景色">
        <div className="flex gap-2 items-center">
          {STANDARD_COLORS.map((c) => (
            <button
              key={c.hex}
              onClick={() => patch("idPhoto", { bgColor: c.hex })}
              className={`flex-1 py-1 text-xs rounded border ${
                p.bgColor.toUpperCase() === c.hex.toUpperCase()
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-border bg-white hover:bg-neutral-50"
              }`}
            >
              <span
                className="inline-block w-3 h-3 rounded-sm border border-neutral-300 align-middle mr-1"
                style={{ background: c.hex }}
              />
              {c.label}
            </button>
          ))}
          <input
            type="color"
            value={p.bgColor}
            onChange={(e) => patch("idPhoto", { bgColor: e.target.value })}
            className="h-8 w-10 border border-border rounded cursor-pointer"
            title="自定义颜色"
          />
        </div>
      </Field>

      <Field label="目标大小 (KB，0 = 不限制)">
        <NumberInput
          value={p.targetKB}
          min={0}
          max={5000}
          onChange={(v) => patch("idPhoto", { targetKB: v ?? 0 })}
        />
      </Field>

      <Field label="底色识别容差">
        <NumberInput
          value={p.tolerance}
          min={0}
          max={120}
          onChange={(v) => patch("idPhoto", { tolerance: v ?? 30 })}
        />
      </Field>

      <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800 leading-relaxed">
        ⚠️
        仅适合已在纯色底前拍摄的照片。头发/衣角与背景色接近时可能出现瑕疵。复杂背景（户外、室内杂物）不适用。
      </div>
    </Section>
  );
}
