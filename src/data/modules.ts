// Functional modules (GDD, section 8; Phase 6): buildings placed on flat ground. A module is unlocked at the
// research station like a blueprint (the blueprint has the same id, data/research.ts) and placed on foot with P.
// What each one does is read by systems/modules.ts; the look is in world/modules.ts. Data only, no code paths.

export interface ModuleData {
  id: string;
  name: string;
  /** what it does, one or two sentences */
  text: string;
  /** metres: the area in which the module works (the habitat's shelter, the power's reach, the lab's hints) */
  range: number;
  /** inventory slots the module adds while it stands (the storage) */
  extraSlots?: number;
  /** the module needs a powered lab or power plant nearby: the lab needs the power plant */
  needs?: string;
  /** the module's colour on the ground, a placeholder shape */
  color: number;
}

export const MODULES: readonly ModuleData[] = [
  {
    id: 'habitat',
    name: 'Habitat',
    text: 'Ein Unterschlupf mit Luftschleuse. Ein Notruf bringt einen hierher, und in seiner Nähe hält einen keine Gefahr auf.',
    range: 25,
    color: 0xe8e0cf,
  },
  {
    id: 'lager',
    name: 'Lager',
    text: 'Regale und Kisten für Fundstücke: 60 zusätzliche Inventarplätze, solange es steht.',
    range: 6,
    extraSlots: 60,
    color: 0xc9a46a,
  },
  {
    id: 'energie',
    name: 'Energieanlage',
    text: 'Ein Kristallgenerator. Er versorgt Labor und Scannerstation im Umkreis von 50 m. Kein Stromnetz, nur Nähe.',
    range: 50,
    color: 0x7fd4e0,
  },
  {
    id: 'scanner',
    name: 'Scannerstation',
    text: 'Eine Antenne: Der Scan-Puls nennt im Umkreis von 500 m Art und Himmelsrichtung des nächsten Vorkommens, nicht seinen Ort. Braucht eine Energieanlage in der Nähe.',
    range: 500,
    needs: 'energie',
    color: 0x9fb0c8,
  },
  {
    id: 'landeplattform',
    name: 'Landeplattform',
    text: 'Ein flacher Platz mit Lichtern. Von der Systemkarte (M) aus wählt man ihn als Ziel: das Schiff und man selbst sind dann in einem Augenblick dort. Nur auf Glas.',
    range: 6,
    color: 0xdfe8f0,
  },
  {
    id: 'labor',
    name: 'Forschungslabor',
    text: 'Verknüpft Codex-Einträge schneller und zeigt Hinweise zur offenen Frage. Braucht eine Energieanlage in der Nähe.',
    range: 50,
    needs: 'energie',
    color: 0xb58cd6,
  },
];

export const module = (id: string): ModuleData | undefined => MODULES.find((m) => m.id === id);
