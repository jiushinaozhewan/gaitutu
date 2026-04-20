import { useAppStore } from "../../store";
import { Field, NumberInput, Select, Section } from "./fields";

export default function CompressPanel(): JSX.Element {
  const p = useAppStore((s) => s.toolParams.compress);
  const patch = useAppStore((s) => s.patchParams);

  return (
    <Section title="压缩到指定 KB" desc="自动调整画质，逼近你设的目标大小">
      <Field label="目标大小 (KB)">
        <NumberInput
          value={p.targetKB}
          min={1}
          max={50000}
          onChange={(v) => patch("compress", { targetKB: v ?? 200 })}
          placeholder="例：200"
        />
      </Field>
      <Field label="容差 (%)">
        <NumberInput
          value={p.tolerance}
          min={0}
          max={50}
          onChange={(v) => patch("compress", { tolerance: v ?? 5 })}
        />
      </Field>
      <Field label="输出格式">
        <Select
          value={p.format}
          onChange={(v) => patch("compress", { format: v })}
          options={[
            { label: "JPG（兼容性最好）", value: "jpeg" },
            { label: "WebP（同质量更小）", value: "webp" },
          ]}
        />
      </Field>
      <p className="text-xs text-neutral-500">
        若目标过严无法达到，将返回最高压缩比的结果（画质最低 q=1）。
      </p>
    </Section>
  );
}
