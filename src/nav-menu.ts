// Small extras for the phone nav menu, a <details> dropdown that already
// opens, closes and navigates with no JavaScript. This adds:
//   - picking a link closes the menu
//   - Escape closes it and puts focus back on its toggle
//   - a tap or click outside closes it, without moving focus or stopping
//     that tap from doing what it normally does

export function enhanceNavMenu(): void {
  const menu = document.querySelector('details.site-menu');
  if (!(menu instanceof HTMLDetailsElement)) return;
  const toggle = menu.querySelector('summary');
  const links = menu.querySelector('.site-menu__links');

  links?.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) {
      menu.open = false;
    }
  });

  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      toggle?.focus();
    }
  });

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (menu.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    },
    { passive: true },
  );
}
