# VoltEdge Energy (studio concept): credits and notes

VoltEdge Energy is a **fictional** solar, backup-power and electrical-solutions brand. It began as an earlier Local Edge concept; this version keeps the name and the problem-led structure and copy, and replaces all photography with original diagrams to remove the earlier image-licensing question. It is not a registered business and offers no quotes or installations.

## No real business data
- No phone numbers, email addresses, street addresses, registration or licence numbers, ratings, reviews, testimonials, certifications, awards or equipment brand names.
- No prices.
- The quote form is a demonstration: it validates and prepares a message on screen, never sends or stores anything, and never opens WhatsApp or email.

## The backup calculator
- `assets/js/calc.js` is a small, dependency-free module. Every assumption it uses is defined in one `ASSUMPTIONS` object and listed on the page: inverter headroom 125%, usable depth of discharge 80% (lithium) and 50% (lead-acid), 90% round-trip efficiency, a 48 V battery bank for amp-hours, 20% solar losses, 450 W panels and 5 peak sun hours as a planning default.
- Appliance wattages are typical figures for illustration.
- The maths was checked with unit tests (for example, the "Home essentials" preset gives a 462 W peak, 1.94 kWh per 8-hour outage, a 1 kW inverter and a 2.7 kWh lithium battery).
- It is an estimate to start a conversation, not engineering advice; the page says a site assessment is required.

## Imagery
- All diagrams (hero schematic, solution icons, live system diagram) and the favicon are original SVG artwork made for this concept by Local Edge. No photographs are used.

## Fonts (self-hosted, subset to Latin)
- **Space Grotesk** by Florian Karsten: SIL Open Font License 1.1.
- **JetBrains Mono** by JetBrains: SIL Open Font License 1.1.
- **Atkinson Hyperlegible Next** by the Braille Institute of America: SIL Open Font License 1.1.

## Search engines
The page is `noindex, follow`, so it can be linked from the Local Edge portfolio without appearing in search results as if it were a real business.
