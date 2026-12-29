"use client";

import { useState, type ComponentProps } from "react";
import { ComposableMap, Geographies, Geography, useMapContext } from "react-simple-maps";
// Land only: no country borders, so no disputed boundaries are drawn.
import land from "world-atlas/land-110m.json";
import type { TradeFlow } from "@/lib/aggregations";
import type { ShipmentFilters } from "@/lib/filters";
import { PORT_COORDINATES } from "@/lib/constants";
import { formatCrore, formatIndianCurrency, formatNumber } from "@/lib/formatters";
import { ChartCard } from "./chart-card";
import { MODE_COLORS } from "./chart-colors";

// TopoJSON is converted at runtime, but the library types only list GeoJSON.
const LAND = land as unknown as ComponentProps<typeof Geographies>["geography"];

const MIN_WIDTH = 1;
const MAX_WIDTH = 5;
/** Ports closer than this (in map units) share a tooltip, as their dots overlap. */
const NEARBY = 6;
const TABLE_ROWS = 15;

type Show = (event: React.MouseEvent | React.FocusEvent, lines: string[]) => void;

const plural = (count: number) => `${formatNumber(count)} shipment${count === 1 ? "" : "s"}`;

function Lanes({ flows, show, hide }: { flows: TradeFlow[]; show: Show; hide: () => void }) {
  const { projection } = useMapContext();
  const [active, setActive] = useState<string | null>(null);

  const point = (code: string) => {
    const port = PORT_COORDINATES[code];
    return port ? projection([port.lng, port.lat]) : null;
  };

  const counts = flows.map((flow) => flow.count);
  const min = Math.min(...counts);
  const max = Math.max(...counts);
  const width = (count: number) =>
    max === min ? MIN_WIDTH : MIN_WIDTH + ((count - min) / (max - min)) * (MAX_WIDTH - MIN_WIDTH);

  const ports = new Map<string, number>();
  for (const flow of flows) {
    for (const code of new Set([flow.origin, flow.destination])) {
      ports.set(code, (ports.get(code) ?? 0) + flow.count);
    }
  }
  const dots = [...ports].flatMap(([code, count]) => {
    const xy = point(code);
    return xy ? [{ code, count, x: xy[0], y: xy[1] }] : [];
  });

  return (
    <>
      {/* Busiest last, so thick arcs sit on top. */}
      {[...flows].reverse().map((flow) => {
        const from = point(flow.origin);
        const to = point(flow.destination);
        if (!from || !to) return null;

        // Bow each arc to its left, so A to B and B to A do not overlap.
        const dx = to[0] - from[0];
        const dy = to[1] - from[1];
        const cx = (from[0] + to[0]) / 2 + dy * 0.2;
        const cy = (from[1] + to[1]) / 2 - dx * 0.2;
        const path = `M${from[0]},${from[1]} Q${cx},${cy} ${to[0]},${to[1]}`;

        const key = `${flow.origin}-${flow.destination}-${flow.mode}`;
        const text = `${flow.origin} → ${flow.destination}: ${plural(flow.count)}, ${formatIndianCurrency(flow.revenue)} revenue`;

        return (
          <g
            key={key}
            onMouseMove={(event) => {
              setActive(key);
              show(event, [text]);
            }}
            onMouseLeave={() => {
              setActive(null);
              hide();
            }}
          >
            <path
              d={path}
              fill="none"
              stroke={MODE_COLORS[flow.mode]}
              strokeWidth={width(flow.count)}
              strokeOpacity={active === null ? 0.6 : active === key ? 1 : 0.15}
              strokeLinecap="round"
              data-lane={key}
            />
            {/* Wider invisible stroke so thin arcs are easy to hover. */}
            <path d={path} fill="none" stroke="transparent" strokeWidth={8} />
          </g>
        );
      })}

      {dots.map((dot) => {
        const lines = dots
          .filter((other) => Math.hypot(other.x - dot.x, other.y - dot.y) < NEARBY)
          .sort((a, b) => b.count - a.count)
          .map((p) => `${PORT_COORDINATES[p.code].name} (${p.code}): ${plural(p.count)}`);
        return (
          <circle
            key={dot.code}
            cx={dot.x}
            cy={dot.y}
            r={3}
            tabIndex={0}
            role="img"
            aria-label={lines.join("; ")}
            className="fill-white stroke-(--map-ocean) focus-visible:stroke-ring"
            strokeWidth={1}
            onMouseMove={(event) => show(event, lines)}
            onMouseLeave={hide}
            onFocus={(event) => show(event, lines)}
            onBlur={hide}
          />
        );
      })}
    </>
  );
}

/** Ranks the busiest lanes; the rest are summed into one row so the totals cover every lane. */
function LaneTable({ flows }: { flows: TradeFlow[] }) {
  const top = flows.slice(0, TABLE_ROWS);
  const rest = flows.slice(TABLE_ROWS);
  const sum = (lanes: TradeFlow[]) => ({
    count: lanes.reduce((total, lane) => total + lane.count, 0),
    // Sum in paise to avoid floating-point drift.
    revenue: lanes.reduce((total, lane) => total + Math.round(lane.revenue * 100), 0) / 100,
  });
  const other = sum(rest);
  const all = sum(flows);
  const row = "border-b transition-colors hover:bg-muted/50";
  const text = "px-2 py-1.5 text-left";
  const number = "px-2 py-1.5 text-right";

  return (
    <div className="overflow-x-auto">
      <table className="mt-2 w-full max-w-xl tabular-nums">
        <thead className="text-muted-foreground">
          <tr className="border-b">
            <th scope="col" className={`${text} font-medium`}>Rank</th>
            <th scope="col" className={`${text} font-medium`}>Lane</th>
            <th scope="col" className={`${text} font-medium`}>Mode</th>
            <th scope="col" className={`${number} font-medium`}>Shipments</th>
            <th scope="col" className={`${number} font-medium`}>Revenue</th>
          </tr>
        </thead>
        <tbody>
          {top.map((flow, index) => (
            <tr key={`${flow.origin}-${flow.destination}-${flow.mode}`} className={row}>
              <td className={`${text} text-muted-foreground`}>#{index + 1}</td>
              <th scope="row" className={`${text} font-normal whitespace-nowrap`}>
                {flow.origin} → {flow.destination}
              </th>
              <td className={text}>{flow.mode}</td>
              <td className={number}>{formatNumber(flow.count)}</td>
              <td className={`${number} whitespace-nowrap`}>{formatCrore(flow.revenue)}</td>
            </tr>
          ))}
          {rest.length > 0 && (
            <tr className={`${row} text-muted-foreground`}>
              <td className={text} />
              <th scope="row" colSpan={2} className={`${text} font-normal`}>
                Other lanes ({formatNumber(rest.length)})
              </th>
              <td className={number}>{formatNumber(other.count)}</td>
              <td className={`${number} whitespace-nowrap`}>{formatCrore(other.revenue)}</td>
            </tr>
          )}
        </tbody>
        <tfoot className="font-bold">
          <tr className="transition-colors hover:bg-muted/50">
            <td className={text} />
            <th scope="row" colSpan={2} className={text}>Total</th>
            <td className={number}>{formatNumber(all.count)}</td>
            <td className={`${number} whitespace-nowrap`}>{formatCrore(all.revenue)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Starts a scrolled map on the India side, where the lanes meet. Defined here so it runs once. */
function centreOnIndia(element: HTMLDivElement | null) {
  if (element) element.scrollLeft = element.scrollWidth * 0.66 - element.clientWidth / 2;
}

export function TradeLaneMap({ flows, mode }: {
  /** Already filtered, so only the selected mode's lanes are in here. */
  flows: TradeFlow[];
  mode: ShipmentFilters["mode"];
}) {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; flip: boolean; lines: string[] } | null>(null);

  const show: Show = (event, lines) => {
    const box = event.currentTarget.closest("[data-map]")!.getBoundingClientRect();
    const target = event.currentTarget.getBoundingClientRect();
    const x = ("clientX" in event ? event.clientX : target.x) - box.x;
    const y = ("clientY" in event ? event.clientY : target.y) - box.y;
    // Open leftwards on the right half so the tooltip stays on screen.
    setTooltip({ x, y, flip: x > box.width / 2, lines });
  };

  return (
    <ChartCard title="Trade Lanes" description="Arc thickness shows shipment count. Hover an arc or port for details.">
      <ul className="mb-2 flex gap-4 text-xs">
        {Object.entries(MODE_COLORS)
          .filter(([name]) => mode === "All" || name === mode)
          .map(([name, color]) => (
          <li key={name} className="flex items-center gap-1.5">
            <span className="h-1 w-4 rounded-full" style={{ background: color }} />
            {name}
          </li>
        ))}
      </ul>

      <div className="relative">
        {/* On narrow screens the map keeps a readable size and scrolls sideways. */}
        <div ref={centreOnIndia} className="overflow-x-auto rounded-lg bg-(--map-ocean)">
          <div data-map className="relative min-w-[36rem]">
            <ComposableMap
              width={960}
              height={440}
              projection="geoNaturalEarth1"
              // Centred between the Americas and East Asia, trimmed of the far south.
              projectionConfig={{ scale: 190, center: [15, 18] }}
              className="h-auto w-full"
              aria-label="World map of trade lanes"
            >
              <Geographies geography={LAND}>
                {({ geographies }) =>
                  geographies.map((geography) => (
                    <Geography
                      key={geography.rsmKey}
                      geography={geography}
                      tabIndex={-1}
                      className="fill-(--map-land) stroke-(--map-land) outline-none"
                    />
                  ))
                }
              </Geographies>
              <Lanes flows={flows} show={show} hide={() => setTooltip(null)} />
            </ComposableMap>

            {tooltip && (
              <div
                role="tooltip"
                className="pointer-events-none absolute z-10 w-max max-w-64 rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-xl"
                style={{
                  left: tooltip.x,
                  top: tooltip.y + 14,
                  transform: tooltip.flip ? "translateX(-100%)" : undefined,
                }}
              >
                {tooltip.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            )}
          </div>
        </div>
        {/* Outside the scrolling area, so it stays put on narrow screens. */}
        <p className="pointer-events-none absolute top-2 left-2 rounded-md border border-white/15 bg-(--map-ocean)/90 px-2 py-1 text-xs text-white">
          Showing: {mode === "All" ? "All modes" : `${mode} only`}
        </p>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">View busiest lanes as table</summary>
        <LaneTable flows={flows} />
      </details>
    </ChartCard>
  );
}
