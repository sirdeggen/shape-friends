export function mount(root) {
  const el = document.createElement('div');
  root.append(el);
  return { destroy() { el.remove(); } };
}
