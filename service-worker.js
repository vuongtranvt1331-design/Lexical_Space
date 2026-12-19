/* One worker for the installed suite; runtime media is cached after it is used. */
const VERSION='44.75.0-a72dd661790e3d';
const BASE = new URL('./', self.registration.scope);
const PREFIX = 'lexicalspace-shell-' + encodeURIComponent(BASE.pathname) + '-';
const SHELL = PREFIX + VERSION;
const MEDIA = PREFIX + 'media-v1';
const CORE=["./", "./apps/arcade/assets/ui_spritesheet.png", "./apps/arcade/assets/system-controls.png", "./apps/arcade/assets/action-buttons.png", "./apps/grammar/assets/matcha-logo.png", "./apps/arcade/assets/lexical-vocabulary.js", "./apps/arcade/assets/logo/companion.svg", "./apps/arcade/assets/logo/lexicalspace.svg", "./apps/arcade/css/action-frames.css", "./apps/arcade/css/arcade-1.css", "./apps/arcade/css/space-chase.css", "./apps/arcade/index.html", "./apps/arcade/js/action-frames.js", "./apps/arcade/js/appearance.js", "./apps/arcade/js/arcade-2.js", "./apps/arcade/js/game-order.js", "./apps/arcade/js/space-chase.js", "./apps/companion/index.html", "./apps/grammar/css/notebook-3d.css", "./apps/grammar/css/style.css", "./apps/grammar/index.html", "./apps/grammar/js/app.js", "./apps/grammar/js/notebook-ui.js", "./apps/grammar/js/parser.js", "./apps/grammar/js/storage-decay.js", "./apps/grammar/lessons/bai-01.json", "./apps/grammar/lessons/bai-02.json", "./apps/grammar/lessons/bai-03.json", "./apps/grammar/lessons/bai-04.json", "./apps/grammar/lessons/bai-05.json", "./apps/grammar/lessons/bai-06.json", "./apps/grammar/lessons/bai-07.json", "./apps/grammar/lessons/bai-08.json", "./apps/grammar/lessons/bai-09.json", "./apps/grammar/lessons/bai-10.json", "./apps/grammar/lessons/bai-11.json", "./apps/grammar/lessons/bai-12.json", "./apps/grammar/lessons/bai-13.json", "./apps/grammar/lessons/bai-14.json", "./apps/grammar/lessons/bai-15.json", "./apps/grammar/lessons/bai-16.json", "./apps/grammar/lessons/bai-17.json", "./apps/grammar/lessons/bai-18.json", "./apps/grammar/lessons/bai-19.json", "./apps/grammar/lessons/bai-20.json", "./apps/grammar/lessons/bai-21.json", "./apps/grammar/lessons/bai-22.json", "./apps/grammar/lessons/bai-23.json", "./apps/grammar/lessons/bai-24.json", "./apps/grammar/lessons/bai-25.json", "./apps/grammar/lessons/bai-26.json", "./apps/grammar/lessons/bai-27.json", "./apps/grammar/lessons/bai-28.json", "./apps/grammar/lessons/bai-29.json", "./apps/grammar/lessons/bai-30.json", "./apps/grammar/lessons/bai-31.json", "./apps/grammar/lessons/bai-32.json", "./apps/grammar/lessons/bai-33.json", "./apps/grammar/lessons/bai-34.json", "./apps/grammar/lessons/bai-35.json", "./apps/grammar/lessons/bai-36.json", "./apps/grammar/lessons/bai-37.json", "./apps/grammar/lessons/bai-38.json", "./apps/grammar/lessons/bai-39.json", "./apps/grammar/lessons/bai-40.json", "./apps/grammar/lessons/bai-cau-hoi-duoi.json", "./apps/grammar/lessons/bai-cau-hoi-gian-tiep.json", "./apps/grammar/lessons/bai-cau-truc-dong-tu.json", "./apps/grammar/lessons/bai-dao-ngu-nhan-manh.json", "./apps/grammar/lessons/bai-dieu-kien-gia-dinh.json", "./apps/grammar/lessons/bai-during-while.json", "./apps/grammar/lessons/bai-enough-too.json", "./apps/grammar/lessons/bai-it-takes-spend.json", "./apps/grammar/lessons/bai-lien-tu-tuong-quan.json", "./apps/grammar/lessons/bai-muc-dich.json", "./apps/grammar/lessons/bai-nguyen-nhan-nhuong-bo.json", "./apps/grammar/lessons/bai-prefer-rather-better.json", "./apps/grammar/lessons/bai-so-such.json", "./apps/grammar/lessons/bai-there-is-there-are.json", "./apps/grammar/lessons/bai-used-to.json", "./apps/grammar/lessons/index.json", "./apps/grammar/lessons/on-tap-bi-dong.json", "./apps/grammar/lessons/on-tap-cac-thi.json", "./apps/grammar/lessons/on-tap-dang-dong-tu.json", "./apps/grammar/lessons/on-tap-dong-tu-khuyet-thieu.json", "./apps/grammar/lessons/on-tap-mao-tu-gioi-tu.json", "./apps/grammar/lessons/on-tap-menh-de.json", "./apps/grammar/lessons/on-tap-nang-cao.json", "./apps/grammar/lessons/on-tap-tu-loai.json", "./apps/vocabulary-test/css/exam.css", "./apps/vocabulary-test/css/homework.css", "./apps/vocabulary-test/index.html", "./apps/vocabulary-test/js/exam.js", "./apps/vocabulary-test/js/homework.js", "./apps/vocabulary-test/js/listening-format.js", "./apps/vocabulary-test/js/test-tools.js", "./assets/fonts/Phosphor-Bold.woff2", "./assets/fonts/Phosphor-Fill.woff2", "./assets/fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2", "./assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2", "./assets/fonts/plus-jakarta-sans-vietnamese-wght-normal.woff2", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/icon-maskable-192.png", "./assets/icons/icon-maskable-512.png", "./assets/icons/language-flag-zh.png", "./assets/icons/language-flags.png", "./css/animations.css", "./css/entry-ui.css", "./css/fonts.css", "./css/lexical-layout.css", "./css/main.css", "./css/no-script.css", "./css/recall-ui.css", "./css/theme.css", "./css/utilities.css", "./index.html", "./js/core/ai-vocabulary.js", "./js/core/context.js", "./js/core/firebase-config.js", "./js/core/firebase-sync.js", "./js/core/icons.js", "./js/core/idb-manager.js", "./js/core/offline.js", "./js/core/pronunciation.js", "./js/core/quick-fill.js", "./js/core/recall-utils.js", "./js/core/settings.js", "./js/core/shared-decks.js", "./js/core/sound-manager.js", "./js/core/srs.js", "./js/core/study-language.js", "./js/core/vocabulary.js", "./js/features/activity.js", "./js/features/appearance.js", "./js/features/application.js", "./js/features/auth.js", "./js/features/deck-sharing.js", "./js/features/entry.js", "./js/features/flashcard.js", "./js/features/in-class-check.js", "./js/features/interface-language.js", "./js/features/interface-messages-zh.js", "./js/features/interface-messages.js", "./js/features/interface-text.js", "./js/features/library.js", "./js/features/loading-failsafe.js", "./js/features/loading.js", "./js/features/vocabulary-update.js", "./js/main.js", "./js/utils/helpers.js", "./js/utils/intentional-click.js", "./js/utils/vocabulary-card.js", "./lexical.html", "./manifest.webmanifest", "./offline.html", "./suite/components/game-logo-loader.js", "./suite/components/profile.js", "./suite/css/app-wave.css", "./suite/css/arrival.css", "./suite/css/brands.css", "./suite/css/components.css", "./suite/css/game-icons.css", "./suite/css/game-logo-loader.css", "./suite/css/loader.css", "./suite/css/no-script.css", "./suite/js/app-wave.js", "./suite/js/arrival.js", "./suite/js/core.js", "./suite/js/effects-volume.js", "./suite/js/game-menu-audio.js", "./suite/js/peer-transport.js", "./suite/wave/companion.webp", "./suite/wave/dictation.webp", "./suite/wave/grammar.webp", "./suite/wave/lexicalspace.webp", "./suite/wave/poker.webp", "./suite/wave/sky.webp", "./suite/wave/space-app.webp", "./suite/wave/space.webp", "./suite/wave/test.webp", "./suite/wave/word.webp"];
const SHARED_LOGOS=["./apps/arcade/assets/logo/sky_dominators_logo.webp", "./apps/arcade/assets/logo/word_battles_logo.webp", "./apps/arcade/assets/logo/wild_west_poker_logo.webp", "./apps/arcade/assets/logo/dictation_practice.webp", "./apps/arcade/assets/logo/space_dominator_super_update.webp", "./apps/arcade/assets/logo/152-studio.png", "./apps/arcade/assets/logo/grammar_space.webp", "./apps/arcade/assets/logo/vocabulary_test.webp"];
const BRAND_LOGO = new URL('./suite/wave/space-app.webp', BASE).href;
const EXTERNAL = ['https://cdn.tailwindcss.com', 'https://unpkg.com/@phosphor-icons/web', 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js'];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(SHELL);
  await cache.addAll(CORE.map(path => new Request(new URL(path, BASE), { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  // Own versioned shell caches only. Never delete IndexedDB or another app's caches.
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== SHELL && key !== MEDIA) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request; if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const local = url.origin === BASE.origin && url.pathname.startsWith(BASE.pathname);
  const external = EXTERNAL.some(value => {
    const allowed = new URL(value);
    return url.origin === allowed.origin && (url.pathname === allowed.pathname ||
      allowed.pathname !== '/' && (url.pathname.startsWith(allowed.pathname + '/') || url.pathname.startsWith(allowed.pathname + '@')));
  });
  if (!local && !external) return; // Firestore, PeerJS, pronunciation and other APIs stay untouched.
  const key = local ? new URL(url.pathname, BASE.origin).href : url.href;
  event.respondWith((async () => {
    const shell = await caches.open(SHELL), media = await caches.open(MEDIA);
    const sharedLogo = local && (key === BRAND_LOGO || SHARED_LOGOS.some(path => new URL(path, BASE).href === key));
    // Versioned shell identity includes logo content hashes, so reused artwork
    // is immediate within this release and is refreshed by the next release.
    if (sharedLogo) { const reused = await shell.match(key); if (reused) return reused; }
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (response.ok || response.type === 'opaque') {
        const target = external || sharedLogo || CORE.some(path => new URL(path, BASE).href === key) ? shell : media;
        try { await target.put(key, response.clone()); } catch { /* Storage pressure must not block the live response. */ }
      }
      return response;
    } catch {
      let cached = await shell.match(key) || await media.match(key);
      if (!cached && local && url.pathname.endsWith('/')) cached = await shell.match(new URL('index.html', key).href);
      if (cached) return cached;
      if (local && request.mode === 'navigate') return await shell.match(new URL('offline.html', BASE).href) || Response.error();
      return Response.error();
    }
  })());
});
