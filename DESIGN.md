---
name: "Fabian Roßmann Portfolio"
description: "Large name, terracotta ends, grey project section, tiles."
colors:
  background: "#ffffff"
  surface: "#f7f6f7"
  text: "#1c1b1d"
  muted: "#5c5a5e"
  border: "#dcdadd"
  border-strong: "#8f8c91"
  terracotta: "#a3422f"
  terracotta-hover: "#7f2e20"
  band: "#a3422f"
  focus: "#0a5fb4"
  dark-background: "#171618"
  dark-surface: "#201f22"
  dark-text: "#eeedef"
  dark-accent: "#ee9478"
  dark-band: "#7f2e20"
typography:
  website: '"IBM Plex Sans Variable", "Helvetica Neue", Arial, sans-serif'
  mono: '"IBM Plex Mono", ui-monospace, Consolas, monospace'
rounded:
  control: "3px"
---

# Design System: Fabian Roßmann Portfolio

`src/styles/global.css` holds the token values. This file explains the choices.

## Idea

The page has a rhythm: a terracotta opening, a white record of work, a grey project section with white tiles, a white record of skills and education, and a terracotta close.

Interest comes from layout, type size, and colour blocks. Do not add illustrations or decorative widgets. The owner rejected both.

## Colour

- Terracotta fills the hero and Contact. Elsewhere it marks links and primary actions only.
- Selected Work is a neutral grey block with white tiles in the light theme and a near-black block in the dark theme. It never goes dark in the light theme. The CV section uses the same block.
- In the CV section, the tile that invites visitors to create their own CV has the soft terracotta tint, so it reads as separate from Fabian’s CV.
- The current job sits on a soft terracotta tint.
- Greys are neutral. Do not add cream, parchment, or tinted paper to the website.
- Dark mode uses the same layout on near-black, with a darker band and a lighter terracotta link colour for contrast.
- Blue is for focus outlines only. Inside the band, focus outlines are white.

## Voice

- German text addresses visitors with "du", never "Sie".

## Typography

- The website uses IBM Plex Sans for text and for the name, because the ß in IBM Plex Mono is an archaic form. It uses IBM Plex Mono for page and section headings, dates, and technology lists. Do not use mono for body text or small decorative labels.
- CV paper uses IBM Plex Sans only. See the CV section.
- The name stays on one line, up to 7rem. Section headings go up to 3.75rem, the current job up to 2.5rem, and project titles up to 2rem. Other entry headings are 1.25rem or 1rem.
- Labels use sentence case. Do not use tracked capitals.

## Layout

- The header, band, and sections share one 84rem width and one left edge.
- Section headings sit above their content. From 64rem, dates and labels use a 13rem left column.
- Projects and skill groups are two-column grids. Contact is three tiles. Jobs and degrees are ruled rows inside one tile, with facts on the left and detail on the right.
- The portrait sits opposite the name, up to 18rem wide. On phones it is a small square above the name. The source photo is only 400px, so do not enlarge it without a bigger file.

## Components

- **Tiles:** 6px corners, no shadow, no accent bar. They hold the current job, the earlier jobs, projects, skill groups, education, and contact links. Never nest them.
- **Buttons:** 3px corners, 44px minimum height. Hover changes colour only.
- **Lists of technologies:** comma-separated text.
- **Header:** opaque background with a hairline.
- **Shadows:** the open mobile menu and the on-screen CV paper only.

## Not found page

- A terracotta band with a large 404, one sentence, and links to the homepage, CV, and CV builder. GitHub Pages serves `404.html` for every missing address. Addresses under `/de/` are sent to `/de/404/`.

## CV

- The paper has a white header with the name on the left, the photo on the right, and a terracotta line below. Do not use large filled areas on paper: they waste ink, turn grey in black and white, and home printers cannot print to the edge.
- One font. Body text is 10.5pt, no text is below 10pt, and only the headings, the headline, and the line use colour.
- Text runs in one column. The job title and employer come first, with the dates at the end of the same line. Skills and languages are lines of text with a bold label.
- The bar and the backdrop follow the site theme. The paper stays white.
- Sections spread over the page height, so both languages fill one A4 page.

## CV Builder

- The page title sits on the terracotta band. Each form section is a tile. The paper uses the chosen accent colour for its line, headline, and headings.

- The editor is on the left and the A4 preview on the right. Below 64rem, Edit and Preview become tabs.
- The preview shows the whole page by default. The zoom button switches to full width.
- Content comes first. Document language and accent colour sit above the preview, because they change the document and not the text.
- An empty draft offers a fictional example. The offer disappears as soon as the draft has content.
- Each section heading has its add button on the same line. Records are separated by lines, not boxes.
- Move and remove are 44px symbol buttons with a full accessible name and a tooltip. Move buttons and the drag handle appear only when there is more than one record. Remove stands apart from the move buttons.
- Removing a record that contains text asks first and names the record. Cancel has the initial focus. Empty records go without a question.
- Removing a record shows an undo bar that stays until it is used or dismissed. Repeated undo restores earlier removals.
- After a move, the pressed button stays under the pointer and the record flashes once. While dragging, long records shrink to their title.
- The accent swatches have hidden text names, a tooltip, and a ring on the selected colour. Every accent has at least 4.5:1 contrast on white paper.
- The command bar shows save state, fit state, and the print action. Standard spacing runs first, then compact spacing. If neither fits, printing stops until the user shortens the named section.
- The paper is white in both themes. Print output uses the same DOM as the preview and hides everything else.

## Avoid

These patterns make the site look generated:

- Terracotta on cream or parchment (terracotta on white is fine), purple gradients, and glass effects
- Nested cards, glowing card shadows, and accent bars on card edges
- Pill tags and technology logos beside every skill
- Small uppercase labels with wide tracking
- Hover lifts, scroll reveals, and animation without a meaning
- Status badges that repeat a fact already shown, such as "Current role" next to "Present"
- Claims without a source, slogans, and phrases such as "private by design"
