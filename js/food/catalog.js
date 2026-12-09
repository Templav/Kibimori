import { getItemsByCategory } from '../economy/itemCatalog.js';

export const FOODS = getItemsByCategory('food');
export const FOOD_NAMES = FOODS.map((f) => f.id || f.name);