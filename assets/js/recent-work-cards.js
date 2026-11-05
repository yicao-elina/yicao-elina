/* ============================================================
   recent-work-cards.js
   Behavior for the #two "Recent Work" glass-card list:
   - Only the thumbnail (.rw-thumb) opens the card's primary paper
     link (data-href) on click/Enter. The body text on the right is
     NOT a navigation target — clicking it does nothing, so readers
     can select text / click the Details toggle without jumping away.
   - The Details toggle expands/collapses its sibling .spring-panel
     with the same spring easing as spring-card.js, but decoupled
     from it since these cards don't use the click-header-to-toggle
     pattern (the thumbnail IS the navigation target here).
   - An optional .rw-video in the Details panel autoplays muted while
     the panel is open; clicking it goes full screen with controls.
   Idempotent.
   ============================================================ */
(function () {
  'use strict';

  var SPRING_MS = 380;
  var FADE_MS = 280;
  var REDUCED_MS = 200;

  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initToggles() {
    var dur = reducedMotion() ? REDUCED_MS : SPRING_MS;
    var fade = reducedMotion() ? 150 : FADE_MS;

    document.querySelectorAll('.recent-work-list .rw-card').forEach(function (card) {
      var btn = card.querySelector('.row-header-toggle');
      var panel = card.querySelector('.spring-panel');
      if (!btn || !panel) return;

      panel.style.overflow = 'hidden';
      panel.style.maxHeight = '0px';
      panel.style.opacity = '0';
      panel.style.transition = 'max-height ' + dur + 'ms cubic-bezier(.34,1.56,.64,1), opacity ' + fade + 'ms ease';
      panel.setAttribute('aria-hidden', 'true');

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        var preview = panel.querySelector('.rw-video video');
        if (isOpen) {
          btn.setAttribute('aria-expanded', 'false');
          panel.setAttribute('aria-hidden', 'true');
          panel.style.maxHeight = '0px';
          panel.style.opacity = '0';
          if (preview) preview.pause();
        } else {
          btn.setAttribute('aria-expanded', 'true');
          panel.setAttribute('aria-hidden', 'false');
          panel.style.maxHeight = panel.scrollHeight + 'px';
          panel.style.opacity = '1';
          if (preview) playMuted(preview);
        }
      });
    });
  }

  // Details-panel story video: muted looping preview while the panel is
  // open; click (or the card's play link) goes full screen with controls,
  // and leaving full screen drops back to the muted preview.
  function playMuted(video) {
    video.muted = true;
    video.controls = false;
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay blocked: poster stays */ });
  }

  function openFullscreen(video) {
    video.muted = false;
    video.controls = true;
    video.currentTime = 0;
    video.play();
    if (video.requestFullscreen) {
      video.requestFullscreen().catch(function () { /* stays inline with controls */ });
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen(); // iOS Safari
    }
  }

  function initVideos() {
    document.querySelectorAll('.recent-work-list .rw-video video').forEach(function (video) {
      var card = video.closest('.rw-card');
      var figure = video.closest('.rw-video');

      figure.addEventListener('click', function (e) {
        // Already watching (full screen, or inline if full screen was
        // refused): let clicks reach the native controls.
        if (video.controls) return;
        e.stopPropagation();
        openFullscreen(video);
      });

      var exit = function () {
        if (document.fullscreenElement === video) return;
        var toggle = card.querySelector('.row-header-toggle');
        if (toggle && toggle.getAttribute('aria-expanded') === 'true') playMuted(video);
        else video.pause();
      };
      video.addEventListener('fullscreenchange', exit);
      video.addEventListener('webkitendfullscreen', exit);

      var link = card.querySelector('[data-rw-video-open]');
      if (link) {
        link.addEventListener('click', function (e) {
          e.preventDefault();
          openFullscreen(video);
        });
      }
    });
  }

  function initCardNav() {
    document.querySelectorAll('.recent-work-list .rw-card[data-href]').forEach(function (card) {
      var href = card.getAttribute('data-href');
      var thumb = card.querySelector('.rw-thumb');
      if (!thumb) return;

      // The thumbnail is the sole navigation affordance; the body text
      // is inert. Move focus/role onto the thumb, off the whole card.
      thumb.setAttribute('role', 'link');
      thumb.setAttribute('tabindex', '0');
      thumb.setAttribute('aria-label', 'Open original paper');

      var go = function () {
        window.open(href, '_blank', 'noopener');
      };

      thumb.addEventListener('click', function (e) {
        e.stopPropagation();
        go();
      });
      thumb.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
    });
  }

  function init() {
    initToggles();
    initCardNav();
    initVideos();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
