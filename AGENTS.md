<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- The home page is `src/routes/index.tsx` (hero) plus `src/components/HomeSections.tsx` (all lower sections); add new home sections there rather than new routes. Why: keeps the single-page marketing site in one place.
- Every site picture is a real file in `src/assets`, imported only by `src/lib/site-images.ts` (with its alt text); components import from there. Why: one place to swap a photo or edit its description, and the pictures live with the code.
- Prompts for every picture live in `docs/image-prompts.md`; alt text stays a short, plain description of what the picture shows, never a prompt. Why: one style guide keeps replacement photos consistent.
- Site copy is written the way a Kenyan business owner would say it: plain words, short sentences, concrete details (M-Pesa, Ruiru, Thika Road), no filler like "seamless", "premium", "calm", "tailored" or "unlock", no em dashes, no "not X but Y" lines. Why: the earlier copy read like generic AI text. Keep the FAQ questions "How long does a project take?" and "What happens after launch?" worded exactly, because tests look them up.
- Shared section helpers (Badge, SplitBtn, Words, useAutoplay, PageArt, PageHero, SiteButton) live in `src/components/site-ui.tsx`; /about content is `AboutSections.tsx`, /how-we-work content is `HowWeWorkSections.tsx`. Why: each page owns its sections while sharing one look.
- Home and inner-page photographic heroes share `HeroRipples`, with pointer effects initialized only after hydration. Why: the same glass treatment stays consistent without duplicating animation logic.
- The founder card on /about reuses the exact product-card markup (`.prod-card-*` children) inside `.founder-card`; the shell, layout, bottom fade and hover are shared through `:is(.prod-card, .founder-card)` rules in `src/styles.css`, keyed off `data-tone`, and only `.prod-card` gets the sticky stacking. Why: the owner wants them identical, with one place to change it.
- Picture placeholders are rendered as a CSS `<style>` from `placeholderBySrc`, never by mutating `<img>` attributes before hydration. Why: avoids server/browser markup mismatches.
- Keep FAQ answer visibility in React state without scroll-reveal transforms or forced GPU layers on question cards; switch answer height immediately and disable collapsed-answer pointer events so moving or invisible answers cannot intercept rapid taps. Collapsed answer grid children must have min-height zero.
- The mobile menu owns its outside-pointer dismissal and document scroll lock, restoring the previous styles and scroll position on cleanup so navigation does not leave the page locked.
- The fixed navigation wrapper must ignore pointer events while the visible header and open menu accept them; the hidden menu retains layout height and must not block page controls underneath.
- Hero carousels use the shared hero-cycle hook; the home welcome and original headline occupy one progress step, keeping text timing and progress duration synchronized.
- Experience figures read the shared site-facts value so home, portfolio and about stay consistent.
- Analytics (Google Analytics via connector env var + Vercel Analytics) mount once in `src/components/Analytics.tsx` from the root route. Why: one place for tracking.
- Sitemap is router-derived (`src/lib/sitemap.ts`, `src/routes/sitemap[.]xml.ts`); every route sets `staticData.sitemap`. Why: new pages make an explicit decision.
