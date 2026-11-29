import { expect, test } from "bun:test"
import { HighDensitySolverA11 } from "../lib/HighDensitySolverA11/HighDensitySolverA11"
import { findRouteGeometryViolations } from "../lib/routeGeometryValidation"

test("A11 enforces traceThickness keepout when traceThickness exceeds traceMargin", () => {
  const solver = new HighDensitySolverA11({
    nodeWithPortPoints: {
      capacityMeshNodeId: "wide-trace-detour",
      center: { x: 0, y: 0 },
      width: 4,
      height: 4,
      availableZ: [0, 1],
      portPoints: [
        { connectionName: "net1", x: -2, y: -0.5, z: 0 },
        { connectionName: "net1", x: 2, y: 0.5, z: 0 },
        { connectionName: "net2", x: -2, y: 0, z: 0 },
        { connectionName: "net2", x: 2, y: -0.5, z: 0 },
      ],
    },
    traceThickness: 0.3,
    traceMargin: 0.1,
    viaDiameter: 0.6,
  })

  solver.solve()

  expect(solver.solved).toBe(true)
  expect(solver.failed).toBe(false)
  expect(findRouteGeometryViolations(solver.getOutput())).toEqual([])
})
