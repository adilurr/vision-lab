# Vision Lab — Design System

## 1. Visual Direction
A dark **Vision Lab** workbench aesthetic built around precision and clarity:
- Near-black background (`#07090F`) with a subtle `28px` technical grid and faint corner glows.
- Translucent glass panels (`backdrop-blur`) with soft `1px` slate borders.
- Electric cyan (`#22D3EE`) for primary actions and active states; violet (`#8B5CF6`) for secondary model/tag highlights.
- Monospace typography (`JetBrains Mono`) for numbers, scores, coordinates, and model metadata.
- Compact workbench header instead of a centered marketing hero; no default blue buttons.

## 2. Color Tokens (`tailwind.config.js`)
| Token | Value | Usage |
| --- | --- | --- |
| `lab-bg` | `#07090F` | Main page canvas |
| `lab-surface` | `rgba(15, 20, 32, 0.72)` | Glass panel background |
| `lab-surface-solid` | `#0F1420` | Solid fallback surface |
| `lab-border` | `rgba(148, 163, 184, 0.16)` | Hairline panel and divider borders |
| `lab-text` | `#F1F5F9` | Primary headings and body copy |
| `lab-muted` | `#94A3B8` | Helper text and secondary metadata |
| `lab-cyan` | `#22D3EE` | Primary CTA, focus rings, active highlights |
| `lab-violet` | `#8B5CF6` | Secondary badges and detection accents |
| `lab-success` | `#34D399` | Healthy status indicators |
| `lab-danger` | `#FB7185` | Validation and network errors |

## 3. Type Scale
- **UI Font (`font-sans`):** `Space Grotesk` (Google Fonts)
- **Data Font (`font-mono`):** `JetBrains Mono` (Google Fonts)
- **App Title:** `1.125rem` (`text-lg`), `font-semibold`, tight tracking
- **Section Headings:** `0.875rem` (`text-sm`), uppercase `font-mono`, `tracking-wider`, `text-lab-muted`
- **Body Copy:** `0.9375rem`–`1rem` (`text-[15px]` / `text-base`), `text-lab-text`
- **Metrics / Scores / Labels:** `0.75rem`–`0.875rem` (`text-xs` / `text-sm`), `font-mono`, `tabular-nums`

## 4. Spacing & Radius
- **Workbench max width:** `72rem` (`max-w-workbench`)
- **Panel padding:** `1.25rem` (`p-panel`)
- **Section gap:** `1.75rem` (`gap-section` / `1rem` on mobile)
- **Radii:** `rounded-panel` (`1rem`), `rounded-control` (`0.625rem`), `rounded-badge` (`0.375rem`)

## 5. Component Rules
- Keep components small and single-purpose with comments explaining non-obvious logic.
- Every interactive control must have a visible `:focus-visible` cyan ring and accessible `aria-label`.
- Respect `prefers-reduced-motion` via CSS media queries and motion settings.
- Stack panels vertically on viewports `< 768px` (down to `360px` width) without horizontal overflow.
