// Blueprints of the research station in the ship (GDD, section 6; Phase 5): what can be built, what it costs in
// resources and what it does. The station pays directly from the inventory; nothing is crafted in a menu.
import type { ResourceId } from './resources';

export interface Blueprint {
  id: string;
  name: string;
  /** what it does, one or two sentences */
  text: string;
  /** what it costs, per resource */
  cost: Partial<Record<ResourceId, number>>;
  /** a blueprint that must be built first */
  requires?: string;
  /** a codex entry that must be known first (a find, scanned on another body) */
  needsEntry?: string;
}

export const BLUEPRINTS: readonly Blueprint[] = [
  {
    id: 'triebwerk',
    name: 'Triebwerk reparieren',
    text: 'Das Schiff ist beim Absturz beschädigt. Es startet erst, wenn das Triebwerk läuft.',
    cost: { mineral: 6, kristall: 2 },
  },
  {
    id: 'scanner-reichweite',
    name: 'Scanner-Reichweite',
    text: 'Der Scan-Puls läuft die halbe Strecke weiter, bis 90 m.',
    cost: { mineral: 4, kristall: 3 },
  },
  {
    id: 'tauchgeraet-1',
    name: 'Tauchgerät I',
    text: 'Ein Atemgerät mit Flasche. Unter Wasser reicht die Luft 60 s statt 15 s.',
    cost: { mineral: 3, bio: 2 },
  },
  {
    id: 'hitzeschutz-1',
    name: 'Hitzeschutz I',
    text: 'Ein Kühlanzug mit Weste. Auf Dorn am Tag bleibt der Schutz voll, man läuft ohne Zeitlimit.',
    cost: { mineral: 4, bio: 3 },
  },
  {
    id: 'heizsystem',
    name: 'Heizsystem',
    text: 'Eine Heizweste mit Akku. Auf Glas hält der Schutz gegen die Kälte voll, man läuft ohne Zeitlimit. Braucht den Wärmekristall von Dorn (Codex).',
    cost: { mineral: 4, kristall: 2 },
    needsEntry: 'waermekristall',
  },
  {
    id: 'scanner',
    name: 'Scannerstation',
    text: 'Eine Antenne, die Art und Himmelsrichtung der Vorkommen im Umkreis von 500 m nennt, ohne Ort. Braucht eine Energieanlage in der Nähe. Gebaut an der Station, aufgestellt mit P.',
    cost: { mineral: 6, kristall: 3 },
  },
  {
    id: 'landeplattform',
    name: 'Landeplattform',
    text: 'Ein flacher Platz mit Lichtern, auf Glas. Die Systemkarte (M) bringt das Schiff und einen selbst dorthin, in einem Augenblick.',
    cost: { mineral: 5, kristall: 2 },
  },
  {
    id: 'tauchgeraet-2',
    name: 'Tauchgerät II',
    text: 'Eine größere Flasche und ein dichterer Schlauch. Unter Wasser reicht die Luft 150 s.',
    cost: { mineral: 5, kristall: 2, bio: 2 },
    requires: 'tauchgeraet-1',
  },
  // the functional modules (data/modules.ts, GDD section 8): built here, placed on foot with P
  {
    id: 'habitat',
    name: 'Habitat',
    text: 'Ein Unterschlupf mit Luftschleuse. Ein Notruf bringt einen hierher; in seiner Nähe schützt es vor allen Gefahren. Ein Stück flacher Boden genügt.',
    cost: { mineral: 8, bio: 4 },
    requires: 'triebwerk',
  },
  {
    id: 'lager',
    name: 'Lager',
    text: 'Regale und Kisten: 60 zusätzliche Inventarplätze, solange es steht.',
    cost: { mineral: 6, kristall: 1 },
    requires: 'triebwerk',
  },
  {
    id: 'energie',
    name: 'Energieanlage',
    text: 'Ein Kristallgenerator. Er versorgt Labor und Scannerstation im Umkreis von 50 m.',
    cost: { mineral: 6, kristall: 4 },
    requires: 'hitzeschutz-1',
  },
  {
    id: 'labor',
    name: 'Forschungslabor',
    text: 'Verknüpft Codex-Einträge schneller und zeigt Hinweise zur offenen Frage. Braucht eine Energieanlage in der Nähe.',
    cost: { mineral: 5, bio: 4, kristall: 2 },
    requires: 'energie',
  },
];

export const blueprint = (id: string): Blueprint | undefined => BLUEPRINTS.find((b) => b.id === id);

/** milestones: things the player gets to, with no cost (the cave's machine is on) */
export const MILESTONES: readonly string[] = ['maschine', 'observatorium', 'schatten', 'resonanz'];
