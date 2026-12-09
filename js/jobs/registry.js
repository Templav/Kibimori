export const JOBS = [
  {
    id: 'forager',
    label: 'Forager',
    duration: 10,
    basePay: 18,
    energyCost: 14,
    hungerCost: 10,
    traitKey: 'logic'
  },
  {
    id: 'pond_crew',
    label: 'Pond Crew',
    duration: 12,
    basePay: 22,
    energyCost: 16,
    hungerCost: 12,
    traitKey: 'neatness'
  },
  {
    id: 'runner',
    label: 'Courier',
    duration: 9,
    basePay: 20,
    energyCost: 20,
    hungerCost: 14,
    traitKey: 'energy'
  },
  {
    id: 'busker',
    label: 'Busker',
    duration: 11,
    basePay: 21,
    energyCost: 15,
    hungerCost: 11,
    traitKey: 'social'
  }
];

export function estimateJobPay(pet, job) {
  const traitVal = pet.personality[job.traitKey] ?? 50;
  const chaosBonus = job.id === 'busker' ? (pet.personality.chaos - 50) * 0.08 : 0;
  return Math.max(8, Math.round(job.basePay + (traitVal - 50) * 0.16 + chaosBonus));
}