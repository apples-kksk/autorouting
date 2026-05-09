import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import type { SimpleRouteJson } from "solver-utils"
import { getDebugSvg } from "../../../infinite-grid-ijump-astar/tests/fixtures/get-debug-svg"
import { MultilayerIjump } from "../../MultilayerIjump"

const makeTopPad = (
  x: number,
  y: number,
  connectedTo: string[] = [],
  width = 0.3,
  height = 1.3,
) => ({
  type: "rect" as const,
  layers: ["top"],
  center: { x, y },
  width,
  height,
  connectedTo,
})

const input: SimpleRouteJson = {
  minTraceWidth: 0.1,
  layerCount: 2,
  bounds: { minX: -6.75, maxX: 3.5, minY: -21, maxY: -11 },
  obstacles: [
    {
      type: "rect",
      layers: ["top", "inner1", "inner2", "bottom"],
      center: { x: -2.9, y: -18.82 },
      width: 0.75,
      height: 0.75,
      connectedTo: [],
    },
    {
      type: "rect",
      layers: ["top", "inner1", "inner2", "bottom"],
      center: { x: 2.9, y: -18.82 },
      width: 0.75,
      height: 0.75,
      connectedTo: [],
    },
    {
      type: "oval",
      layers: ["top", "inner1", "inner2", "bottom"],
      center: { x: -4.325, y: -18.594 },
      width: 1.2,
      height: 2,
      connectedTo: [],
    },
    ...[-1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75].map((x) =>
      makeTopPad(
        x,
        -17.55,
        x === -1.25
          ? ["source_trace_18"]
          : x === 1.75
            ? ["source_trace_20"]
            : [],
      ),
    ),
    ...[-3.35, -3.05, -2.55, -2.25, 2.25, 2.55].map((x) =>
      makeTopPad(x, -17.55),
    ),
    makeTopPad(1.0875, -12, [], 1.025, 1.4),
    makeTopPad(2.9125, -12, [], 1.025, 1.4),
    makeTopPad(2.9125, -15, [], 1.025, 1.4),
    makeTopPad(1.0875, -15, [], 1.025, 1.4),
    makeTopPad(-5.51, -15, ["source_trace_18"], 0.54, 0.64),
    makeTopPad(-4.49, -15, [], 0.54, 0.64),
    makeTopPad(-5.51, -12, ["source_trace_20"], 0.54, 0.64),
    makeTopPad(-4.49, -12, [], 0.54, 0.64),
    {
      type: "rect",
      layers: ["top", "bottom"],
      center: { x: -1.8, y: -14.4 },
      width: 0.6,
      height: 0.6,
      connectedTo: [],
    },
    {
      type: "rect",
      layers: ["bottom", "top"],
      center: { x: -2.2, y: -12.4 },
      width: 0.6,
      height: 0.6,
      connectedTo: [],
    },
  ],
  connections: [
    {
      name: "source_trace_18",
      pointsToConnect: [
        { x: -5.51, y: -15, layer: "top", pcb_port_id: "r1" },
        { x: -1.25, y: -17.55, layer: "top", pcb_port_id: "u1" },
      ],
    },
    {
      name: "source_trace_20",
      pointsToConnect: [
        { x: -5.51, y: -12, layer: "top", pcb_port_id: "r2" },
        { x: 1.75, y: -17.55, layer: "top", pcb_port_id: "u2" },
      ],
    },
  ],
}

const inputCircuitJson: AnyCircuitElement[] = input.obstacles.map(
  (obstacle, index) =>
    ({
      type: "pcb_smtpad",
      pcb_smtpad_id: `wild_jump_obstacle_${index}`,
      pcb_component_id: "wild_jump_repro",
      layer: "top",
      shape: "rect",
      x: obstacle.center.x,
      y: obstacle.center.y,
      width: obstacle.width,
      height: obstacle.height,
    }) as AnyCircuitElement,
)

test("repro3: wild trace jump after prior solved trace becomes an obstacle", () => {
  const autorouter = new MultilayerIjump({
    input,
    debug: true,
    isRemovePathLoopsEnabled: false,
    MAX_ITERATIONS: 5000,
  })

  const solution = autorouter.solveAndMapToTraces()
  const [, wildTrace] = solution
  const finalDebugFrames = Object.entries(autorouter.debugSolutions!).slice(-4)
  autorouter.debugSolutions = Object.fromEntries(finalDebugFrames)

  expect(solution).toHaveLength(2)
  expect(wildTrace.route.some((point) => point.x < -6)).toBe(true)
  expect(wildTrace.route.some((point) => point.y < -20)).toBe(true)
  expect(
    getDebugSvg({
      inputCircuitJson,
      autorouter,
      solution,
      rowHeight: 12,
      colWidth: 12,
      colCount: 2,
    }),
  ).toMatchSvgSnapshot(import.meta.path)
})
