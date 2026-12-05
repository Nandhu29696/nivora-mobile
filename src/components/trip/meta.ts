import type { BudgetStyle, ItineraryDay } from '@/core/queries';
import type { IconName } from '@/core/theme';

export const STYLES: { key: BudgetStyle; label: string; note: string; icon: IconName }[] = [
  { key: 'budget', label: 'Budget', note: 'Hostels, street food, public transport', icon: 'wallet-outline' },
  { key: 'mid', label: 'Mid-range', note: 'Good hotels, sit-down meals, some taxis', icon: 'business-outline' },
  { key: 'comfort', label: 'Comfort', note: 'Top hotels, nice dinners, taxis', icon: 'diamond-outline' },
];

/** Icons for the server's interest keys; anything new falls back to a star. */
const INTEREST_ICONS: Record<string, IconName> = {
  food: 'restaurant-outline', culture: 'color-palette-outline', history: 'library-outline',
  outdoors: 'trail-sign-outline', beach: 'umbrella-outline', nightlife: 'musical-notes-outline',
  shopping: 'bag-outline', family: 'people-outline', relax: 'leaf-outline',
};
export const interestIcon = (key: string): IconName => INTEREST_ICONS[key] ?? 'star-outline';

export const nightsLabel = (n: number) => (n === 0 ? 'Day trip' : `${n} night${n === 1 ? '' : 's'}`);
export const travellersLabel = (n: number) => `${n} traveller${n === 1 ? '' : 's'}`;

/** Local calendar date as YYYY-MM-DD. */
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const fromIso = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return iso(d) === s.trim() ? d : null;
};

/** The parts of a day that have something in them, each with its own label. (Labelling by
 * position after dropping empty ones called an afternoon "Morning".) */
export function dayParts(d: ItineraryDay): { label: string; icon: IconName; text: string }[] {
  const parts: { label: string; icon: IconName; text: string }[] = [
    { label: 'Morning', icon: 'partly-sunny-outline', text: d.morning },
    { label: 'Afternoon', icon: 'sunny-outline', text: d.afternoon },
    { label: 'Evening', icon: 'moon-outline', text: d.evening },
  ];
  return parts.filter((p) => p.text?.trim());
}
