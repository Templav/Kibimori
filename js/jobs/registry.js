export const JOBS = [
  {
    id: 'forager',
    label: 'Forager',
    basePay: 14,
    energyCost: 10,
    hungerCost: 8,
    traitKey: 'logic',
    microPool: ['mash', 'match']
  },
  {
    id: 'pond_crew',
    label: 'Pond Crew',
    basePay: 16,
    energyCost: 12,
    hungerCost: 9,
    traitKey: 'neatness',
    microPool: ['timing', 'mash']
  },
  {
    id: 'runner',
    label: 'Courier',
    basePay: 15,
    energyCost: 14,
    hungerCost: 10,
    traitKey: 'energy',
    microPool: ['timing', 'match', 'mash']
  },
  {
    id: 'busker',
    label: 'Busker',
    basePay: 16,
    energyCost: 11,
    hungerCost: 8,
    traitKey: 'social',
    microPool: ['match', 'timing']
  }
];

export function estimateBaseShiftPay(pet, job) {
  const traitVal = pet.personality[job.traitKey] ?? 50;
  const chaosBonus = job.id === 'busker' ? (pet.personality.chaos - 50) * 0.08 : 0;
  return Math.max(8, Math.round(job.basePay + (traitVal - 50) * 0.14 + chaosBonus));
}

export function estimateJobPay(pet, job) {
  return estimateBaseShiftPay(pet, job);
}