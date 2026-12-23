(() => {
  'use strict';
  const root = document.documentElement, $ = s => document.querySelector(s);
  root.classList.add('js');

  /* Menu */
  const bar = $('.bar'), mb = $('.menu-btn');
  const menu = on => { bar.classList.toggle('open', on); mb.setAttribute('aria-expanded', on); mb.textContent = on ? 'إغلاق' : 'القائمة'; document.body.style.overflow = on ? 'hidden' : ''; };
  mb.addEventListener('click', () => menu(!bar.classList.contains('open')));
  $('#menu').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('open')) { menu(false); mb.focus(); } });
  matchMedia('(max-width:860px)').addEventListener('change', () => menu(false));

  /* Close look at a painting */
  const dlg = $('.zoom'), big = dlg.querySelector('img'), box = $('.zoom-in');
  document.addEventListener('click', e => {
    const a = e.target.closest('.art'); if (!a) return;
    const i = a.querySelector('img'); big.src = i.currentSrc || i.src; big.alt = i.alt;
    big.style.setProperty('--nw', i.getAttribute('width') + 'px'); dlg.classList.remove('near'); dlg.showModal();
  });
  big.addEventListener('click', e => {
    const r = big.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, near = dlg.classList.toggle('near');
    if (near) {
      const n = big.getBoundingClientRect(), b = box.getBoundingClientRect();
      box.scrollBy(n.left + x * n.width - b.width / 2, n.top + y * n.height - b.height / 2);
    }
  });
  $('.zoom-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { big.removeAttribute('src'); });
  box.addEventListener('click', e => { if (e.target === box) dlg.close(); });

  /* Copy the address */
  const mail = $('#mail'), note = $('#copy-note');
  $('#copy-mail').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(mail.textContent.trim()); note.textContent = 'تم نسخ البريد الإلكتروني'; }
    catch { getSelection().selectAllChildren(mail); note.textContent = 'حدّدنا البريد، انسخه من القائمة'; }
    setTimeout(() => { note.textContent = ''; }, 2500);
  });

  /* Hero: each brush stroke lays the next painting over the one that is there */
  const cv = $('#paint'); if (!cv) return;
  const ctx = cv.getContext('2d'), hero = $('.hero'), now = $('#now'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const ARTS = [ // focal point in the painting, 0–1
    { src: 'rahn.jpg', t: 'رَهَن', x: .42, y: .06 }, { src: 'ship.jpg', t: 'تجري الرياح بما شاء الإلهُ لها', x: .5, y: .32 },
    { src: 'eye.jpg', t: 'بين الأضداد', x: .62, y: .12 }, { src: 'camel.jpg', t: 'امتداد', x: .6, y: .26 }];
  let W = 0, H = 0, D = 1, cur = 0, run = 0;
  const load = a => a.p ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => { a.img = i; ok(a); }; i.onerror = no; i.src = a.src; });
  function ink(a) {                       // the painting as paint, fading into the ground under the name
    if (a.pat && a.w === W && a.h === H) return a.pat;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), k = Math.max(W / a.img.naturalWidth, H * .86 / a.img.naturalHeight), w = a.img.naturalWidth * k, h = a.img.naturalHeight * k;
    x.fillStyle = '#0A2A78'; x.fillRect(0, 0, W, H);
    x.drawImage(a.img, (W - w) * a.x, Math.min(0, (H * .86 - h) * a.y), w, h);
    const g = x.createLinearGradient(0, H * .42, 0, H * .88); g.addColorStop(0, 'rgba(10,42,120,0)'); g.addColorStop(.55, 'rgba(10,42,120,.72)'); g.addColorStop(1, 'rgb(10,42,120)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    a.w = W; a.h = H; return a.pat = ctx.createPattern(c, 'no-repeat');
  }
  const hairs = n => Array.from({ length: n }, () => ({ o: (Math.random() - .5) * 1.16, w: .012 + Math.random() * .05, wet: Math.random() }));
  function seg(b, x0, y0, x1, y1, R, dry) { // one short length of a bristle brush
    const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
    for (const h of b) {
      if (h.wet < dry) continue;
      const o = h.o * R; ctx.lineWidth = Math.max(1, h.w * R);
      ctx.beginPath(); ctx.moveTo(x0 + nx * o, y0 + ny * o); ctx.lineTo(x1 + nx * o, y1 + ny * o); ctx.stroke();
    }
  }
  const use = a => { ctx.strokeStyle = ink(a); ctx.lineCap = 'round'; };
  function plan() {                       // broad back-and-forth sweeps from the top down
    const n = W > H ? 5 : 7, R = H * 1.02 / n * 1.45, out = [];
    for (let i = 0; i < n; i++) {
      const y = (i + .42) * H / n, l = i % 2 ? 1 : -1, skew = (Math.random() - .5) * R * .5, a = -.06 * W + Math.random() * .05 * W, b = W * (1.02 + Math.random() * .06), pts = [];
      for (let k = 0; k <= 26; k++) { const u = k / 26, x = l > 0 ? a + (b - a) * u : b + (a - b) * u; pts.push([x, y + skew * (u - .5) + Math.sin(u * 5 + i) * R * .06]); }
      out.push({ b: hairs(Math.round(125 * Math.min(1.5, Math.max(.7, R / 260)))), R, pts });
    }
    return out;
  }
  const sweep = (s, k) => seg(s.b, ...s.pts[k], ...s.pts[k + 1], s.R, k > 19 ? (k - 19) * .07 : 0);
  function label() { now.innerHTML = '<span class="tip">مرّر الفرشاة فوق اللوحة</span>'; const s = document.createElement('span'); s.textContent = 'اللوحة: ' + ARTS[cur].t; now.append(s); }
  async function fill(i, fast) {
    const id = ++run, a = await load(ARTS[i]); if (id !== run) return;
    cur = i; label(); load(ARTS[(i + 1) % ARTS.length]).catch(() => {});
    const S = plan(), total = S.length * 26; let done = 0, t0 = performance.now();
    const upto = n => { use(a); for (; done < n; done++) sweep(S[done / 26 | 0], done % 26); };
    if (fast || still.matches) return upto(total);
    (function step(t) { if (id !== run) return; upto(Math.min(total, Math.ceil(Math.max(0, t - t0) / 2300 * total))); if (done < total) requestAnimationFrame(step); })(t0 + 16);
  }
  function size() {
    const r = hero.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (w === W && Math.abs(h - H) < 130 * d && W) return;  // ignore a phone's sliding address bar
    const first = !W; W = cv.width = w; H = cv.height = h; D = d; fill(cur, !first).catch(() => {});
  }
  /* The visitor's brush: every hair runs on from where it last touched, so curves stay whole */
  let last = null, dir = null, brush = hairs(60), run2 = 0;
  const lift = () => { last = dir = null; brush = hairs(60); };
  hero.addEventListener('pointermove', e => {
    if (e.target.closest('button')) return lift();
    const r = cv.getBoundingClientRect(), p = [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height], next = ARTS[(cur + 1) % ARTS.length];
    if (!last || !next.img) { last = p; return; }
    const dx = p[0] - last[0], dy = p[1] - last[1], d = Math.hypot(dx, dy); if (d < 5 * D) return;
    const R = Math.min(W, H) * (e.pointerType === 'touch' ? .2 : .16), k = dir ? Math.min(1, d / (R * .6)) : 1;
    let nx = dir ? dir[0] + (dx / d - dir[0]) * k : dx / d, ny = dir ? dir[1] + (dy / d - dir[1]) * k : dy / d; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
    const was = dir || [nx, ny], dry = .12 + .12 * Math.sin((run2 += d / R) * .8);
    use(next);
    for (const h of brush) {
      if (h.wet < dry) continue;
      const o = h.o * R; ctx.lineWidth = Math.max(1, h.w * R); ctx.beginPath();
      ctx.moveTo(last[0] - was[1] * o, last[1] + was[0] * o); ctx.lineTo(p[0] - ny * o, p[1] + nx * o); ctx.stroke();
    }
    last = p; dir = [nx, ny];
  });
  for (const n of ['pointerleave', 'pointerup', 'pointercancel']) hero.addEventListener(n, lift);
  $('#next').addEventListener('click', () => fill((cur + 1) % ARTS.length));
  size(); new ResizeObserver(size).observe(hero);
})();
