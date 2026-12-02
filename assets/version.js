---
---
(() => {
  const revision = {{ site.github.build_revision | jsonify }};
  const badge = document.createElement('span');
  badge.className = 'game-version';
  badge.textContent = revision ? 'Версия ' + revision.slice(0, 7) : 'Версия недоступна';
  if (revision) {
    badge.title = 'Коммит публикации ' + revision;
  }
  (document.querySelector('main') ?? document.body).append(badge);
})();
