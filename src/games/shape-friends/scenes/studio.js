export function enter(app) {
  const root = document.createElement('div');
  root.className = 'sf-scene';
  app.stage.append(root);
  return { exit() { root.remove(); } };
}
