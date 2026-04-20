import { useAppStore } from "../../store";
import { Field, NumberInput, Select, Section } from "./fields";

export default function FormatPanel(): JSX.Element {
  const p = useAppStore((s) => s.toolParams.format);
  const patch = useAppStore((s) => s.patchParams);
  const lossless = p.format === "png";

  return (
    <Section title="格式转换" desc="JPG / PNG / WebP / AVIF 互转">
      <Field label="目标格式">
        <Select
          value={p.format}
          onChange={(v) => patch("format", { format: v })}
          options={[
            { label: "JPG（有损 · 通用）", value: "jpeg" },
            { label: "PNG（无损 · 透明）", value: "png" },
            { label: "WebP（更小 · 现代）", value: "webp" },
            { label: "AVIF（最小 · 较新）", value: "avif" },
          ]}
        />
      </Field>
      <Field label={lossless ? "PNG 为无损（质量参数无效）" : "质量 (1-100)"}>
        <NumberInput
          value={p.quality}
          min={1}
          max={100}
          onChange={(v) => patch("format", { quality: v ?? 85 })}
        />
      </Field>
    </Section>
  );
}
