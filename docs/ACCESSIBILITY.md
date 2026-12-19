# Accessibility

The page aims at WCAG 2.2 level AA. What that means here, and how it is kept so:

- **Checked on every run.** `tests/e2e/a11y.spec.ts` scans the page, the command suggestions, both
  applets, every settings page and every widget's settings with axe (WCAG 2.2 A and AA, and its best
  practices), in light and dark colors. A change that breaks a rule fails the tests.
- **Keyboard.** Everything can be done without a mouse. A widget with an applet has a button for it
  (a click anywhere on the widget works as well). An applet is a dialog: focus stays inside it, Escape
  closes it, and focus goes back to what opened it. In the notes, Enter in a title goes on to the
  text; in a checklist, Enter adds an item and Backspace on an empty one removes it.
- **Names.** Every control has a name that contains the text it shows (WCAG 2.5.3), and the lists
  and regions of the notes are named for a screen reader.
- **Targets** are at least 24 by 24 pixels.
- **Contrast.** Text colors are chosen so that text, including the muted kind, reads at 4.5 to 1 on
  the box it is in, in every color scheme.
- **Motion.** With "reduce motion" asked of the system, transitions and animations are cut to
  nothing (`app.css`).
- **Small screens.** The notes app shows the list or the note, one at a time, and nothing needs
  scrolling sideways at 320 pixels wide.

When adding a widget, add its page to the scans in `a11y.spec.ts`, give icon buttons an
`aria-label`, and do not rely on color alone.

Not covered: a widget does not appear when the screen is too short for it (the grid fits the
screen), so at very large zoom on a short window some widgets are out of reach.
