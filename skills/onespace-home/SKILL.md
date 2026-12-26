---
name: onespace-home
description: Add a Home screen to OneSpace that becomes the main page, and move the current Substack and Medium dashboard to a Social page with a back link. Use when asked to build the OneSpace home page or match images/home.png. Frontend only. Does not change colours or the look of the existing Social content.
---

# OneSpace: Home screen

## Goal

OneSpace opens on a new **Home** screen. The dashboard that is the main page today becomes the **Social** page, reached from Home, with a slim bar to go back.

Match these two images:

- `images/home.png`: the new Home screen
- `images/social.png`: the current page with the back bar added

The images were rendered at 1300px wide in the dark theme. The numbers in them are examples; the app shows live data. If an image and this file disagree, follow this file.

## Hard rules

1. **Social stays the same.** Its cards, reminders, "See all", sync and writing ideas keep their current look and behaviour. The only visible addition is the back bar.
2. **No new colours.** Use only the CSS variables and the existing banner colours, as in the CSS below. Accents use `--orange`. Light, dark and system themes must all work.
3. **No invented data.** Show a number only if the API returns it. Unfinished features say "Soon" or "Later" and cannot be clicked.
4. **Frontend only.** No backend, database or API changes, and no new npm packages.
5. **No repeated stats.** The count per platform and the last published date appear only in the profile banner. The one extra figure is the combined total in the Stats section.

## Step 0: read first

Read these files and follow their conventions:

- `frontend/src/App.tsx`
- `frontend/src/components/` (`Header`, `ProfileBanner`, `ReminderStrip`, `PublicationPanel`)
- `frontend/src/api/client.ts` and `frontend/src/types/api.ts`
- `frontend/src/styles/index.css`

Then look at both images.

## Pages and routing

Use the URL hash, so no router package is needed:

| URL | Page |
|---|---|
| `#/social` | Social |
| anything else, including no hash | Home |

- Keep the current page in `App.tsx` state and update it on the `hashchange` event. Remove the listener on cleanup.
- Scroll to the top when the page changes.
- Browser Back and Forward, and reloading on `#/social`, must work.
- The header logo already links to `#`, so it opens Home without any change to `Header.tsx`.

## Files

| File | Change |
|---|---|
| `src/App.tsx` | Keep the theme logic, `Header` and footer. Choose the page from the hash. |
| `src/pages/SocialPage.tsx` | New. Move the rest of the current dashboard here as it is: state, loading, error message, reminders, banner, cards and loading notes. Add `BackBar` at the top. |
| `src/pages/HomePage.tsx` | New. The Home screen. |
| `src/components/BackBar.tsx` | New. |
| `src/components/HomeNav.tsx` | New. |
| `src/components/HomeSection.tsx` | New. One titled section with its rows. |
| `src/components/ReminderStrip.tsx` | Add one optional prop (see Reminder). |
| `src/styles/index.css` | Add the CSS below. Do not edit existing rules. |

## Home screen, top to bottom

1. **Header**: existing component, unchanged. The OneSpace logo here is the page's main title. Do not repeat the name in the navigation bar.
2. **Profile banner**: existing `ProfileBanner`, unchanged, using `getStats()`.
3. **Navigation bar**
4. **Reminder**, only when there is one
5. **Four sections** in a 2 x 2 grid
6. **Footer**: existing, unchanged.

### Navigation bar

Items in order: Home, Social, Calendar, Stats, Finance, Health.

- Home links to `#` and has `aria-current="page"`. Social links to `#/social`.
- The other four are plain `<span>` elements with `title="Coming soon"`. They are not links or buttons.

### Reminder

Reuse `ReminderStrip`. Add an optional prop `kind?: Reminder["kind"]` that shows only reminders of that kind.

- Home passes `kind="saturday"`, because the banner already shows how long ago the last post was.
- Social does not pass it, so it still shows every reminder.
- Apply the filter only when rendering. Loading, dismissing and cleaning up stored ids must still use the full list, otherwise Home would erase dismissals made on Social.
- If nothing is left after filtering, render nothing.

### Sections

| Section | Row | Icon | Right side | State |
|---|---|---|---|---|
| Social | Substack and Medium | `posts` | `Open →` | Link to `#/social` |
| Social | Writing ideas | `idea` | `6 ideas` (live) | Link to `#/social` |
| Social | LinkedIn and X | `share` | `Later` | Inactive |
| Calendar | This week | `calendar` | `Soon` | Inactive |
| Calendar | Publishing schedule | `pencil` | `Soon` | Inactive |
| Calendar | Tasks and habits | `tasks` | `Soon` | Inactive |
| Stats | Writing overview | `bars` | `20 posts total` (live) | Text only |
| Stats | Everything over time | `trend` | `Later` | Inactive |
| Finance and Health | Budget and expenses | `wallet` | `Later` | Inactive |
| Finance and Health | Walk, run and gym | `activity` | `Later` | Inactive |

Live values:

- **Writing ideas**: the number of ideas from `getSubstackWritingIdeas()` plus `getMediumWritingIdeas()`. Never call the refresh endpoints from Home.
- **Writing overview**: `substack_posts + medium_posts` from `getStats()`.
- Use the singular for 1 ("1 idea", "1 post total").
- Show `—` while loading or if the request fails. If either ideas request fails, show `—` rather than a partial count.
- If `getStats()` fails, show the existing `dashboard-error` message with Retry, below the navigation bar. The rest of Home still renders.

Row markup: rows that open a page are `<a class="home-row active">`, "Writing overview" is `<div class="home-row active">`, and inactive rows are `<div class="home-row">`. Each has an icon, `<span class="home-row-label">` and `<span class="home-row-value">`.

Each section is a `<section>` labelled by its `<h2>`.

### Icons

Inline SVG, like the rest of the app: `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `strokeWidth="1.8"`, round caps and joins, `aria-hidden="true"`. Path data:

| Name | Path |
|---|---|
| `posts` | `M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6` |
| `idea` | `M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0c-.6.5-.9 1.200-.9 3h-5.200c0-1.800-.3-2.500-.9-3Z` |
| `share` | `M8.500 13.300l7 4M15.500 6.700l-7 4M6 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM18 3a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM18 16a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z` |
| `calendar` | `M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18` |
| `pencil` | `M14 5l5 5M4 20l4.500-1 10-10a2.120 2.120 0 0 0-3-3l-10 10L4 20Z` |
| `tasks` | `M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6h8M12 12h8M12 18h8` |
| `bars` | `M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6M3 20h18` |
| `trend` | `M3 17l6-6 4 4 8-8M15 7h6v6` |
| `wallet` | `M5 6h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11M20 11h-4a2 2 0 0 0 0 4h4` |
| `activity` | `M3 12h4l3-8 4 16 3-8h4` |

## Social page

Add `BackBar` between the header and the existing content:

```html
<nav class="back-bar" aria-label="Breadcrumb">
  <a href="#"><span aria-hidden="true">←</span> OneSpace</a>
  <span class="back-bar-divider" aria-hidden="true">/</span>
  <span aria-current="page">Social</span>
</nav>
```

Nothing else on this page changes.

## CSS

Add this to the end of `index.css`:

```css
/* Home navigation and Social back bar */

.home-nav,
.back-bar {
  display: flex;
  align-items: center;
  min-height: 56px;
  padding: 0 24px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow);
  font-size: 16px;
}

.home-nav {
  gap: 32px;
  margin-bottom: 24px;
  overflow-x: auto;
  color: var(--muted);
  white-space: nowrap;
}

.home-nav a {
  padding: 6px 0;
  border-top: 2px solid transparent;
  border-bottom: 2px solid transparent;
  color: var(--text);
  font-weight: 500;
  text-decoration: none;
}

.home-nav a:hover,
.home-nav a[aria-current="page"] {
  border-bottom-color: var(--orange);
}

.home-nav a[aria-current="page"] {
  font-weight: 700;
}

.back-bar {
  gap: 12px;
  margin-bottom: 16px;
  color: var(--text);
  font-weight: 700;
}

.back-bar a {
  color: var(--orange);
  text-decoration: none;
}

.back-bar a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}

.back-bar-divider {
  color: var(--muted);
  font-weight: 400;
}

/* Home sections */

.home-nav + .reminder-strip {
  margin-bottom: 24px;
}

.home-nav + .dashboard-error {
  margin-top: 0;
}

.home-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px 24px;
  margin-bottom: 22px;
}

.home-section h2 {
  margin: 0 0 6px;
  padding: 13px 20px;
  border: 1px solid #d9e0ff;
  border-radius: 14px;
  background: linear-gradient(110deg, #edf0ff 0%, #e9edff 100%);
  color: #101936;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.home-row {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  min-height: 54px;
  padding: 0 20px;
  border-bottom: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 17px;
  text-decoration: none;
}

.home-row:last-child {
  border-bottom: 0;
}

.home-row svg {
  width: 24px;
  height: 24px;
  color: var(--muted);
}

.home-row.active {
  color: var(--text);
  font-weight: 500;
}

.home-row.active svg {
  color: var(--orange);
}

.home-row-value {
  color: var(--muted);
  font-size: 15px;
  font-weight: 400;
  text-align: right;
  white-space: nowrap;
}

.home-row.active .home-row-value {
  color: var(--text-secondary);
}

a.home-row:hover .home-row-label {
  text-decoration: underline;
  text-underline-offset: 4px;
}

:root[data-theme="dark"] .home-section h2 {
  border-color: #303c69;
  background: linear-gradient(110deg, #202a4b, #242e50);
  color: #f2f4ff;
}

@media (max-width: 700px) {
  .home-nav,
  .back-bar {
    min-height: 50px;
    padding: 0 16px;
    border-radius: 16px;
    font-size: 14px;
  }

  .home-nav {
    gap: 22px;
  }

  .home-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .home-section h2 {
    padding: 11px 14px;
    font-size: 17px;
  }

  .home-row {
    gap: 12px;
    min-height: 48px;
    padding: 0 14px;
    font-size: 15px;
  }

  .home-row-value {
    font-size: 13px;
  }
}
```

The hex colours above are copied from the existing profile banner.

## Out of scope

Do not build these, or add placeholders for them beyond the "Soon" and "Later" rows:

- The "Ask anything" search box, because there is no Ask feature behind it
- A notification bell, because the reminder strip already does that job
- A "Today: 3 tasks" tile, because there is no task data
- Calendar, Stats, Finance or Health pages

## Check before finishing

- [ ] `npm run build` passes in `frontend/`
- [ ] At 1300px in the dark theme, Home matches `images/home.png` and Social matches `images/social.png`
- [ ] Apart from the back bar, Social looks the same as before the change, in light and dark
- [ ] Home works in light and dark, and at 1300px, 900px and 390px, with no overlap or sideways page scrolling
- [ ] Home to Social and back works using the links, the logo, and browser Back and Forward; reloading on `#/social` stays there
- [ ] Dismissing a reminder on one page keeps it dismissed on the other
- [ ] With the backend stopped, Home still shows its layout, an error with Retry, and `—` for live values
- [ ] No page errors in the browser console

Do not commit unless asked. After the change, retake `docs/images/dashboard.png` from the new Home screen if the user agrees.
