import type { CreatureData, ReactivePlantData } from './types';

/** what a scan mark calls an animal or a plant the pulse passed (GDD 4: the scanner names the kind) */
export const CREATURE_NAMES: Record<CreatureData['kind'], string> = {
  besucher: 'Schiffsbesucher',
  dieb: 'Kristalldieb',
  krebs: 'Krebs',
  schnecke: 'Schnecke',
  echse: 'Echse',
  skarabaeus: 'Skarabäus',
  pinguin: 'Pinguin',
  eiskaefer: 'Eiskäfer',
  robbe: 'Robbe',
  eisrabe: 'Eisrabe',
  begleiter: 'Begleiter',
};

export const PLANT_NAMES: Record<ReactivePlantData['kind'], string> = {
  sporenpilz: 'Sporenpilz',
  sprungpflanze: 'Sprungpflanze',
  signalpflanze: 'Signalpflanze',
  wuestenblume: 'Wüstenblume',
  frostblume: 'Frostblume',
};
