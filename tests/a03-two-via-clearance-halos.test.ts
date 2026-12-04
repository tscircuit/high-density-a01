import { expect, test } from "bun:test"
import "graphics-debug/matcher"
import type { GraphicsObject } from "graphics-debug"
import { HighDensitySolverA03 } from "../lib/HighDensitySolverA03/HighDensitySolverA03"
import type { StaticRouteSegment } from "../lib/types"

test("A03 retains overlapping clearance halos without accepting overlapping via copper", (): void => {
  // Board-world mm. Through barrels are 0.35mm; the original copper gap is
  // 0.1mm, so their centers must remain at least 0.45mm apart. The two legal
  // sites have overlapping trace-clearance halos, not overlapping copper.
  for (const [separation, shouldSolve] of [[0.49, true], [0.39, false]] as const) {
    const sites = [
      { x: -0.245, y: 0.005 },
      { x: -0.245 + separation, y: 0.005 },
    ]
    const ports = sites.flatMap((site, index) => [0, 3].map(z => ({
      ...site, z, connectionName: `signal-${index}`,
    })))
    const solver = new HighDensitySolverA03({
      nodeWithPortPoints: {
        capacityMeshNodeId: "two-via-sites", center: { x: 0, y: 0 },
        width: 2, height: 1.6, availableZ: [0, 1, 2, 3], portPoints: ports,
      },
      traceThickness: 0.08, traceMargin: 0.14, viaDiameter: 0.35,
      viaMinDistFromBorder: 0.175, highResolutionCellSize: 0.01,
      lowResolutionCellSize: 0.01, enableDiagonalMoves: true,
      staticSegmentValidator: (segment: StaticRouteSegment): boolean => {
        if (segment.start.z === segment.end.z) return true
        const site = sites[Number(segment.connectionName.slice(-1))]!
        return Math.abs(segment.start.x - site.x) <= 0.01 &&
          Math.abs(segment.start.y - site.y) <= 0.01
      },
    })
    solver.MAX_ITERATIONS = 50_000
    solver.solve()
    expect(solver.solved).toBe(shouldSolve)
    if (!shouldSolve) continue
    const routes = solver.getOutput()
    expect(routes).toHaveLength(2)
    for (const route of routes) {
      expect(route.traceThickness).toBe(0.08)
      expect(route.viaDiameter).toBe(0.35)
      expect(route.vias).toHaveLength(1)
      const terminal = ports.find(port => port.connectionName === route.connectionName)!
      expect(route.route[0]).toEqual(terminal)
      expect(route.route.at(-1)).toEqual({ ...terminal, z: 3 })
    }
    const a = routes[0]!.vias[0]!, b = routes[1]!.vias[0]!
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(0.45)
    const graphics: GraphicsObject = solver.visualize()
    graphics.texts = [{
      x: 0,
      y: 0.65,
      fontSize: 0.075,
      text: "Two legal via barrels; overlapping clearance halos retain both owners",
    }]
    expect(graphics).toMatchGraphicsSvg(import.meta.path)
  }
})
