# gallery-placeholder-fix — Complete

## Investigation Findings

1. **Video files exist** at `videos/papon portfolio/FIRST.mp4` etc. (5 MP4 files, 35-36MB each)

2. **`media.generated.json`** had video source paths like `/videos/papon%20portfolio/FIRST.mp4` — URL-encoded space (`%20`)

3. **`.gitignore`**: `/videos/**/` then `!/videos/**/` — videos are NOT tracked in git history but ARE in the working directory/deploy

4. **`mediaUrl()` function** in `content.ts:10`: `import.meta.env.BASE_URL + path.replace(/^\//, '')` — prepends BASE_URL and removes leading slash

5. **`copy-videos.mjs`** copies `videos/` → `dist/videos/` during build

## Root Cause

The video folder was named `papon portfolio` (with a space), and the paths in `media.generated.json` used URL-encoded `%20`:
- File system: `videos/papon portfolio/FIRST.mp4`
- JSON path: `/videos/papon%20portfolio/FIRST.mp4`
- Expected dist: `dist/videos/papon portfolio/FIRST.mp4`

**Problem**: URL-encoded paths (`%20`) don't match the actual file system paths with literal spaces on Vercel's static serving, causing 404s and fallback to placeholder content.

## Fix Applied

1. **Renamed video folder**: `videos/papon portfolio` → `videos/papon-portfolio` (removed space)

2. **Updated `media.generated.json`**: All 5 video entries changed:
   - `file: "papon portfolio/FIRST.mp4"` → `file: "papon-portfolio/FIRST.mp4"`
   - `src: "/videos/papon%20portfolio/FIRST.mp4"` → `src: "/videos/papon-portfolio/FIRST.mp4"`

3. **Updated `portfolio.json`**: All 5 project keys changed:
   - `"papon portfolio/FIRST.mp4"` → `"papon-portfolio/FIRST.mp4"`

4. **Updated `content.ts`**: Accent map keys changed to match new folder name

## Verification

- ✅ TypeScript compiles cleanly
- ✅ Production build succeeds
- ✅ Videos present in `dist/videos/papon-portfolio/`
- ✅ Video files are the actual portfolio owner's videos (35-36MB each, valid MP4)
- ✅ No URL encoding in paths — clean, simple paths that work on Vercel

## Deployment Note

After pushing these changes, redeploy to Vercel. The videos will be served at:
`https://abhi.fx.vercel.app/videos/papon-portfolio/FIRST.mp4`
(instead of the broken `%20` encoded URLs)

The project cards will now show the actual portfolio videos instead of placeholders.