# Liquid Glass design review

The [60-family coverage record](../apps/docs/src/material-coverage.ts) is
keyed to the [MUI 9.5.0 inventory](../apps/docs/src/gallery-inventory.ts).
It supplies Apple sections, closest patterns, roles, actual slots, states,
web and accessibility adaptations, and evidence on the component pages. The
[docs registry](../apps/docs/src/docs-registry.ts) supplies stable links.
Layout primitives, icons, text, and behavioral utilities generally render no
glass. The utility recipes distinguish behavior from the material of any
composed panel.

## Official design references

- [Materials, Liquid Glass and Standard materials](https://developer.apple.com/design/human-interface-guidelines/materials#Liquid-Glass) distinguishes floating control layers from content, and gives Regular a legibility role. Reviewed the official Markdown with its descriptions of Regular over light and dark examples and Clear over media.
- [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) and [WWDC design system, Structure](https://developer.apple.com/videos/play/wwdc2025/356/?time=376) describe scroll edges, structural grouping, and layered navigation. [WWDC design language](https://developer.apple.com/videos/play/wwdc2025/356/?time=126) explains related corner geometry and capsule proportions.
- [Meet Liquid Glass, Dynamics and Adaptivity](https://developer.apple.com/videos/play/wwdc2025/219/?time=89) explains edge lensing, separation, and brief interaction highlights. [Design Resources](https://developer.apple.com/design/resources/) supplies reference context for platform proportions. Prismode ships original local trail illustrations and browser controls.
- Read the published component guidance linked in the coverage record. The attempted standalone `badges.md` endpoint returned 404, so Badge uses the verified HIG Color guidance and a web unread-count pattern. Its paint has no claimed direct Apple Badge verification.

## Matched browser fixtures

The official Dark Regular material image shows a subdued rim against a much
more varied star field. Notes shows its narrower toolbar retaining a compact
anchored overflow panel with a single clearly marked item. The tab bar anatomy
groups icon and label together, while the attached Calendar popover makes the
trigger relationship explicit. The example alert gives its primary action the
strongest fill and distinguishes destruction with red text. The toggle and
slider illustrations use a prominent thumb and a tinted active track.

In the checked Prismode frames, the moving trail illustration is visible
mainly at the toolbar edge. Toolbar text stays opaque. The overflow and Dialog
surfaces read as separate layers in the 375 px Dark capture. Inline Tabs uses
an underline and keyboard focus for its distinct web content role. The group
frame shows an opaque selected segment with a contiguous edge. Switch and Slider
use the app’s seed color and their native MUI travel, and the Popover keeps its
anchor without adding the Calendar pointer shape. Destructive labels can be
outlined or filled through the existing MUI variants.

| Area                   | Apple section and observed relationship                                                                                                                                                                                                                                                                                                                                                           | Web implementation and deviation                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AppBar and scroll edge | [Toolbars, Best practices](https://developer.apple.com/design/human-interface-guidelines/toolbars#Best-practices) and [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) group a short set of labeled actions and overflow above scrolling content.                                                                                     | Trail planner keeps a Regular bar above real scrolling rows. On Chrome, a sticky child within the scrolling element applied blur but produced identical displacement and zero-scale pixels. A floating sibling over the scroll viewport produces measurable displacement and keeps the same scroll position and overlay anchor. The package supplies the rim, tinted treatment, and scroll-edge gradient. |
| Tabs and navigation    | [Tab bars, Best practices](https://developer.apple.com/design/human-interface-guidelines/tab-bars#Best-practices) reserves navigation for destinations, with a distinct current target.                                                                                                                                                                                                           | Bottom Navigation uses shared Regular paint. Inline MUI content tabs use a quiet indicator and retain the expected web tabpanel and arrow-key behavior.                                                                                                                                                                                                                                                   |
| Menu and Popover       | [Menus, Labels and Toggled items](https://developer.apple.com/design/human-interface-guidelines/menus#Labels), [Popovers, Best practices](https://developer.apple.com/design/human-interface-guidelines/popovers#Best-practices), and [WWDC Dynamics](https://developer.apple.com/videos/play/wwdc2025/219/?time=89) favor a small anchored disclosure that makes its trigger relationship clear. | Menus and popovers receive tinted Regular Paper with restrained edges. MUI owns the reveal, collisions, portals, keyboard and focus return. The appearance does not reproduce native morphing.                                                                                                                                                                                                            |
| Dialog                 | [Sheets, Best practices](https://developer.apple.com/design/human-interface-guidelines/sheets#Best-practices) and [Materials, Liquid Glass](https://developer.apple.com/design/human-interface-guidelines/materials#Liquid-Glass) prioritize a readable foreground for focused tasks.                                                                                                             | Regular Dialog with thick tint and a separate scrim. MUI controls the focus trap, content scroll, and dismissal.                                                                                                                                                                                                                                                                                          |
| Buttons and groups     | [Buttons, Best practices](https://developer.apple.com/design/human-interface-guidelines/buttons#Best-practices) promotes meaningful button prominence and adequate targets. [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls) makes group state visible.                                                                                     | Standalone variants use layered DALIM paint, scale 70, and the original 4 px final blur. The destructive fill uses the error palette. Groups retain native joins and explicit Clear adds a neutral veil.                                                                                                                                                                                                  |
| Switch and Slider      | [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles), [Sliders](https://developer.apple.com/design/human-interface-guidelines/sliders), and [Motion](https://developer.apple.com/design/human-interface-guidelines/motion) emphasize clear state and purposeful motion.                                                                                               | The Switch uses its Liquefy track and selection tint. Slider keeps its native geometry and local state paint. Native MUI state and RTL behavior remain available. Material 3 uses its existing Switch alignment adapter.                                                                                                                                                                                  |
| Lab and fallback       | [Materials](https://developer.apple.com/design/human-interface-guidelines/materials#Liquid-Glass) distinguishes Regular from restricted Clear and explains accessibility preferences.                                                                                                                                                                                                             | The test pattern belongs to the Lab. It exposes the original and corrected SDF encoding, the DALIM specimen, a Liquefy rim, and matched blur-only output. Chromium displacement is established with pixel comparisons at nonzero and zero scale. Firefox and WebKit use the CSS fallback. No automatic backdrop luminance sampling or native platform gestures are assumed.                               |

The `docs-captures-all-seven-*` directories under ignored `test-results/` contain
Light desktop and Dark 375 px category frames. They include scrolled and
scale-zero toolbar crops, overflow menus, modal and anchored overlays, grouped
buttons, Switch and Slider, and the Lab. `optics.spec.ts` writes matched
displacement captures for DALIM, SDF, and Liquefy. `liquid-materials.test.ts`
checks token contrast on light, dark, neutral, and mixed backdrops. The browser
smoke measures overlay contrast using computed paint and checks keyboard focus
and dismissals. These are representative WCAG checks, not an accessibility
certification for arbitrary custom backgrounds and content.

## Manual acceptance

1. In Light and Dark, scroll Trail planner, open More, move between options,
   and dismiss it. Check the color bleed stays at the bar and the menu is legible.
2. Check Tab selection, Dialog and Popover focus, and the four Switch states in
   each size. Try Slider with arrow keys and with reduced motion enabled.
3. Open an example in each category, copy its source, and change design, mode,
   seed, and direction with an input in progress. Check a narrow RTL layout and
   zoom at 200% with keyboard focus visible.
4. On the Pages preview, hard-refresh a component URL, try search and Back,
   then open both legacy paths. Inspect the blur-only and live Lab fixtures.
