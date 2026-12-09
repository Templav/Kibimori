export const FOODS = [
  { name: 'Onigiri', cost: 8, hunger: 20, happiness: 5, hygiene: -3, chaos: 0, tag: 'Savory' },
  { name: 'Spicy Curry', cost: 14, hunger: 26, happiness: 10, hygiene: -6, chaos: 4, tag: 'Spicy' },
  { name: 'Strawberry Mochi', cost: 12, hunger: 15, happiness: 14, hygiene: -4, chaos: -2, tag: 'Sweet' },
  { name: 'Mystery Stew', cost: 10, hunger: 22, happiness: -2, hygiene: -5, chaos: 6, tag: 'Weird' },
  { name: 'Soggy Broccoli', cost: 6, hunger: 14, happiness: -8, hygiene: -2, chaos: 1, tag: 'Bitter' }
];

export const FOOD_NAMES = FOODS.map(f => f.name);