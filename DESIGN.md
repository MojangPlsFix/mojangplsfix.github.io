---
name: "Fabian Roßmann Portfolio"
description: "Practical modernism for a warm, evidence-led engineering portfolio."
colors:
  parchment: "#f7f1e8"
  warm-surface: "#fffaf3"
  porcelain: "#ffffff"
  dark-umber: "#29231f"
  muted-taupe: "#675d55"
  hairline-clay: "#d9cabe"
  strong-clay: "#bda99a"
  terracotta: "#a3422f"
  deep-terracotta: "#7f2e20"
  pale-terracotta: "#f1d8cb"
  on-terracotta: "#ffffff"
  cool-teal: "#126b75"
  night-umber: "#1c1816"
  charcoal-surface: "#26211e"
  raised-umber: "#302925"
  parchment-text: "#f8eee5"
  muted-parchment: "#c9b9ac"
  dark-border: "#51463f"
  dark-border-strong: "#6d5c52"
  light-terracotta: "#ee9478"
  peach-hover: "#ffb199"
  dark-terracotta-wash: "#4a2b24"
  dark-on-terracotta: "#25120d"
  sea-glass-focus: "#75d4dc"
  cv-terracotta: "#8d3525"
  cv-border: "#d7b8aa"
  cv-paper: "#fffdf9"
  cv-navy: "#243f66"
  cv-forest: "#28513d"
  cv-plum: "#60364f"
  cv-graphite: "#41464c"
typography:
  display:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(2.55rem, 6vw, 4.8rem)"
    fontWeight: 680
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  headline:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(2.25rem, 4.7vw, 3.75rem)"
    fontWeight: 680
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  title:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(1.2rem, 2vw, 1.5rem)"
    fontWeight: 680
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  body:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.78rem"
    fontWeight: 760
    lineHeight: 1.65
    letterSpacing: "0.14em"
  navigation:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.93rem"
    fontWeight: 570
    lineHeight: 1.65
  control:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 680
    lineHeight: 1.15
  builderDisplay:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(2.35rem, 5vw, 4.25rem)"
    fontWeight: 680
    lineHeight: 1.08
  builderNoScript:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "2rem"
    fontWeight: 680
    lineHeight: 1.08
  builderPanelTitle:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.55rem"
    fontWeight: 680
    lineHeight: 1.08
  builderSection:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.18rem"
    fontWeight: 680
    lineHeight: 1.08
  builderIntro:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.08rem"
    fontWeight: 400
    lineHeight: 1.65
  builderLabel:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.88rem"
    fontWeight: 670
    lineHeight: 1.35
  builderStatus:
    fontFamily: '"Geist Variable", "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.82rem"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  focus: "0.2rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  pill: "999px"
  cv: "3mm"
spacing:
  xs: "0.45rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.4rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.terracotta}"
    textColor: "{colors.on-terracotta}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    padding: "0.7rem 1.05rem"
  button-primary-hover:
    backgroundColor: "{colors.deep-terracotta}"
    textColor: "{colors.on-terracotta}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    padding: "0.7rem 1.05rem"
  button-secondary:
    backgroundColor: "{colors.warm-surface}"
    textColor: "{colors.dark-umber}"
    typography: "{typography.control}"
    rounded: "{rounded.sm}"
    padding: "0.7rem 1.05rem"
  theme-toggle:
    backgroundColor: "{colors.warm-surface}"
    textColor: "{colors.dark-umber}"
    rounded: "{rounded.sm}"
    width: "44px"
    height: "44px"
  navigation-link:
    backgroundColor: "transparent"
    textColor: "{colors.muted-taupe}"
    typography: "{typography.navigation}"
    padding: "0.45rem 0"
  chip:
    backgroundColor: "{colors.porcelain}"
    textColor: "{colors.dark-umber}"
    rounded: "{rounded.pill}"
    padding: "0.45rem 0.75rem"
  timeline-card:
    backgroundColor: "{colors.warm-surface}"
    textColor: "{colors.dark-umber}"
    rounded: "{rounded.md}"
    padding: "1.4rem"
  project-card:
    backgroundColor: "{colors.warm-surface}"
    textColor: "{colors.dark-umber}"
    rounded: "{rounded.lg}"
    padding: "1.4rem"
  contact-card:
    backgroundColor: "{colors.warm-surface}"
    textColor: "{colors.dark-umber}"
    rounded: "{rounded.md}"
    padding: "1rem 1.15rem"
---

# Design System: Fabian Roßmann Portfolio

## Overview

**Creative North Star: "The Quiet Systems Notebook"**

The portfolio uses practical modernism: a warm, orderly field for professional evidence rather than a decorative technology showcase. Large editorial headings create immediate hierarchy, while compact cards, labels, and controls organize detail with the discipline of a well-kept engineering notebook.

Warm parchment and terracotta prevent the system from feeling sterile. Dark mode preserves the same earthen character instead of becoming a separate neon identity. The interface is calm but not passive: strong type, crisp rules, and selective accents make each section easy to scan without competing with the work itself.

The system explicitly rejects generic corporate blue as its identity and avoids motion spectacle. Interaction feedback should be brief, local, and functional.

**Key Characteristics:**
- Warm paper-like canvases in both light and dark themes
- Oversized variable-weight headings with compact tracking
- Modular evidence cards with visible, low-contrast boundaries
- Terracotta reserved for orientation, action, and status
- Dense, workmanlike controls softened by measured curves
- Flat surfaces with selective ambient lift

## Colors

Terracotta and parchment form a warm professional palette; dark mode translates the same clay-and-paper relationship into deep umber surfaces.

### Primary
- **Terracotta** (`terracotta`): primary actions, eyebrow labels, organization links, current-entry markers, and qualification rules.
- **Deep Terracotta** (`deep-terracotta`): light-theme hover states and stronger emphasis.
- **Pale Terracotta** (`pale-terracotta`): restrained status fills and portrait backing planes.
- **Light Terracotta** (`light-terracotta`): dark-theme primary accent with sufficient contrast against umber surfaces.
- **Peach Hover** (`peach-hover`): dark-theme hover emphasis.
- **Dark Terracotta Wash** (`dark-terracotta-wash`): dark-theme soft accent surface.

### Secondary
- **Cool Teal** (`cool-teal`) and **Sea-Glass Focus** (`sea-glass-focus`): focus visibility only. They provide a perceptual contrast that terracotta cannot reliably supply in every theme.

### Neutral
- **Warm Parchment** (`parchment`): the light-theme page canvas.
- **Warm Surface** (`warm-surface`) and **Porcelain** (`porcelain`): cards, controls, and stronger nested surfaces.
- **Dark Umber** (`dark-umber`) and **Muted Taupe** (`muted-taupe`): primary and secondary light-theme text.
- **Hairline Clay** (`hairline-clay`) and **Strong Clay** (`strong-clay`): dividers, card borders, and control boundaries.
- **Night Umber** (`night-umber`), **Charcoal Surface** (`charcoal-surface`), and **Raised Umber** (`raised-umber`): dark-theme canvas and surface steps.
- **Parchment Text** (`parchment-text`) and **Muted Parchment** (`muted-parchment`): dark-theme text hierarchy.
- **Dark Border** (`dark-border`) and **Dark Strong Border** (`dark-border-strong`): dark-theme boundaries.

The print CV uses the same warm family in a denser form: warm white paper, dark brown text, terracotta section headings, and pale clay rules.

**The Terracotta Signal Rule.** Terracotta identifies action, orientation, or current status; it is not a general-purpose fill for large surfaces.

**The Same Earth Rule.** Dark mode must remain an earthen translation of light mode, not a blue, purple, or neon replacement.

## Typography

**Display Font:** Geist Variable (with Helvetica Neue, Arial, and sans-serif fallbacks)  
**Body Font:** Geist Variable (with Helvetica Neue, Arial, and sans-serif fallbacks)  
**Label Font:** Geist Variable (with Helvetica Neue, Arial, and sans-serif fallbacks)

**Character:** A single variable grotesk creates continuity between bold editorial statements and compact technical detail. Hierarchy comes from scale, weight, tracking, and case rather than mixing typefaces.

### Hierarchy
- **Display** (680, `display`, 1.08): hero statements, limited to approximately 16 characters per line by the incumbent measure.
- **Headline** (680, `headline`, 1.08): major section titles with tight tracking.
- **Title** (680, `title`, 1.08): card and group headings.
- **Body** (400, `body`, 1.65): readable descriptions and supporting evidence; hero summaries stop at 42rem and section introductions stop at 44rem.
- **Label** (760, `label`, uppercase): compact eyebrow labels that announce section context in terracotta.
- **Navigation** (570, `navigation`): quiet, compact wayfinding that remains subordinate to page headings.
- **Control** (680, `control`): direct action labels with enough weight to remain legible at compact sizes.

The print CV uses the same family at a readable 10pt body size with a 26pt identity heading, 11.5pt uppercase section headings, and 10.1pt entry titles. Its density is specific to A4 output and must not be transferred to the website.

The CV builder uses a fixed product type scale. Form labels, status text, and controls do not use fluid display sizing. The generated document keeps a 9.5pt body floor in both density modes.

**The One Typeface Rule.** Use the Geist Variable family for both expression and utility; create contrast through disciplined hierarchy, not a decorative second face.

## Layout

The website uses a centered 66rem content measure and a 74rem wide measure, each with fluid side gutters. Major sections are separated by hairline rules and generous vertical intervals (`clamp(5rem, 10vw, 9rem)`), while cards use compact internal spacing.

The hero becomes a two-column text-and-portrait composition at 42rem. At the same breakpoint, timeline entries gain a date/content split and project and skill grids move to two columns. Four projects retain an equal-weight 2×2 composition on desktop. At 64rem, the header becomes an explicit three-zone grid with identity left, navigation physically centered, and download/theme utilities right. Below that breakpoint, the candidate name and `Software Engineer · Austria` remain visible beside the 44px theme and disclosure controls. Below 26rem, the disclosure control becomes icon-only to preserve reflow.

Spacing is deliberately bimodal: generous space separates narrative chapters; compact gaps cluster related evidence. Do not average these into uniformly medium spacing.

The CV is a fixed 210mm × 297mm A4 composition with 11–13mm page insets, a two-column identity header, readable date/content rows, and strict break avoidance. It omits Selected Work and gives all approved qualifications a dedicated full-width section after Languages in ATS-friendly DOM order. A compact action toolbar appears only in the screen preview. Its fixed print grid is a separate layout mode, not a responsive web breakpoint.

**The Chapter-and-Evidence Rule.** Use large pauses between sections and tight grouping within evidence cards.

## Elevation & Depth

The system is flat with selective lift. Borders, tonal surface changes, and spacing provide most depth. The portrait uses the ambient shadow token (`0 18px 48px rgb(77 45 28 / 9%)` in light mode; `0 18px 48px rgb(0 0 0 / 25%)` in dark mode), project cards use a very light warm shadow (`0 10px 30px rgb(77 45 28 / 5%)`), and the open mobile navigation uses the ambient shadow. Other cards remain flat.

The CV preview may use a stronger paper shadow on screen, but print output removes it completely.

**The Flat-by-Default Rule.** Add a shadow only when a surface must read as a physical object or temporary overlay; ordinary evidence cards rely on borders and tone.

## Shapes

The form language progresses by scale: compact controls use gently curved 0.5rem corners, ordinary evidence containers use 1rem corners, and large image or project surfaces use 1.5rem corners. Tags and status chips use fully rounded 999px pills.

Borders are thin and warm rather than gray. The current timeline entry and qualification rows use a narrow terracotta edge as a directional marker. The portrait combines a large rounded image with an offset soft-color plane, creating the system’s clearest recurring silhouette.

The CV reduces curvature to a compact 3mm portrait corner and relies more heavily on straight rules because space and scanning order take precedence.

**The Radius Follows Scale Rule.** Increase curvature with the physical size of the surface; do not give every element the same radius.

## Components

Components are compact and workmanlike: clear borders, strong labels, modest curves, and state changes that communicate without spectacle.

### Buttons
- **Shape:** compact rounded rectangle (0.5rem) with a minimum 2.9rem touch height.
- **Primary:** terracotta fill, white label, matching border, and 0.7rem × 1.05rem padding.
- **Hover / Focus:** deepen the terracotta and lift by 1px over 160ms; use a 3px teal focus outline with 4px offset.
- **Secondary:** warm surface with strong clay border and dark umber text; hover shifts to pale terracotta without imitating the primary fill.
- **Small:** preserve the same structure at a 2.5rem minimum height and 0.55rem × 0.85rem padding.

### Chips
- **Style:** porcelain or raised-umber surface, strong clay border, pill silhouette, and 0.45rem × 0.75rem padding.
- **Use:** technologies, interests, and compact status only; chips are labels, not miniature cards.

### Cards / Containers
- **Timeline:** 1rem corners, warm surface, 1px clay border, and 1.4rem padding; the current entry gains a narrow terracotta leading marker.
- **Project:** 1.5rem corners, clipped content, warm surface, and the system’s lightest ambient shadow; content receives 1.4rem padding.
- **Skill:** 1rem corners and flat bordered surface, allowing internal chips to carry the detail.
- **Contact:** 1rem corners and flat bordered surface; hover changes the border to terracotta.

### Theme Toggle
- **Sun/Moon Button:** a native 44×44px button with 0.5rem corners, warm surface, strong clay border, one visible decorative icon, and a dynamic accessible label that names the next theme.
- System preference sets the initial theme only. The first click selects the opposite resolved theme; later clicks alternate and persist the explicit light or dark choice.
- Focus uses the global teal outline rather than a decorative glow.

### Navigation
- The sticky header uses a translucent theme-matched canvas, a subtle bottom rule, and 16px backdrop blur.
- Desktop uses equal flexible side zones around physically centered navigation. Links use muted text at medium weight and become primary text on hover.
- Below 64rem, navigation becomes a bordered disclosure control with a raised, shadowed menu surface. Menu rows receive pale terracotta on hover.

### Portrait
- The square portrait uses 1.5rem corners, a thin clay border, ambient shadow, and an offset pale-terracotta backing plane.
- The portrait has no overlaid caption; identity belongs to the header and hero heading.
- The portrait is a signature identity object; do not repeat this layered treatment on generic cards.

**The Local Feedback Rule.** State changes affect the control being used through color, border, outline, or a 1px lift. They do not animate surrounding layout.

## CV Builder Workspace

The CV builder is an Operate-mode workspace inside the existing visual system. It uses familiar form controls and keeps the task state visible. Brand expression comes from the parchment canvas, clay borders, terracotta actions, and exact spacing.

### Form pattern

The editor is one bordered surface with sections divided by hairlines. Each section has one heading and a compact field grid. Repeatable records use a small fieldset boundary because the boundary explains which move and remove controls affect which record.

Inputs use the strong clay border, warm raised surface, 0.5rem radius, and a 44px minimum height. Labels stay above controls. Help text follows the related control and uses the muted text color.

Add controls use a quiet outlined treatment. Move and remove controls keep visible text and native disabled states. The full draft deletion control sits alone after the form and does not imitate the primary print action.

### Preview pattern

The preview is a physical A4 paper object on screen. It uses warm white paper, a measured shadow, and the selected print accent. Website theme changes never make the paper dark.

At desktop widths, the editor and preview share a split workspace. The preview panel stays sticky while the editor scrolls. The paper scales to the available panel width without changing its measured A4 layout.

The printed document uses the same DOM as the preview. Print media removes the site header, editor, status controls, instructions, shadows, and placeholder text. It emits one 210mm by 297mm page.

### Accent selector pattern

The selector contains five named presets: terracotta, navy, forest, plum, and graphite. Each option combines a native radio control, one color swatch, and a visible name.

The accent changes section headings, rules, and list markers only. It does not change paper color, body text, type, spacing, or section order. Each preset has at least 4.5:1 contrast on the print paper.

### Fit status pattern

The command bar shows save state, fit state, and the print action together. Save state uses Saved, Saving, or Session only. Fit state announces standard fit, compact fit, or the first section that exceeds one page.

Standard spacing always runs first. Compact spacing reduces gaps and page insets only. It keeps the same type size and content. If compact spacing fails, the print action becomes unavailable until the user shortens the named section.

Required-field errors appear in a summary and move focus to the first field that needs attention. Storage warnings remain visible near the workspace and explain that the draft now exists only in memory.

### Mobile workspace pattern

At widths below 64rem, Edit and Preview become native tab controls. Only the selected panel appears. Arrow keys move between the tabs.

The command bar stays near the top and keeps the fit state and print action available. The A4 preview scales inside a bounded scroll surface. Controls and labels can wrap at 200 percent text size without horizontal page overflow.

## Do's and Don'ts

### Do:
- **Do** preserve the warm terracotta-and-parchment relationship in both themes.
- **Do** use oversized headings to establish chapter hierarchy, then return to compact evidence layouts.
- **Do** keep visible teal focus outlines, clear accessible control names, 44px targets, and reduced-motion behavior.
- **Do** reserve shadows for the portrait, project objects, menus, and screen-only CV paper.
- **Do** keep the A4 CV visually related but materially denser than the website.

### Don't:
- **Don't** replace the identity with generic corporate blue.
- **Don't** add motion spectacle, parallax, decorative background animation, or transitions that move surrounding layout.
- **Don't** flood large surfaces with terracotta; use it as a signal.
- **Don't** apply the largest radius or a shadow to every card.
- **Don't** transfer the CV’s print density to responsive web content.
