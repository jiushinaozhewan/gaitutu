import { useAppStore } from "../../store";
import { Field, NumberInput, Section } from "./fields";

const PRESETS = [-90, 90, 180];

export default function RotatePanel(): JSX.Element {
  const p = useAppStore((s) => s.toolParams.rotate);
  const patch = useAppStore((s) => s.patchParams);

  return (
    <Section title="旋转" desc="按角度旋转图片，旋出空白处用背景色填充">
      <Field label="预设">
        <div className="flex gap-2">
          {PRESETS.map((deg) => (
            <button
              key={deg}
              onClick={() => patch("rotate", { degrees: deg })}
              className={`px-3 py-1 text-sm border rounded ${
                p.degrees === deg
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white border-border hover:bg-neutral-50"
              }`}
            >
              {deg}°
            </button>
          ))}
        </div>
      </Field>
      <Field label="自定义角度（°）">
        <NumberInput
          value={p.degrees}
          min={-360}
          max={360}
          onChange={(v) => patch("rotate", { degrees: v ?? 0 })}
        />
      </Field>
      <Field label="背景色">
        <input
          type="color"
          value={p.background || "#ffffff"}
          onChange={(e) => patch("rotate", { background: e.target.value })}
          className="h-8 w-16 border border-border rounded cursor-pointer"
        />
      </Field>
    </Section>
  );
}
