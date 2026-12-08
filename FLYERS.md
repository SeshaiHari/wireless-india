# Product flyers

Every product has a ready-made flyer at `/flyer/<product-slug>`, drawn from its
admin entry. In the admin, open a product and use the **Flyer** box in the
sidebar: Open flyer, Download, or Without price.

| Option | Effect |
| --- | --- |
| `?price=0` | Leave the price off |
| `?headline=TEXT` | Replace the category headline (40 characters max) |
| `?download=1` | Download the PNG instead of opening it |

Code: `app/flyer/[slug]/route.tsx` (layout), `lib/flyer/design.ts` (colours,
shop details, category accents).

## The brief it follows

The shop's flyer rules (the same ones used for ChatGPT flyers), as built in:

- **Size:** portrait 4:5, 1080 × 1350 px.
- **Brand colours:** light blue `#DDF3FF` background, navy `#0B2855` text,
  red `#E51E2A` headline banner, yellow `#FFD600` highlights (price, phone),
  white `#FFFFFF` cards.
- **Shop details, exactly:** WIRELESS INDIA (very large, navy) ·
  8, Kadarkarai Nadar Street, Theni · CALL: 9865811796 (extra large, yellow, on
  a navy banner). Never change these in code without the owner's say-so.
- **No logo** unless the owner asks for one.
- **Category accents** fill the large product panel, the category chip, the
  feature-card stripes and the brand name, about a quarter of the flyer:

  | Group | Accent | Headline |
  | --- | --- | --- |
  | Audio & Speakers | `#7047C8` purple | EXPERIENCE POWERFUL SOUND |
  | Grooming & Personal Care | `#00A6A6` teal | UPGRADE YOUR DAILY GROOMING |
  | Charging & Power | `#00AEEF` cyan | POWER UP YOUR DEVICES |
  | Mobile Accessories | `#FF8733` orange | SMART ACCESSORIES. BETTER EXPERIENCE. |
  | Computer & Networking | `#4657C8` indigo | SMART ACCESSORIES. BETTER EXPERIENCE. |
  | Tools & Components (added) | `#17A05D` green | AVAILABLE NOW AT OUR STORE |
  | Anything else | `#E5486B` rose | AVAILABLE NOW AT OUR STORE |

  The group is picked from the category name (then the product name) by
  keyword; see `GROUPS` in `lib/flyer/design.ts`.

## Accuracy

The flyer prints only what is in the admin: brand, name, first photo, price,
was-price and the first four **Highlight pills** (or **Spec chips** if there
are none). It never adds features, offers or warranty text. So the research
step stays with you: check the exact model on the maker's site before you fill
in highlights, and use the real product photo. A product with no price shows
no price.
