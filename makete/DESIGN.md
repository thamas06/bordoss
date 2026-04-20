# Design System Specification: The Nocturnal Connoisseur

## 1. Overview & Creative North Star

### Creative North Star: "The Digital Sommelier"
The objective of this design system is to move away from the cold, clinical feel of traditional SaaS and embrace the atmosphere of high-end hospitality. We are creating "The Digital Sommelier"—an experience that is authoritative, smooth, and impeccably organized. 

To break the "template" look, we reject the rigid, boxed-in layouts of standard POS systems. Instead, we utilize **intentional asymmetry** and **tonal depth**. The UI should feel like a curated menu in a Michelin-starred establishment: plenty of negative space, exquisite typography, and layers that feel like fine materials (velvet, glass, and dark stone) rather than digital pixels.

---

## 2. Colors

This palette is rooted in deep midnight tones, punctuated by metallic "Gold" and vibrant "Teal" accents to guide the eye toward high-value actions and data trends.

### Color Roles & Implementation
*   **Primary (`#bac8dc`):** Used for interactive states and soft UI accents. It provides a "moonlit" contrast against the dark background.
*   **Secondary (`#e9c176`):** Our "Gold." Reserved for high-tier actions (e.g., "Close Table," "VIP Guest," "Submit Payment").
*   **Tertiary (`#95d4b3`):** Our "Teal." Specifically designated for positive data trends, inventory availability, and successful status updates.
*   **Surface (`#071327`):** The foundational "Dark Charcoal/Deep Blue" that defines the environment.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to section off content. Boundaries must be defined through background color shifts. 
*   Use `surface-container-low` for large section backgrounds.
*   Use `surface-container-high` for nested elements.
*   The transition of color is the border.

### The "Glass & Gradient" Rule
To elevate the system, floating elements (modals, dropdowns, and quick-access POS menus) must use **Glassmorphism**. Apply `surface-container-highest` with a 60-80% opacity and a `20px` backdrop-blur. 
*   **Signature Texture:** Main CTAs should utilize a subtle linear gradient from `secondary` to `secondary_container` at a 135-degree angle to give a metallic, premium "soul" to buttons.

---

## 3. Typography

The typography strategy pairs **Plus Jakarta Sans** (Editorial Display) with **Manrope** (Functional Utility).

*   **Display & Headlines (Plus Jakarta Sans):** These are our "Brand Voice." Use `display-lg` and `headline-md` with tight letter-spacing (-0.02em) to create an authoritative, magazine-style hierarchy.
*   **Body & Labels (Manrope):** Chosen for its exceptional readability in low-light environments (perfect for bars). Manrope’s geometric yet warm structure ensures that even at `label-sm`, stock numbers and table IDs are legible at a glance.
*   **Hierarchy Note:** High-end design is defined by contrast. Use a significant jump between `headline-lg` for section titles and `body-md` for descriptions to create a sense of "Air" and luxury.

---

## 4. Elevation & Depth

We eschew traditional shadows in favor of **Tonal Layering**.

### The Layering Principle
Depth is achieved by "stacking" the surface tiers.
1.  **Level 0 (Base):** `surface`
2.  **Level 1 (Sections):** `surface-container-low`
3.  **Level 2 (Cards/Interaction):** `surface-container-high`

### Ambient Shadows
When an element must float (e.g., a "New Order" toast notification), use an **Extra-Diffused Shadow**:
*   `Blur: 40px`, `Y: 12px`, `Opacity: 15%`.
*   **Shadow Color:** Use a tinted version of `surface_container_lowest` rather than pure black to keep the shadows feeling "atmospheric" rather than heavy.

### The "Ghost Border" Fallback
If accessibility requirements demand a container edge, use a **Ghost Border**: `outline-variant` at **15% opacity**. This provides a hint of structure without interrupting the visual flow of the deep blues.

---

## 5. Components

### Buttons
*   **Primary:** `secondary` (Gold) background with `on-secondary` text. `xl` roundedness (1.5rem). No border.
*   **Secondary:** `surface-container-highest` background with `primary` (Moonlight Blue) text.
*   **Tertiary/Ghost:** No background. Text in `primary`. Underline on hover only.

### POS Quick-Access Grid (Context Specific)
*   **Menu Items:** Use `surface-container-high` cards. Instead of a border, use a 4px left-accent bar of the item's category color (e.g., Teal for Cocktails, Gold for Reserve Wines).
*   **Active Selection:** Change background to `primary_container` and add a subtle `primary` inner glow.

### Input Fields
*   **Style:** Minimalist. No bottom line or box. Use `surface-container-lowest` as the fill color with `md` (0.75rem) corners.
*   **Labels:** Use `label-md` in `on-surface-variant`, floating above the field with generous 8px padding.

### Data Visualization
*   **Charts:** Use `tertiary` for growth and `secondary` for high-revenue highlights.
*   **Backgrounds:** Grid lines in charts should use the "Ghost Border" logic (10% opacity) to keep the focus on the data trends.

### Cards & Lists
*   **The Divider Ban:** Strictly forbid `1px` divider lines. Use `16px` of vertical whitespace or a transition from `surface-container-low` to `surface-container-high` to separate items in a list.

---

## 6. Do's and Don'ts

### Do:
*   **Do** use `9999px` (full) roundedness for chips and status indicators to contrast against the `lg` (1rem) roundedness of containers.
*   **Do** use "Optical Centering"—increase the top padding of labels within buttons slightly to account for the font's cap height.
*   **Do** prioritize the "Gold" (`secondary`) for the "Pay" or "Confirm" buttons only.

### Don't:
*   **Don't** use pure black `#000000` for anything. It kills the depth of the deep blue palette.
*   **Don't** use standard "Drop Shadows." If it looks like a 2010 web app, increase the blur and decrease the opacity.
*   **Don't** cram the POS layout. High-end management requires "Thinking Space." If the screen feels full, use a nested tab system instead of a smaller font.