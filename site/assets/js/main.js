/* Galen Marten Music — site JS
   Small, dependency-free. Handles: nav, shows (from /data/shows.json),
   lazy YouTube embeds, scroll reveals, product galleries, forms. */

(function () {
  'use strict';

  var d = document;

  /* Video production is available from About and the mobile menu. */
  d.querySelectorAll('.nav-desktop .submenu, .nav-mobile > ul').forEach(function (menu) {
    var bio = menu.querySelector('a[href="/about/"]');
    if (!bio || menu.querySelector('a[href="/video-production/"]')) return;
    var item = d.createElement('li');
    var link = d.createElement('a');
    link.href = '/video-production/';
    link.textContent = 'Video Production';
    item.appendChild(link);
    var news = menu.querySelector('a[href="/news/"]');
    (news || bio).parentElement.insertAdjacentElement('afterend', item);
  });


  /* Add SoundCloud to the shared footer on pages without a static link. */
  d.querySelectorAll('.site-footer .footer-col ul').forEach(function (list) {
    var spotify = list.querySelector('a[href^="https://open.spotify.com/artist/"]');
    var soundCloudUrl = 'https://soundcloud.com/galen-marten';
    if (!spotify || list.querySelector('a[href="' + soundCloudUrl + '"]')) return;

    var item = d.createElement('li');
    var link = d.createElement('a');
    link.href = soundCloudUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'SoundCloud';
    item.appendChild(link);
    spotify.closest('li').insertAdjacentElement('afterend', item);
  });

  /* ---------- Mobile nav ---------- */
  var toggle = d.querySelector('.nav-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = d.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- Desktop dropdowns ---------- */
  d.querySelectorAll('.has-menu > button').forEach(function (btn) {
    var li = btn.parentElement;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var wasOpen = li.classList.contains('open');
      d.querySelectorAll('.has-menu.open').forEach(function (o) { o.classList.remove('open'); });
      li.classList.toggle('open', !wasOpen);
      btn.setAttribute('aria-expanded', String(!wasOpen));
    });
  });
  d.addEventListener('click', function () {
    d.querySelectorAll('.has-menu.open').forEach(function (o) {
      o.classList.remove('open');
      var b = o.querySelector('button');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      d.querySelectorAll('.has-menu.open').forEach(function (o) { o.classList.remove('open'); });
      if (d.body.classList.contains('nav-open')) {
        d.body.classList.remove('nav-open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    }
  });

  /* ---------- Scroll reveal ----------
     Elements with .reveal rise in as they enter the viewport. Elements that
     enter together cascade — the stagger is computed per intersection batch,
     so cards in the same row ripple no matter how far down the page they sit. */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function finishReveal(el) {
    el.classList.add('in');
    // drop the reveal transition once done so hover effects stay snappy
    setTimeout(function () { el.classList.remove('reveal'); }, 1400);
  }
  var revealObserver = null;
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealObserver = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (en) { return en.isIntersecting; });
      batch.forEach(function (en, j) {
        en.target.style.setProperty('--reveal-delay', Math.min(j * 80, 480) + 'ms');
        finishReveal(en.target);
        revealObserver.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }
  function watchReveals(nodes) {
    Array.prototype.forEach.call(nodes, function (el) {
      if (revealObserver) revealObserver.observe(el);
      else el.classList.add('in');
    });
  }
  watchReveals(d.querySelectorAll('.reveal'));

  /* ---------- Header depth on scroll ---------- */
  var header = d.querySelector('.site-header');
  if (header) {
    var onHeaderScroll = function () { header.classList.toggle('scrolled', window.scrollY > 12); };
    window.addEventListener('scroll', onHeaderScroll, { passive: true });
    onHeaderScroll();
  }

  /* ---------- Hero parallax (any hero with a background image/video) ---------- */
  var plxPairs = [];
  d.querySelectorAll('.hero .hero-bg, .page-hero .bg').forEach(function (bg) {
    var host = bg.closest('.hero, .page-hero');
    if (host) plxPairs.push({ host: host, bg: bg });
  });
  if (plxPairs.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var plxQueued = false;
    var applyPlx = function () {
      plxQueued = false;
      plxPairs.forEach(function (p) {
        var rect = p.host.getBoundingClientRect();
        if (rect.bottom < 0) return; // hero is off-screen
        var y = Math.max(0, -rect.top) * 0.35;
        p.bg.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
      });
    };
    window.addEventListener('scroll', function () {
      if (!plxQueued) { plxQueued = true; requestAnimationFrame(applyPlx); }
    }, { passive: true });
    applyPlx();
  }

  /* ---------- Rotating quote slider ---------- */
  d.querySelectorAll('.quote-slider').forEach(function (slider) {
    var slides = Array.prototype.slice.call(slider.querySelectorAll('.quote-slide'));
    if (slides.length < 2) return;
    var interval = parseInt(slider.getAttribute('data-interval'), 10) || 10000;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dotsWrap = d.createElement('div');
    dotsWrap.className = 'quote-dots';
    var idx = 0;
    var timer = null;
    var dots = slides.map(function (_, i) {
      var b = d.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show testimonial ' + (i + 1));
      b.setAttribute('aria-current', i === 0 ? 'true' : 'false');
      b.addEventListener('click', function () { go(i); restart(); });
      dotsWrap.appendChild(b);
      return b;
    });
    slider.after(dotsWrap);
    function go(n) {
      slides[idx].classList.remove('is-active');
      dots[idx].setAttribute('aria-current', 'false');
      idx = (n + slides.length) % slides.length;
      slides[idx].classList.add('is-active');
      dots[idx].setAttribute('aria-current', 'true');
    }
    function start() { if (!reduced && !timer) timer = setInterval(function () { go(idx + 1); }, interval); }
    function stop() { clearInterval(timer); timer = null; }
    function restart() { stop(); start(); }
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    slider.addEventListener('focusin', stop);
    slider.addEventListener('focusout', start);
    start();
  });

  /* ---------- Lazy YouTube (click-to-load facade) ---------- */
  d.querySelectorAll('.yt-lite').forEach(function (el) {
    var id = el.getAttribute('data-yt');
    if (!id) return;
    if (!el.style.backgroundImage) {
      el.style.backgroundImage =
        'url("https://i.ytimg.com/vi/' + id + '/hqdefault.jpg")';
      if (el.getAttribute('data-thumb') === 'maxres') {
        // large embeds: swap in the 1280px thumbnail if it exists
        // (YouTube serves a 120x90 placeholder when maxres is missing)
        var probe = new Image();
        probe.onload = function () {
          if (probe.naturalWidth > 300) {
            el.style.backgroundImage = 'url("' + probe.src + '")';
          }
        };
        probe.src = 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg';
      }
    }
    el.addEventListener('click', function () {
      var iframe = d.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      iframe.title = el.getAttribute('data-title') || 'YouTube video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      el.innerHTML = '';
      el.appendChild(iframe);
      el.classList.add('activated');
    }, { once: true });
  });

  /* ---------- Trailer modal ---------- */
  d.querySelectorAll('[data-modal-target]').forEach(function (opener) {
    opener.addEventListener('click', function (e) {
      e.preventDefault();
      var dlg = d.getElementById(opener.getAttribute('data-modal-target'));
      if (!dlg) return;
      dlg.showModal();
      var lite = dlg.querySelector('.yt-lite');
      if (lite && !lite.classList.contains('activated')) lite.click();
    });
  });
  function teardownModalVideo(dlg) {
    dlg.querySelectorAll('.yt-lite.activated').forEach(function (lite) {
      var id = lite.getAttribute('data-yt');
      lite.classList.remove('activated');
      lite.innerHTML = '<span class="play" aria-hidden="true"></span>';
      rearmLite(lite, id);
    });
  }
  d.querySelectorAll('dialog.modal').forEach(function (dlg) {
    var closeBtn = dlg.querySelector('.close');
    function shut() { teardownModalVideo(dlg); dlg.close(); }
    if (closeBtn) closeBtn.addEventListener('click', shut);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) shut(); });
    dlg.addEventListener('cancel', function () { teardownModalVideo(dlg); }); // Esc key
    dlg.addEventListener('close', function () { teardownModalVideo(dlg); });  // any other path
  });
  function rearmLite(el, id) {
    el.addEventListener('click', function () {
      var iframe = d.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      iframe.title = el.getAttribute('data-title') || 'YouTube video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      el.innerHTML = '';
      el.appendChild(iframe);
      el.classList.add('activated');
    }, { once: true });
  }

  /* ---------- Shows ---------- */
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var DOWS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  function parseLocalDate(iso) {
    var p = iso.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function gcalUrl(show) {
    var dt = parseLocalDate(show.date);
    function fmt(date, time) {
      var t = (time || '19:00').split(':');
      var e = new Date(date.getFullYear(), date.getMonth(), date.getDate(), +t[0], +t[1]);
      function pad(n) { return (n < 10 ? '0' : '') + n; }
      return '' + e.getFullYear() + pad(e.getMonth() + 1) + pad(e.getDate()) +
        'T' + pad(e.getHours()) + pad(e.getMinutes()) + '00';
    }
    var start = fmt(dt, show.startTime24);
    var endT = show.endTime24 || defaultEnd(show.startTime24);
    var end = fmt(dt, endT);
    if (show.timeTbd) {
      start = fmt(dt, '00:00').slice(0, 8);
      dt.setDate(dt.getDate() + 1);
      end = fmt(dt, '00:00').slice(0, 8);
    }
    var params = new URLSearchParams({
      action: 'TEMPLATE',
      text: 'Galen Marten Music at ' + show.venue,
      dates: start + '/' + end,
      location: show.online ? show.rsvpUrl : show.address || (show.venue + ', ' + show.city),
      details: (show.note ? show.note + '\n\n' : '') + 'galenmartenmusic.com'
    });
    if (show.timeZone) params.set('ctz', show.timeZone);
    return 'https://calendar.google.com/calendar/render?' + params.toString();
  }
  function defaultEnd(start24) {
    if (!start24) return '22:00';
    var h = Math.min(23, +start24.split(':')[0] + 3);
    return (h < 10 ? '0' : '') + h + ':' + start24.split(':')[1];
  }

  function mapsUrl(show) {
    return 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(show.address || (show.venue + ' ' + show.city));
  }

  function fmtTime(t24) {
    if (!t24) return '';
    var p = t24.split(':');
    var h = +p[0], m = p[1];
    var ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12; if (h === 0) h = 12;
    return h + (m === '00' ? '' : ':' + m) + ' ' + ap;
  }

  function stubHtml(dt) {
    return '<div class="gig-stub" aria-hidden="true">' +
      '<div class="dow">' + DOWS[dt.getDay()] + '</div>' +
      '<div class="day">' + dt.getDate() + '</div>' +
      '<div class="mon">' + MONTHS[dt.getMonth()].slice(0, 3) + '</div>' +
    '</div>';
  }

  var gigDateFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });

  function gigInfoHtml(show, dt, timeStr) {
    return '<h3 class="gig-venue">' + esc(show.venue) + '</h3>' +
      '<p class="gig-date"><time datetime="' + esc(show.date) + '">' +
        esc(gigDateFormatter.format(dt)) + '</time></p>' +
      '<p class="gig-meta">' + esc(show.city) +
        (timeStr ? '<span class="sep">/</span>' + esc(timeStr) : '') + '</p>' +
      (show.note ? '<p class="gig-note">' + esc(show.note) + '</p>' : '');
  }

  function gigActionsHtml(show) {
    return '<div class="gig-actions">' +
      (show.rsvpUrl ? '<a class="btn btn-dark" href="' + esc(show.rsvpUrl) + '" target="_blank" rel="noopener">' + esc(show.rsvpLabel || 'RSVP') + '</a>' : '') +
      '<a class="btn btn-dark" href="' + gcalUrl(show) + '" target="_blank" rel="noopener">Add to calendar</a>' +
      (show.online ? '' : '<a class="btn btn-quiet" href="' + mapsUrl(show) + '" target="_blank" rel="noopener">Directions</a>') +
    '</div>';
  }

  function gigHtml(show) {
    var dt = parseLocalDate(show.date);
    var time = fmtTime(show.startTime24);
    var timeStr = show.timeTbd ? 'Time TBD' : time + (show.endTime24 ? '–' + fmtTime(show.endTime24) : '');
    var img = show.image
      ? '<div class="gig-art"><img src="' + esc(show.image) + '" alt="' + esc('Show art for ' + show.venue) + '" loading="lazy" width="800" height="533"></div>'
      : '';
    return '<li class="gig reveal">' +
      stubHtml(dt) +
      img +
      '<div class="gig-info">' + gigInfoHtml(show, dt, timeStr) + '</div>' +
      gigActionsHtml(show) +
    '</li>';
  }

  function gigCardHtml(show) {
    var dt = parseLocalDate(show.date);
    var time = fmtTime(show.startTime24);
    var timeStr = show.timeTbd ? 'Time TBD' : time + (show.endTime24 ? '–' + fmtTime(show.endTime24) : '');
    var media = show.image
      ? '<div class="card-media"><img src="' + esc(show.image) + '" alt="' + esc('Show art for ' + show.venue) + '" loading="lazy" width="800" height="533">' + stubHtml(dt) + '</div>'
      : '<div class="card-media card-media--empty">' + stubHtml(dt) + '</div>';
    return '<li class="gig-card reveal">' +
      media +
      '<div class="card-body">' + gigInfoHtml(show, dt, timeStr) + gigActionsHtml(show) + '</div>' +
    '</li>';
  }

  function renderShows() {
    var homeList = d.getElementById('gig-list-home');
    var fullList = d.getElementById('gig-list-full');
    if (!homeList && !fullList) return;

    fetch('/data/shows.json', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        var upcoming = data.shows
          .filter(function (s) { return parseLocalDate(s.date) >= today; })
          .sort(function (a, b) { return a.date < b.date ? -1 : 1; });

        if (homeList) {
          var next = upcoming.slice(0, 4);
          homeList.innerHTML = next.length
            ? next.map(gigHtml).join('')
            : '<li class="gig-empty">New dates are in the works — check back soon or join the email list below.</li>';
        }

        if (fullList) {
          if (!upcoming.length) {
            fullList.innerHTML = '<li class="gig-empty">New dates are in the works — check back soon or join the email list below.</li>';
          } else {
            var html = '';
            var lastMonth = '';
            upcoming.forEach(function (s) {
              var dt = parseLocalDate(s.date);
              var key = MONTHS[dt.getMonth()] + ' ' + dt.getFullYear();
              if (key !== lastMonth) {
                html += '<li class="gig-month" aria-hidden="true">' + key + '</li>';
                lastMonth = key;
              }
              html += gigCardHtml(s);
            });
            fullList.innerHTML = html;
          }
        }

        // hand the injected nodes to the reveal observer so they animate in
        // on scroll, exactly like static sections
        watchReveals(d.querySelectorAll('#gig-list-home .reveal, #gig-list-full .reveal'));

        // structured data for search engines, generated from the live show list
        if (fullList && upcoming.length && !d.getElementById('events-jsonld')) {
          var events = upcoming.filter(function (s) { return !s.tentative; }).map(function (s) {
            return {
              '@type': 'MusicEvent',
              name: 'Galen Marten Music at ' + s.venue,
              startDate: s.timeTbd ? s.date : s.date + 'T' + (s.startTime24 || '19:00') + ':00',
              location: {
                '@type': 'Place',
                name: s.venue,
                address: s.address || s.city
              },
              performer: { '@type': 'MusicGroup', name: 'Galen Marten Music' },
              eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
              eventStatus: 'https://schema.org/EventScheduled',
              image: s.image ? 'https://www.galenmartenmusic.com' + s.image : undefined,
              description: s.note || 'Live one-man-band show by Galen Marten.'
            };
          });
          var tag = d.createElement('script');
          tag.type = 'application/ld+json';
          tag.id = 'events-jsonld';
          tag.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': events });
          d.head.appendChild(tag);
        }
      })
      .catch(function () {
        var msg = '<li class="gig-empty">Shows couldn’t load. <a href="/shows/">Try the shows page</a> or check back shortly.</li>';
        if (homeList) homeList.innerHTML = msg;
        if (fullList) fullList.innerHTML = msg;
      });
  }
  renderShows();

  /* ---------- Product gallery ---------- */
  var gal = d.querySelector('.product-gallery');
  if (gal) {
    var mainImg = gal.querySelector('.main img');
    gal.querySelectorAll('.thumbs button').forEach(function (b) {
      b.addEventListener('click', function () {
        mainImg.src = b.getAttribute('data-src');
        gal.querySelectorAll('.thumbs button').forEach(function (x) { x.setAttribute('aria-current', 'false'); });
        b.setAttribute('aria-current', 'true');
      });
    });
  }

  /* ---------- Spotify album embeds (click-to-load) ---------- */
  d.querySelectorAll('.album-embed .placeholder').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-spotify');
      var iframe = d.createElement('iframe');
      iframe.src = 'https://open.spotify.com/embed/album/' + id + '?utm_source=generator&theme=0';
      iframe.title = btn.getAttribute('data-title') || 'Spotify player';
      iframe.loading = 'lazy';
      iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      btn.replaceWith(iframe);
    }, { once: true });
  });

  /* ---------- Forms (Netlify) ----------
     Success copy lives HERE, not in a data- attribute: Netlify's form
     post-processor re-serializes form tags with single quotes and
     backslash-escapes apostrophes, which HTML doesn't understand — an
     attribute like data-success="You're in" ships as the value "You\". */
  var SUCCESS = {
    newsletter: 'You\u2019re on the list \u2014 thanks for joining!',
    booking: 'Thanks \u2014 your message is on its way. Galen will get back to you soon.'
  };
  function wireForm(form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type="submit"]');
      var orig = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      var body = new URLSearchParams(new FormData(form)).toString();
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      }).then(function (r) {
        if (!r.ok) throw new Error('bad status');
        var ok = d.createElement('div');
        ok.className = 'form-success';
        ok.setAttribute('role', 'status');
        ok.textContent =
          SUCCESS[form.getAttribute('name')] ||
          'Thanks — message sent. Galen will get back to you soon.';
        form.replaceWith(ok);
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = orig; }
        var err = form.querySelector('.form-error');
        if (!err) {
          err = d.createElement('p');
          err.className = 'form-error form-note';
          err.setAttribute('role', 'alert');
          form.appendChild(err);
        }
        err.textContent = 'Something went wrong sending this. Please try again, or email gsmarten@gmail.com directly.';
      });
    });
  }
  d.querySelectorAll('form[data-ajax]').forEach(wireForm);

  /* ---------- Horizontal video slider ---------- */
  d.querySelectorAll('.video-slider').forEach(function (slider) {
    var track = slider.querySelector('.video-track');
    var prev = slider.querySelector('.slider-arrow.prev');
    var next = slider.querySelector('.slider-arrow.next');
    if (!track || !prev || !next) return;
    function page(dir) {
      track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: 'smooth' });
    }
    prev.addEventListener('click', function () { page(-1); });
    next.addEventListener('click', function () { page(1); });
    function update() {
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
    }
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Category pill scroller arrow ---------- */
  d.querySelectorAll('.setlist-nav-wrap').forEach(function (wrap) {
    var nav = wrap.querySelector('.setlist-nav');
    var btn = wrap.querySelector('.pill-arrow');
    if (!nav || !btn) return;
    function update() {
      var atEnd = nav.scrollLeft >= nav.scrollWidth - nav.clientWidth - 4;
      var noOverflow = nav.scrollWidth <= nav.clientWidth + 4;
      btn.classList.toggle('done', atEnd || noOverflow);
    }
    btn.addEventListener('click', function () {
      nav.scrollBy({ left: nav.clientWidth * 0.6, behavior: 'smooth' });
    });
    nav.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Stat count-up ---------- */
  var statNums = d.querySelectorAll('.stat .num[data-count]');
  if (statNums.length && 'IntersectionObserver' in window &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        so.unobserve(en.target);
        var el = en.target;
        var target = parseInt(el.getAttribute('data-count'), 10);
        var suffix = el.getAttribute('data-suffix') || '';
        var t0 = null;
        var dur = 1400;
        function tick(t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    statNums.forEach(function (n) { so.observe(n); });
  }

  /* ---------- Mailing-list popup ----------
     Trigger differs by device on purpose: exit-intent needs a cursor, so it
     only exists on desktop. Touch devices get a scroll-depth trigger instead,
     which fires on demonstrated interest rather than an arbitrary timer.
     Suppressed once someone subscribes (forever) or dismisses it (30 days),
     on the pages where it would be redundant, and while the footer signup
     form is already on screen. */
  (function () {
    var KEY_DONE = 'gmm_list_joined';
    var KEY_SNOOZE = 'gmm_pop_snooze';
    var SNOOZE_DAYS = 30;
    var MIN_DWELL_MS = 8000;

    function stored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    // ?popup=1 forces it open immediately, skipping the dwell timer and every
    // suppression rule. That's how to preview it on demand — see HANDOFF.md.
    var force = /[?&]popup=1\b/.test(location.search);

    // pages where asking would be redundant or rude
    var path = location.pathname;
    if (!force) {
      if (/\/contact\/|\/epk(?:\/|$)|\/merch\/thanks\//.test(path)) return;
      if (stored(KEY_DONE)) return;
      var snoozed = parseInt(stored(KEY_SNOOZE) || '0', 10);
      if (snoozed && Date.now() < snoozed) return;
    }

    var shown = false;
    var armed = false;
    var loadedAt = Date.now();
    setTimeout(function () { armed = true; }, MIN_DWELL_MS);

    var dlg;
    function build() {
      dlg = d.createElement('dialog');
      dlg.className = 'pop';
      dlg.setAttribute('aria-labelledby', 'pop-title');
      dlg.innerHTML =
        '<div class="pop-card">' +
          '<button class="pop-close" type="button" aria-label="Close">&times;</button>' +
          '<div class="pop-top"><img src="/assets/img/logos/pick-full.png" alt="" width="660" height="706"></div>' +
          '<div class="torn bg-paper" aria-hidden="true"></div>' +
          '<div class="pop-body">' +
            '<h2 id="pop-title">Never miss a show</h2>' +
            '<p class="pop-sub">New dates, new songs, and the occasional bit of good news &mdash; straight to your inbox.</p>' +
            '<form class="pop-form" name="newsletter" method="POST" action="/" data-ajax>' +
              '<input type="hidden" name="form-name" value="newsletter">' +
              '<p class="visually-hidden" aria-hidden="true"><label>Skip this: <input name="bot-field" tabindex="-1"></label></p>' +
              '<label class="visually-hidden" for="pop-email">Email address</label>' +
              '<input id="pop-email" type="email" name="email" placeholder="you@email.com" autocomplete="email" required>' +
              '<input type="hidden" name="consent" value="yes">' +
              '<button class="btn btn-solid" type="submit">Join the list</button>' +
            '</form>' +
            '<p class="pop-fine">No spam. Unsubscribe anytime.</p>' +
          '</div>' +
        '</div>';
      d.body.appendChild(dlg);

      var form = dlg.querySelector('form');
      wireForm(form);
      form.addEventListener('submit', function () { store(KEY_DONE, '1'); });

      dlg.querySelector('.pop-close').addEventListener('click', dismiss);
      dlg.addEventListener('cancel', function () { snooze(); });   // Esc
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dismiss(); });
    }

    function snooze() { store(KEY_SNOOZE, String(Date.now() + SNOOZE_DAYS * 864e5)); }
    function dismiss() { snooze(); if (dlg && dlg.open) dlg.close(); }

    function footerFormVisible() {
      var f = d.querySelector('.newsletter-form');
      if (!f) return false;
      var r = f.getBoundingClientRect();
      return r.top < window.innerHeight && r.bottom > 0;
    }

    function show() {
      if (shown) return;
      if (!force) {
        if (!armed || stored(KEY_DONE)) return;
        if (footerFormVisible()) return;   // they can already see the signup
      }
      shown = true;
      if (!dlg) build();
      if (typeof dlg.showModal === 'function') dlg.showModal();
      teardown();
    }

    function onLeave(e) {
      // only a real exit toward the browser chrome, not a drift out the side
      if (e.clientY <= 5 && !e.relatedTarget) show();
    }
    function onScroll() {
      // 45% is past the fold and reads as real interest, while still firing
      // before the footer signup scrolls into view (which suppresses it)
      var h = d.documentElement.scrollHeight - window.innerHeight;
      if (h > 0 && (window.scrollY / h) > 0.45) show();
    }
    function teardown() {
      d.removeEventListener('mouseout', onLeave);
      window.removeEventListener('scroll', onScroll);
    }

    // Both triggers run everywhere. Exit-intent is the polite one but it can
    // only fire in a real top-level window with a cursor — it never fires on
    // touch, and it can't fire inside a preview pane or with devtools docked
    // on top, because the pointer never crosses y=0 of the viewport. Scroll
    // depth is the trigger that always works; exit-intent just gets there
    // sooner when it can.
    window.addEventListener('scroll', onScroll, { passive: true });
    d.addEventListener('mouseout', onLeave);
    if (force) show();
  })();

  /* ---------- Footer year ---------- */
  var yr = d.getElementById('year');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();

