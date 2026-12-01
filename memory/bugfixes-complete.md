# bugfixes-complete

All bug fixes and improvements are complete:

1. **Removed `colorize()` function** from `src/lib/loadingMarble.ts` — was globally tinting everything red
2. **Added red tint only inside sphere hit test** — `color = color * vec3(1.5, 0.3, 0.3)` when `discriminant > 0.` (marble ball hit)
3. **Red tint matches landing page** — `vec3(1.5, 0.3, 0.3)` corresponds to the landing page accent `rgb(239 68 68)`
4. **Background stays grayish white** — `vec3(.48 + .12 * horizon)` unchanged
5. **Vein patterns visible** — from the `stone()` function's procedural `line`/`vein` patterning
6. **Build passes** — TypeScript and Vite both clean, no errors
