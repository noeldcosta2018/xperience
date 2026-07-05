"use client";

import { useCallback, useEffect, useRef } from "react";
import { init, use as registerEcharts, graphic, type ECharts } from "echarts/core";
import { LineChart, BarChart, PieChart, GaugeChart, RadarChart } from "echarts/charts";
import { GridComponent, TooltipComponent, LegendComponent, RadarComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";

registerEcharts([
  LineChart,
  BarChart,
  PieChart,
  GaugeChart,
  RadarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  RadarComponent,
  CanvasRenderer,
]);

type ChartColors = {
  accent: string;
  accentBright: string;
  accentSoft: string;
  neutral: string;
  text: string;
  muted: string;
  grid: string;
  track: string;
  tooltipBg: string;
  tooltipText: string;
};

function hexToRgba(hex: string, a: number): string {
  const h = hex.replace("#", "").trim();
  if (h.length < 6) return `rgba(192,20,60,${a})`;
  const n = parseInt(h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// Read the live theme so charts adopt each theme's accent + contrast.
function readColors(): ChartColors {
  const root = document.documentElement;
  const cs = getComputedStyle(root);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  const dark = root.classList.contains("dark");
  const accent = v("--coral", "#c0143c");
  const accentBright = v("--coral-ink", "#e64a6d");
  return {
    accent,
    accentBright,
    accentSoft: hexToRgba(accent, dark ? 0.32 : 0.22),
    neutral: dark ? "rgba(205,205,222,0.28)" : "rgba(90,90,110,0.26)",
    text: dark ? "rgba(240,240,246,0.86)" : "rgba(20,19,41,0.86)",
    muted: dark ? "rgba(240,240,246,0.48)" : "rgba(20,19,41,0.5)",
    grid: dark ? "rgba(255,255,255,0.06)" : "rgba(20,19,41,0.07)",
    track: dark ? "rgba(255,255,255,0.06)" : "rgba(20,19,41,0.06)",
    tooltipBg: dark ? "rgba(20,19,41,0.94)" : "rgba(255,255,255,0.98)",
    tooltipText: dark ? "#f2f0ee" : "#17162b",
  };
}

// Base wrapper: inits ECharts, applies a theme-aware option, and re-applies on
// resize and on theme change. Respects reduced motion.
function EChart({
  build,
  height,
  className,
}: {
  build: (c: ChartColors) => EChartsOption;
  height: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chart: ECharts = init(el, null, { renderer: "canvas" });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let revealed = false;
    // Render (and animate) the chart. Only the first render animates, so the
    // graph "comes to life" when it scrolls into view; later re-renders (theme
    // change) just recolor without replaying the animation.
    const render = (animate: boolean) => {
      chart.setOption(
        {
          animation: animate && !reduce,
          animationDuration: 950,
          animationEasing: "cubicOut",
          ...build(readColors()),
        },
        true,
      );
    };

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    const mo = new MutationObserver(() => {
      if (revealed) render(false);
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-surface"],
    });

    let io: IntersectionObserver | null = null;
    if (reduce || typeof IntersectionObserver === "undefined") {
      revealed = true;
      render(false);
    } else {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting && !revealed) {
              revealed = true;
              render(true);
              io?.disconnect();
            }
          }
        },
        { threshold: 0.25, rootMargin: "0px 0px -8% 0px" },
      );
      io.observe(el);
    }

    return () => {
      io?.disconnect();
      ro.disconnect();
      mo.disconnect();
      chart.dispose();
    };
  }, [build]);

  return <div ref={ref} style={{ height }} className={className} role="img" aria-hidden />;
}

function tooltip(c: ChartColors): EChartsOption["tooltip"] {
  return {
    backgroundColor: c.tooltipBg,
    borderWidth: 0,
    padding: [7, 11],
    textStyle: { color: c.tooltipText, fontSize: 12 },
    extraCssText: "border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.25);backdrop-filter:blur(6px)",
  };
}

// ---- Engagement: smooth gradient area over the last 12 months --------------
export function EngagementArea({ months }: { months: { ym: string; count: number }[] }) {
  const build = useCallback(
    (c: ChartColors): EChartsOption => ({
      grid: { left: 2, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: { trigger: "axis", ...tooltip(c) },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: months.map((m) => m.ym.slice(2).replace("-", "'")),
        axisLine: { lineStyle: { color: c.grid } },
        axisTick: { show: false },
        axisLabel: { color: c.muted, fontSize: 10, interval: 1 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.muted, fontSize: 10 },
      },
      series: [
        {
          type: "line",
          smooth: 0.4,
          symbol: "circle",
          symbolSize: 6,
          showSymbol: false,
          data: months.map((m) => m.count),
          lineStyle: { width: 2.5, color: c.accent },
          itemStyle: { color: c.accentBright, borderColor: c.accent, borderWidth: 2 },
          emphasis: { focus: "series" },
          areaStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: c.accentSoft },
              { offset: 1, color: hexToRgba(c.accent, 0) },
            ]),
          },
        },
      ],
    }),
    [months],
  );
  return <EChart build={build} height={190} />;
}

// ---- Ranked horizontal bars with track + value labels ----------------------
export function RankBars({
  rows,
  empty,
  height,
}: {
  rows: { name: string; count: number }[];
  empty?: string;
  height?: number;
}) {
  const build = useCallback(
    (c: ChartColors): EChartsOption => {
      const data = [...rows].reverse();
      return {
        grid: { left: 2, right: 40, top: 6, bottom: 4, containLabel: true },
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, ...tooltip(c) },
        xAxis: { type: "value", show: false, max: "dataMax" },
        yAxis: {
          type: "category",
          data: data.map((d) => d.name),
          axisLine: { show: false },
          axisTick: { show: false },
          // Wrap long labels instead of clipping them (skill: prefer wrapping
          // over truncation). containLabel reserves the room they need.
          axisLabel: { color: c.text, fontSize: 12, width: 150, overflow: "break", lineHeight: 15 },
        },
        series: [
          {
            type: "bar",
            data: data.map((d) => d.count),
            barWidth: 11,
            showBackground: true,
            backgroundStyle: { color: c.track, borderRadius: 6 },
            itemStyle: {
              borderRadius: 6,
              color: new graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: hexToRgba(c.accent, 0.85) },
                { offset: 1, color: c.accentBright },
              ]),
            },
            label: { show: true, position: "right", distance: 6, color: c.muted, fontSize: 11, formatter: "{c}" },
            // Cascade the bars in from bottom to top for a lively reveal.
            animationDelay: (idx: number) => idx * 80,
            animationDuration: 700,
          },
        ],
      };
    },
    [rows],
  );
  if (!rows.length) return <p className="text-muted-foreground text-sm">{empty}</p>;
  return <EChart build={build} height={height ?? Math.max(130, rows.length * 42)} />;
}

// ---- Coverage donut --------------------------------------------------------
export function CoverageDonut({
  segments,
}: {
  segments: { name: string; value: number }[];
}) {
  const build = useCallback(
    (c: ChartColors): EChartsOption => ({
      tooltip: { trigger: "item", ...tooltip(c) },
      legend: {
        bottom: 0,
        icon: "circle",
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: c.muted, fontSize: 12 },
      },
      series: [
        {
          type: "pie",
          radius: ["60%", "84%"],
          center: ["50%", "42%"],
          avoidLabelOverlap: false,
          itemStyle: { borderColor: "transparent", borderWidth: 3 },
          label: { show: false },
          labelLine: { show: false },
          data: segments.map((s, i) => ({
            value: s.value,
            name: s.name,
            itemStyle: { color: i === 0 ? c.accent : c.neutral },
          })),
        },
      ],
    }),
    [segments],
  );
  return <EChart build={build} height={200} />;
}

// ---- Status donut: a coral ramp across several segments --------------------
export function StatusDonut({ segments }: { segments: { name: string; value: number }[] }) {
  const build = useCallback(
    (c: ChartColors): EChartsOption => {
      const n = Math.max(1, segments.length - 1);
      return {
        tooltip: { trigger: "item", ...tooltip(c) },
        legend: {
          bottom: 0,
          type: "scroll",
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: c.muted, fontSize: 11 },
        },
        series: [
          {
            type: "pie",
            radius: ["57%", "80%"],
            center: ["50%", "42%"],
            avoidLabelOverlap: false,
            itemStyle: { borderColor: "transparent", borderWidth: 3 },
            label: { show: false },
            labelLine: { show: false },
            data: segments.map((s, i) => ({
              value: s.value,
              name: s.name,
              itemStyle: { color: hexToRgba(c.accent, Math.max(0.32, 0.95 - (i * 0.62) / n)) },
            })),
          },
        ],
      };
    },
    [segments],
  );
  if (!segments.some((s) => s.value > 0)) return <p className="text-muted-foreground text-sm">—</p>;
  return <EChart build={build} height={210} />;
}

// ---- Entity radar: compare entities across normalized dimensions -----------
export function EntityRadar({
  indicators,
  series,
}: {
  indicators: { name: string; max: number }[];
  series: { name: string; values: number[] }[];
}) {
  const build = useCallback(
    (c: ChartColors): EChartsOption => ({
      tooltip: { ...tooltip(c) },
      legend: {
        bottom: 0,
        icon: "circle",
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: c.muted, fontSize: 11 },
      },
      radar: {
        indicator: indicators.map((i) => ({ name: i.name, max: i.max })),
        radius: "58%",
        center: ["50%", "48%"],
        // Give axis names room so labels like "Opportunities" are not clipped.
        axisName: { color: c.muted, fontSize: 10, overflow: "break", width: 78, lineHeight: 12 },
        splitLine: { lineStyle: { color: c.grid } },
        splitArea: { show: false },
        axisLine: { lineStyle: { color: c.grid } },
      },
      series: [
        {
          type: "radar",
          data: series.map((s, i) => {
            const color = i === 0 ? c.accent : c.neutral;
            return {
              name: s.name,
              value: s.values,
              symbolSize: 4,
              lineStyle: { color, width: 2 },
              itemStyle: { color },
              areaStyle: { color: i === 0 ? hexToRgba(c.accent, 0.16) : "rgba(140,143,160,0.12)" },
            };
          }),
        },
      ],
    }),
    [indicators, series],
  );
  return <EChart build={build} height={280} />;
}

// ---- Ring gauge for a single percentage ------------------------------------
export function RingGauge({ value, label }: { value: number; label: string }) {
  const build = useCallback(
    (c: ChartColors): EChartsOption => ({
      series: [
        {
          type: "gauge",
          startAngle: 220,
          endAngle: -40,
          radius: "94%",
          center: ["50%", "56%"],
          progress: {
            show: true,
            width: 11,
            roundCap: true,
            itemStyle: {
              color: new graphic.LinearGradient(0, 1, 1, 0, [
                { offset: 0, color: c.accent },
                { offset: 1, color: c.accentBright },
              ]),
            },
          },
          axisLine: { roundCap: true, lineStyle: { width: 11, color: [[1, c.track]] } },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          anchor: { show: false },
          title: { show: true, offsetCenter: [0, "34%"], color: c.muted, fontSize: 12 },
          detail: {
            valueAnimation: true,
            formatter: "{value}%",
            color: c.text,
            fontSize: 26,
            fontWeight: 600,
            offsetCenter: [0, "-4%"],
          },
          data: [{ value, name: label }],
        },
      ],
    }),
    [value, label],
  );
  return <EChart build={build} height={168} />;
}
