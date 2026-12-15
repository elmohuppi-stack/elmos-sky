import type { InsightData } from './types';

/**
 * the conclusions the codex draws. Phase 1b, the understanding test (ROADMAP): one chain on Mira. Two
 * observations (the stele's three lines, the veins that hum louder towards their tips) make a guess that the
 * player pairs by hand (`guess`, Plan 3.1); it names a place, and the survey point there confirms it (`after`). What one learns is a rule that
 * will serve again: the veins lead to places of the Cartographers and hum louder the closer one gets.
 */
export const INSIGHTS: InsightData[] = [
  {
    id: 'linien-der-stele',
    title: 'Die Linien der Stele',
    needs: ['stele', 'kristallader'],
    guess: true,
    text: 'Die drei Linien auf der Stele laufen in einem Punkt zusammen. Die Kristalladern neigen ihre Spitzen alle in eine Richtung und summen dorthin lauter. Vielleicht sind die Adern die Linien der Stele, und wo sie sich treffen, liegt etwas der Kartografen.',
    question: {
      text: 'Wo treffen sich die Kristalladern?',
      place: 'Südwestlich der Stele, dorthin, wohin die Spitzen der Ader neben ihr zeigen',
    },
  },
  {
    id: 'tiefenmarke-striche',
    title: 'Drei Striche, drei Ziele',
    needs: ['tiefenmarke'],
    text: 'Die Tiefenmarke zeigt in drei Richtungen. Die eine führt zum Vermessungspunkt an Land, die beiden anderen ins flache Meer. Wer ihnen folgt, findet mehr Markierungen der Kartografen.',
    question: {
      text: 'Wohin führen die beiden Striche ins Meer?',
      place: 'Ein Bogen im Schelf und ein Riff in den Flachen, nicht weit von der Tiefenmarke',
    },
  },
  {
    id: 'bogen-und-riff',
    title: 'Vermessen auch unter Wasser',
    needs: ['tiefenmarke', 'felsbogen', 'riff'],
    answers: ['tiefenmarke-striche'],
    text: 'Der Bogen und das Riff liegen auf den beiden Strichen. Die Kartografen haben das Meer vermessen wie das Land: Jede Markierung steht auf einer Linie, und jede Linie führt zur nächsten.',
  },
  {
    id: 'vermessen',
    title: 'Vermessen, nicht besiedelt',
    needs: ['stele', 'kristallader', 'vermessungspunkt'],
    answers: ['linien-der-stele'],
    after: ['linien-der-stele'],
    text: 'Wo die Adern sich treffen, liegt ein Vermessungspunkt. Die Kartografen haben Mira nicht bewohnt, sie haben es vermessen: Die Adern sind ihre Messlinien, die Stele ist eine Karte davon. Wo eine Ader lauter summt, ist ihr Ziel nah.',
  },  // the close of chapter 1 (Phase 6): the three fragments of the echoes name the place of Glas
  {
    id: 'lage-von-glas',
    title: 'Das Gerät auf Glas',
    needs: ['signalfragment', 'signalfragment-dorn', 'signalfragment-schatten'],
    text: 'Die drei Bruchstücke gehören zu einem Gerät, und die Frequenzen laufen zusammen: Ihre Signale zeigen über Dorn hinaus auf einen Körper aus Kristall und Frost. Es ist Glas, der nächste Planet, den man erreichen kann.',
    question: {
      text: 'Wo auf Glas steht das Gerät, das die Fragmente gesendet hat?',
      place: 'Auf Glas, im Tiefland, dorthin, wo die Frequenzen zusammenlaufen',
    },
  },
  // the answer to the open question (Phase 6, the resonance field on Glas): the device is the field, at the Tiefland
  {
    id: 'geraet-auf-glas',
    title: 'Das Gerät ist gefunden',
    needs: ['resonanzfeld', 'signalfragment-glas'],
    answers: ['lage-von-glas'],
    text: 'Der Kristallring im Tiefland ist das Gerät. Die Kristalle klingen nur in einer festen Reihe zusammen, und das Feld sendet auf Frequenz 81, dem Ton des Bruchstücks vom Eis. Das Gerät ist vollständig, wenn man die Reihe kennt.',
  },
];
