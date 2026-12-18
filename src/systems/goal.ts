// The goal the ship sets its player at the start (mode Gestrandet): the engine, which the research station repairs from
// the resources. It says what is still missing and where to find it. The codex (ui/codex.ts) and the HUD (main.ts) show
// it. It is worked out from the research and the inventory, so it needs no save of its own. No DOM, no Three.js.
import { blueprint } from '../data/research';
import { RESOURCES, type ResourceId } from '../data/resources';

export interface Goal {
  /** the name of the blueprint: "Triebwerk reparieren" */
  title: string;
  /** what is carried of the cost, one line: "Mineralien 2/6 · Energiekristalle 0/2" */
  progress: string;
  /** what to do next, one or two sentences */
  hint: string;
  /** what is still short, in words: "3 Mineralien und 1 Energiekristall"; empty once all is carried */
  short: string;
}

/** the parts of the research and the inventory the goal reads (so a test can pass the real classes) */
interface HasBlueprint {
  has(id: string): boolean;
}
interface Carries {
  count(id: ResourceId): number;
}

/**
 * the ship's engine as the goal, or null once it runs (in Freiflug it runs from the start, so there is no goal).
 * The hint says where to get the missing resources, and what to do once they are carried.
 */
export function shipGoal(research: HasBlueprint, inv: Carries): Goal | null {
  const b = blueprint('triebwerk');
  if (!b || research.has(b.id)) return null;
  const costs = Object.entries(b.cost) as [ResourceId, number][];
  const progress = costs
    .map(([id, n]) => `${RESOURCES.find((r) => r.id === id)!.plural} ${Math.min(inv.count(id), n)}/${n}`)
    .join(' · ');
  const lacks = costs
    .map(([id, n]) => ({ r: RESOURCES.find((x) => x.id === id)!, k: n - inv.count(id) }))
    .filter((x) => x.k > 0);
  const missing = lacks.length > 0;
  const short = lacks.map(({ r, k }) => `${k} ${k === 1 ? r.name : r.plural}`).join(' und ');
  return {
    title: b.name,
    progress,
    hint: missing
      ? 'Vorkommen liegen nahe der Absturzstelle: mit dem Werkzeug anvisieren und B halten. Ein Kristall-Vorkommen gibt nur ein Stück und wächst nach einer halben Minute nach.'
      : 'Genug beisammen: ins Schiff gehen (E) und an der Forschungsstation (I) bauen.',
    short,
  };
}
