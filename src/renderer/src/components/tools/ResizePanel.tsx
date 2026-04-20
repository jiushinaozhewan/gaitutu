import { useAppStore } from "../../store";
import { Field, NumberInput, Select, Section } from "./fields";

export default function ResizePanel(): JSX.Element {
  const p = useAppStore((s) => s.toolParams.resize);
  const patch = useAppStore((s) => s.patchParams);

  return (
    <Section title="尺寸修改" desc="按像素或百分比缩放图片">
      <Field label="模式">
        <Select
          value={p.mode}
          onChange={(v) => patch("resize", { mode: v })}
          options={[
            { label: "按像素", value: "byPixel" },
            { label: "按百分比", value: "byPercent" },
          ]}
        />
      </Field>

      {p.mode === "byPixel" ? (
        <>
          <Field label="宽 (px)">
            <NumberInput
              value={p.width}
              min={1}
              onChange={(v) => patch("resize", { width: v })}
              placeholder="留空 = 按高自动"
            />
          </Field>
          <Field label="高 (px)">
            <NumberInput
              value={p.height}
              min={1}
              onChange={(v) => patch("resize", { height: v })}
              placeholder="留空 = 按宽自动"
            />
          </Field>
          <Field label="缩放方式">
            <Select
              value={p.fit}
              onChange={(v) => patch("resize", { fit: v })}
              options={[
                { label: "包含（不裁切）", value: "inside" },
                { label: "覆盖（可能裁切）", value: "cover" },
                { label: "适配（带留白）", value: "contain" },
                { label: "拉伸", value: "fill" },
              ]}
            />
          </Field>
          <Field label="保持宽高比">
            <Select
              value={p.keepAspect ? "yes" : "no"}
              onChange={(v) => patch("resize", { keepAspect: v === "yes" })}
              options={[
                { label: "是（推荐）", value: "yes" },
                { label: "否（强制拉伸）", value: "no" },
              ]}
            />
          </Field>
        </>
      ) : (
        <Field label="百分比 (%)">
          <NumberInput
            value={p.percent}
            min={1}
            max={1000}
            onChange={(v) => patch("resize", { percent: v })}
            placeholder="50 表示缩到一半"
          />
        </Field>
      )}
    </Section>
  );
}
