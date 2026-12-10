import type { InsightData } from './types';

/**
 * the conclusions the codex draws. Phase 1b, the understanding test (ROADMAP): one chain on Mira. Two
 * observations (the stele's three lines, the veins that hum louder towards their tips) give a conclusion
 * that names a place; there lies the survey point, which closes the chain. What one learns is a rule that
 * will serve again: the veins lead to places of the Cartographers and hum louder the closer one gets.
 */
export const INSIGHTS: InsightData[] = [
  {
    id: 'linien-der-stele',
    title: 'Die Linien der Stele',
    needs: ['stele', 'kristallader'],
    text: 'Die drei Linien auf der Stele laufen in einem Punkt zusammen. Die Kristalladern neigen ihre Spitzen alle in eine Richtung und summen dorthin lauter. Vielleicht sind die Adern die Linien der Stele, und wo sie sich treffen, liegt etwas der Kartografen.',
    question: {
      text: 'Wo treffen sich die Kristalladern?',
      place: 'Südwestlich der Stele, dorthin, wohin die Spitzen der Ader neben ihr zeigen',
    },
  },
  {
    id: 'vermessen',
    title: 'Vermessen, nicht besiedelt',
    needs: ['stele', 'kristallader', 'vermessungspunkt'],
    answers: ['linien-der-stele'],
    text: 'Wo die Adern sich treffen, liegt ein Vermessungspunkt. Die Kartografen haben Mira nicht bewohnt, sie haben es vermessen: Die Adern sind ihre Messlinien, die Stele ist eine Karte davon. Wo eine Ader lauter summt, ist ihr Ziel nah.',
  },
];
