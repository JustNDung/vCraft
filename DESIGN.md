# vCraft design system

## Design direction
<!-- uiux-orchestrator: style=organic-tactile; scope=app; confirmed=2026-11-23 -->
Organic Tactile, with Editorial Luxury composition. Explicitly selected in the project brief. Dashboards reuse the identity with restrained information density.

## Product and UX handoff
Visitors discover objects and makers; buyers coordinate volume production; artisans document real work; administrators moderate participation. The public story joins a product to its maker and batch. The task workspace exposes current state and the next permitted action. No checkout or invented certification.

Concepts considered through frontend-design's bounded reasoning: a museum wall (beautiful but weak on maker context); a village atlas (strong visits but weak objects); a clay-to-object editorial journey (selected, connects discovery, maker, provenance and wholesale). Desktop uses a large photographic diptych and broad reading rhythm; mobile presents a vertical sequence. The quote workspace remains a comparison tool, not an exhibition.

## Tokens and components
Ivory #F7F3EC, terracotta #A84F35, cobalt #24476A, charcoal #272521, stone #D8CFC2. Text on ivory uses charcoal; muted text #6B6258. White text appears only on dark clay/cobalt. Contrast is verified in validation scripts.
Display: self-hosted Noto Serif with Vietnamese coverage; body: self-hosted Be Vietnam Pro. Scale 14/16/20/28/40/64 px, generous line height and no clipped accents. Content width 1280 px; reading width 70ch. Spacing 4/8/12/16/24/32/48/64/96 px. Product photos 4:5; workshop photos 3:2. Paper surfaces, thin stone borders; 4px control corners, quiet status pills. Every status includes words.

Native buttons, labeled inputs, select controls, tables, details and dialog primitives are the base component source. Complex data comparisons become stacked cards on phones. Upload controls expose order, cover, pending state and removal; a gallery uses real buttons and descriptive alternatives. Confirmation is a named dialog with focus restoration. Filters live in URL parameters and a native disclosure on mobile.

Motion owner: Emil animate, instruction-driven. Feedback only: 150ms opacity/transform transitions, cubic-bezier(.23,1,.32,1), fine-pointer hover gating. No scroll-driven entrances. Reduced motion removes transforms and uses immediate state changes.

## Workflow provenance
UIUX Orchestrator 1.5.2, commit 08363de46ac835c84b3f3f3ae165dc80297ec8e7. Project-local Codex install previewed, then installed via its documented CLI. Installed skills become discoverable on the next turn; this execution reads their instructions directly.
Follow-up recovery found working Python 3.14 and 3.10 installations outside the launcher path. UUPM research now runs. Impeccable engine 0.1.18 downloaded successfully with normal user permissions and matches SHA256 8f61e96b0c97001546a824d79b44f46b423b560f3eb1a0cc44a8695a1b395d9f. Context, source detector, live browser overlays and runtime probe have now executed. Impeccable shape uses the full supplied specification as discovery; no new approval gate, per user authorization. The frontend-design bounded concept and full visual direction use the chosen narrative above. Taste excluded: its mandatory unlabelled sample imagery, two-action cap and still-map place template conflict with this specification. No Taste execution is claimed.
Independent design/accessibility review and rendered evidence are tracked in VALIDATION.md. Any missing specialist capability is reported there, not claimed complete.
