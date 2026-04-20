import { useAppStore } from "../../store";
import { Field, NumberInput, Section } from "./fields";

export default function CropPanel(): JSX.Element {
  const p = useAppStore((s) => s.toolParams.crop);
  const patch = useAppStore((s) => s.patchParams);

  return (
    <Section
      title="裁剪"
      desc="按坐标与宽高从原图截取一块（M3 将上线可视化裁剪框）"
    >
      <div className="grid grid-cols-2 gap-2">
        <Field label="左上 X (px)">
          <NumberInput
            value={p.left}
            min={0}
            onChange={(v) => patch("crop", { left: v ?? 0 })}
          />
        </Field>
        <Field label="左上 Y (px)">
          <NumberInput
            value={p.top}
            min={0}
            onChange={(v) => patch("crop", { top: v ?? 0 })}
          />
        </Field>
        <Field label="宽 (px)">
          <NumberInput
            value={p.width}
            min={1}
            onChange={(v) => patch("crop", { width: v ?? 100 })}
          />
        </Field>
        <Field label="高 (px)">
          <NumberInput
            value={p.height}
            min={1}
            onChange={(v) => patch("crop", { height: v ?? 100 })}
          />
        </Field>
      </div>
      <p className="text-xs text-neutral-500">
        若坐标超出原图，处理时会报错并跳过该图。
      </p>
    </Section>
  );
}
