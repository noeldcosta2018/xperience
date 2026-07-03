// Deliberate constellation for the Relationship Intelligence Field. Positions
// are hand-placed (weighted to the right, where the reveal reads clearest) — not
// random — so the graph feels institutional, not like a particle background.

export type FieldNode = {
  id: string;
  x: number;
  y: number;
  label?: string;
  big?: boolean;
};

export type FieldEdge = { a: string; b: string; coral?: boolean };

export const VIEW_W = 1200;
export const VIEW_H = 560;

export const NODES: FieldNode[] = [
  { id: "wise", x: 690, y: 158, label: "WISE", big: true },
  { id: "gc2", x: 946, y: 120, label: "Grand Challenge 2" },
  { id: "research", x: 1058, y: 272, label: "Research Collaboration" },
  { id: "edtech", x: 876, y: 352, label: "Education Technology" },
  { id: "board", x: 604, y: 322, label: "Board Advisory" },
  { id: "strategic", x: 1002, y: 442, label: "Strategic Partnership" },
  { id: "hub", x: 812, y: 232 },
  { id: "a", x: 1132, y: 168 },
  { id: "b", x: 560, y: 210 },
  { id: "c", x: 668, y: 476 },
  { id: "d", x: 468, y: 140 },
  { id: "e", x: 338, y: 320 },
  { id: "f", x: 520, y: 410 },
  { id: "g", x: 1100, y: 382 },
  { id: "h", x: 410, y: 472 },
  { id: "i", x: 760, y: 442 },
];

export const EDGES: FieldEdge[] = [
  { a: "wise", b: "hub" },
  { a: "wise", b: "board" },
  { a: "wise", b: "b" },
  { a: "wise", b: "gc2", coral: true },
  { a: "hub", b: "gc2" },
  { a: "hub", b: "edtech" },
  { a: "hub", b: "research" },
  { a: "gc2", b: "research" },
  { a: "research", b: "a" },
  { a: "research", b: "g" },
  { a: "edtech", b: "strategic", coral: true },
  { a: "edtech", b: "hub" },
  { a: "board", b: "i" },
  { a: "board", b: "f" },
  { a: "board", b: "b" },
  { a: "strategic", b: "i" },
  { a: "strategic", b: "g", coral: true },
  { a: "i", b: "c" },
  { a: "b", b: "d" },
  { a: "f", b: "h" },
  { a: "e", b: "f" },
];

export function nodeById(id: string): FieldNode {
  return NODES.find((n) => n.id === id)!;
}
