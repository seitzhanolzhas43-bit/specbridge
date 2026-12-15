import type { Analysis, NodeType, ProcessFlow, ProcessNode } from "../analysis/schema.ts";

// Turns the model's process graph into BPMN 2.0 XML with diagram coordinates.
// Layout: column = longest path from start (ignoring loops), row = branch order.
// Back edges (loops) only matter for the columns; routing treats every edge the same.
// Added steps are coloured with the BPMN-in-Color extension that bpmn-js renders.

const GUTTER = 50;
const COL_W = 130 + GUTTER; // task width + gutter
const ROW_H = 130;
const PAD = 40;
const ADDED = { stroke: "#d97706", fill: "#fef3c7" };

const SIZE: Record<NodeType, { w: number; h: number }> = {
  start: { w: 36, h: 36 },
  end: { w: 36, h: 36 },
  message: { w: 36, h: 36 },
  timer: { w: 36, h: 36 },
  gateway: { w: 50, h: 50 },
  eventGateway: { w: 50, h: 50 },
  task: { w: 130, h: 64 },
};

interface Box { x: number; y: number; w: number; h: number; cx: number; cy: number }

function findBackEdges(nodes: ProcessNode[], flows: ProcessFlow[]): Set<ProcessFlow> {
  const back = new Set<ProcessFlow>();
  const state = new Map<string, "open" | "done">();
  const visit = (id: string) => {
    state.set(id, "open");
    for (const f of flows.filter((f) => f.from === id)) {
      const s = state.get(f.to);
      if (s === "open") back.add(f);
      else if (s === undefined) visit(f.to);
    }
    state.set(id, "done");
  };
  visit(nodes.find((n) => n.type === "start")!.id);
  return back;
}

interface Grid { col: Map<string, number>; row: Map<string, number>; boxes: Map<string, Box> }

function layout(nodes: ProcessNode[], forward: ProcessFlow[]): Grid {
  // Longest-path columns over the acyclic forward edges (Kahn's algorithm).
  const col = new Map(nodes.map((n) => [n.id, 0]));
  const indeg = new Map(nodes.map((n) => [n.id, forward.filter((f) => f.to === n.id).length]));
  const order: string[] = [];
  const queue = nodes.filter((n) => indeg.get(n.id) === 0).map((n) => n.id);
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const f of forward.filter((f) => f.from === id)) {
      col.set(f.to, Math.max(col.get(f.to)!, col.get(id)! + 1));
      indeg.set(f.to, indeg.get(f.to)! - 1);
      if (indeg.get(f.to) === 0) queue.push(f.to);
    }
  }

  // Rows: the first branch keeps the parent's row, later branches go below it.
  const row = new Map<string, number>();
  const taken = new Set<string>();
  const place = (id: string, preferred: number) => {
    let r = preferred;
    while (taken.has(`${col.get(id)}:${r}`)) r++;
    row.set(id, r);
    taken.add(`${col.get(id)}:${r}`);
  };
  place(order[0], 0);
  for (const id of order) {
    forward.filter((f) => f.from === id).forEach((f, i) => {
      if (!row.has(f.to)) place(f.to, row.get(id)! + i);
    });
  }

  const boxes = new Map<string, Box>();
  for (const n of nodes) {
    const { w, h } = SIZE[n.type];
    const cx = PAD + col.get(n.id)! * COL_W + SIZE.task.w / 2;
    const cy = PAD + row.get(n.id)! * ROW_H + SIZE.task.h / 2;
    boxes.set(n.id, { x: cx - w / 2, y: cy - h / 2, w, h, cx, cy });
  }
  return { col, row, boxes };
}

interface Route { points: [number, number][]; label: Box | null }

// Straight line when nothing is in the way. Otherwise leave through the bottom (or top),
// run along the empty channel between rows, go along the empty gutter left of the target
// column and enter the target from the left. Channels and gutters never contain nodes.
// lane shifts the channel so different sources sharing a channel do not draw on top of each other.
function isStraight(f: ProcessFlow, g: Grid): boolean {
  const [sCol, sRow, tCol, tRow] = [g.col.get(f.from)!, g.row.get(f.from)!, g.col.get(f.to)!, g.row.get(f.to)!];
  const blocked = [...g.col.keys()].some((id) => g.row.get(id) === sRow && g.col.get(id)! > sCol && g.col.get(id)! < tCol);
  return sRow === tRow && tCol > sCol && !blocked;
}

function channelOf(f: ProcessFlow, g: Grid): number {
  const down = g.row.get(f.to)! >= g.row.get(f.from)!;
  return g.boxes.get(f.from)!.cy + (down ? ROW_H : -ROW_H) / 2;
}

function route(f: ProcessFlow, g: Grid, lane: number, stack: number): Route {
  const s = g.boxes.get(f.from)!;
  const t = g.boxes.get(f.to)!;
  if (isStraight(f, g)) return { points: [[s.x + s.w, s.cy], [t.x, t.cy]], label: null };

  const down = t.cy >= s.cy;
  const channelY = channelOf(f, g) + lane;
  const tCol = g.col.get(f.to)!;
  const gutterX = PAD + tCol * COL_W - GUTTER / 2;
  const points: [number, number][] = [[s.cx, down ? s.y + s.h : s.y], [s.cx, channelY], [gutterX, channelY], [gutterX, t.cy], [t.x, t.cy]];

  // Label beside the branch's own last leg, in the free cell left of the target (stacked upwards
  // when several labelled branches enter the same target); if that cell holds a node, beside the
  // first leg next to the source instead.
  const leftCellFree = ![...g.col.keys()].some((id) => g.col.get(id) === tCol - 1 && g.row.get(id) === g.row.get(f.to));
  const label = leftCellFree
    ? { x: gutterX - 124, y: t.cy - 18 - stack * 28, w: 120, h: 14, cx: 0, cy: 0 }
    : { x: s.cx + 4, y: down ? channelY - 18 : channelY + 4, w: 100, h: 14, cx: 0, cy: 0 };
  return { points, label };
}

// Edges from different sources that share a channel get lanes 8 px apart.
function lanes(flows: ProcessFlow[], g: Grid): Map<ProcessFlow, number> {
  const byChannel = new Map<number, string[]>();
  for (const f of flows.filter((f) => !isStraight(f, g))) {
    const sources = byChannel.get(channelOf(f, g)) ?? [];
    if (!sources.includes(f.from)) sources.push(f.from);
    byChannel.set(channelOf(f, g), sources);
  }
  const lane = new Map<ProcessFlow, number>();
  for (const f of flows.filter((f) => !isStraight(f, g))) {
    const sources = byChannel.get(channelOf(f, g))!;
    lane.set(f, (sources.indexOf(f.from) - (sources.length - 1) / 2) * 8);
  }
  return lane;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const color = (added: boolean) => (added ? ` color:border-color="${ADDED.stroke}" color:background-color="${ADDED.fill}"` : "");

function semantic(n: ProcessNode, id: string): string {
  const name = `name="${esc(n.label)}"`;
  switch (n.type) {
    case "start": return `<bpmn:startEvent id="${id}" ${name} />`;
    case "end": return `<bpmn:endEvent id="${id}" ${name} />`;
    case "task": return `<bpmn:task id="${id}" ${name} />`;
    case "gateway": return `<bpmn:exclusiveGateway id="${id}" ${name} />`;
    case "eventGateway": return `<bpmn:eventBasedGateway id="${id}" ${name} />`;
    case "message": return `<bpmn:intermediateCatchEvent id="${id}" ${name}><bpmn:messageEventDefinition /></bpmn:intermediateCatchEvent>`;
    case "timer": return `<bpmn:intermediateCatchEvent id="${id}" ${name}><bpmn:timerEventDefinition /></bpmn:intermediateCatchEvent>`;
  }
}

export function toBpmnXml(process: Analysis["process"]): string {
  const { nodes, flows } = process;
  const back = findBackEdges(nodes, flows);
  const grid = layout(nodes, flows.filter((f) => !back.has(f)));
  const nid = (id: string) => `Node_${id.replace(/[^A-Za-z0-9_]/g, "_")}`;

  const elements = nodes.map((n) => semantic(n, nid(n.id)));
  const seqFlows = flows.map((f, i) =>
    `<bpmn:sequenceFlow id="Flow_${i}" sourceRef="${nid(f.from)}" targetRef="${nid(f.to)}"${f.label ? ` name="${esc(f.label)}"` : ""} />`);

  const shapes = nodes.map((n) => {
    const b = grid.boxes.get(n.id)!;
    return `<bpmndi:BPMNShape id="${nid(n.id)}_di" bpmnElement="${nid(n.id)}"${color(n.added)}><dc:Bounds x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" /></bpmndi:BPMNShape>`;
  });
  const lane = lanes(flows, grid);
  const labelled = new Map<string, number>();
  const edges = flows.map((f, i) => {
    const stack = labelled.get(f.to) ?? 0;
    if (f.label && !isStraight(f, grid)) labelled.set(f.to, stack + 1);
    const { points, label } = route(f, grid, lane.get(f) ?? 0, stack);
    const pts = points.map(([x, y]) => `<di:waypoint x="${x}" y="${y}" />`).join("");
    const lbl = label && f.label ? `<bpmndi:BPMNLabel><dc:Bounds x="${label.x}" y="${label.y}" width="${label.w}" height="${label.h}" /></bpmndi:BPMNLabel>` : "";
    return `<bpmndi:BPMNEdge id="Flow_${i}_di" bpmnElement="Flow_${i}"${f.added ? ` color:border-color="${ADDED.stroke}"` : ""}>${pts}${lbl}</bpmndi:BPMNEdge>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:color="http://www.omg.org/spec/BPMN/non-normative/color/1.0" id="Definitions_SpecBridge" targetNamespace="https://specbridge.example/bpmn">
  <bpmn:process id="Process_Activation" name="${esc(process.name)}" isExecutable="false">
    ${[...elements, ...seqFlows].join("\n    ")}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Diagram_Activation">
    <bpmndi:BPMNPlane id="Plane_Activation" bpmnElement="Process_Activation">
      ${[...shapes, ...edges].join("\n      ")}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
`;
}
