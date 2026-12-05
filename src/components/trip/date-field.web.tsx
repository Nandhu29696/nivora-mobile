import { colors } from '@/core/theme';

/** The browser's own date picker (calendar pop-up, keyboard entry, locale formats). */
export function DateField({ label, value, min, onChange }: {
  label: string;
  /** YYYY-MM-DD */
  value: string;
  min?: string;
  onChange: (value: string) => void;
}) {
  return (
    <input type="date" aria-label={label} value={value} min={min} required
      onChange={(e) => { if (e.target.value) onChange(e.target.value); }}
      style={{
        minHeight: 46, borderRadius: 12, border: `1px solid ${colors.line}`, padding: '0 12px', fontSize: 15,
        color: colors.fg, backgroundColor: colors.surface, fontFamily: 'inherit', colorScheme: 'light',
      }} />
  );
}
