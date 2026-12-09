import {
  Salad, Soup, Drumstick, Bean, CookingPot, LeafyGreen, Wheat, EggFried, Sandwich,
  UtensilsCrossed, Sunrise, Sun, Moon, Sprout, Dumbbell, Home, LayoutGrid,
} from 'lucide-react';

// Ordered keyword rules: first match wins. Matched against the meal name, then its tags.
const MEAL_RULES = [
  [/salad|chickpea/i, Salad],
  [/chicken|tandoori|mutton|fish/i, Drumstick],
  [/rajma|bean|chana/i, Bean],
  [/khichdi|rice|biryani/i, CookingPot],
  [/palak|spinach|quinoa|green/i, LeafyGreen],
  [/upma|oats|porridge|soup/i, Soup],
  [/chilla|dosa|pancake|paratha/i, EggFried],
  [/paneer|tikka|wrap|roll/i, Sandwich],
  [/millet|wheat|grain/i, Wheat],
];

export function getMealIcon(meal) {
  const haystack = [meal?.name, ...(meal?.tags || [])].filter(Boolean).join(' ');
  const hit = MEAL_RULES.find(([re]) => re.test(haystack));
  return hit ? hit[1] : UtensilsCrossed;
}

export default function MealIcon({ meal, size = 24, className = '', strokeWidth = 1.75 }) {
  const Icon = getMealIcon(meal);
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}

const CATEGORY_ICONS = {
  all: LayoutGrid,
  breakfast: Sunrise,
  lunch: Sun,
  dinner: Moon,
  vegan: Sprout,
  'high-protein': Dumbbell,
  'comfort-food': Home,
};

export function CategoryIcon({ slug, size = 15, className = '' }) {
  const Icon = CATEGORY_ICONS[slug] || UtensilsCrossed;
  return <Icon size={size} strokeWidth={2} className={className} aria-hidden="true" />;
}
