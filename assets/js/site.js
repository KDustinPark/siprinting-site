(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {};

  /* ---------- 모바일 메뉴 ---------- */
  var burger = document.getElementById('hamburger');
  var menu = document.getElementById('menu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- 카카오톡 버튼 ---------- */
  if (cfg.kakaoChannelUrl) {
    ['kakaoBtn', 'kakaoBarBtn'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.href = cfg.kakaoChannelUrl; el.hidden = false; }
    });
  }

  /* ---------- 라이트박스 ---------- */
  var lb, lbImg, lbCap, items = [], idx = 0;
  function buildLightbox() {
    lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<button class="lb-btn lb-close" aria-label="닫기">✕</button>' +
      '<button class="lb-btn lb-prev" aria-label="이전 사진">‹</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button class="lb-btn lb-next" aria-label="다음 사진">›</button>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img'); lbCap = lb.querySelector('figcaption');
    lb.querySelector('.lb-close').onclick = close;
    lb.querySelector('.lb-prev').onclick = function () { show(idx - 1); };
    lb.querySelector('.lb-next').onclick = function () { show(idx + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }
  function show(i) {
    if (!items.length) return;
    idx = (i + items.length) % items.length;
    lbImg.src = items[idx].src; lbImg.alt = items[idx].caption || '';
    lbCap.textContent = items[idx].caption || '';
    var multi = items.length > 1;
    lb.querySelector('.lb-prev').hidden = !multi;
    lb.querySelector('.lb-next').hidden = !multi;
  }
  function open(list, i) {
    if (!lb) buildLightbox();
    items = list; show(i);
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }
  function close() { lb.classList.remove('open'); document.body.style.overflow = ''; }

  /* ---------- 제품 갤러리 ---------- */
  var gal = document.querySelector('[data-gallery]');
  if (gal && window.PRODUCT_GALLERY) {
    var list = window.PRODUCT_GALLERY[gal.getAttribute('data-gallery')] || [];
    list.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'g-item';
      b.innerHTML = '<img loading="lazy" alt=""><span></span>';
      b.querySelector('img').src = it.thumb;
      b.querySelector('img').alt = it.caption;
      b.querySelector('span').textContent = it.caption;
      b.addEventListener('click', function () { open(list, i); });
      gal.appendChild(b);
    });
    var cnt = document.querySelector('[data-count]');
    if (cnt) cnt.textContent = list.length;
  }

  /* ---------- 인증서 등 확대 보기 ---------- */
  var zoomGroup = document.querySelectorAll('[data-zoom]');
  if (zoomGroup.length) {
    var zl = Array.prototype.map.call(zoomGroup, function (el) {
      return { src: el.getAttribute('data-zoom'), caption: el.getAttribute('data-caption') || '' };
    });
    Array.prototype.forEach.call(zoomGroup, function (el, i) {
      el.addEventListener('click', function () { open(zl, i); });
    });
  }

  /* ---------- 견적 문의 양식 ---------- */
  var form = document.getElementById('quoteForm');
  if (form) {
    var msg = document.getElementById('formMsg');
    var off = document.getElementById('formOff');
    if (!cfg.formspreeId) { if (off) off.hidden = false; }
    if (/[?&]type=sample/.test(location.search)) { var smp = form.querySelector('input[value="원단 샘플 신청"]'); if (smp) smp.checked = true; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.className = 'form-msg'; msg.textContent = '';
      if (!form.reportValidity()) return;

      var data = new FormData(form);
      // 여러 개 고른 후가공을 한 줄로
      var finish = data.getAll('후가공'); data.delete('후가공');
      if (finish.length) data.append('후가공', finish.join(', '));
      var env = data.getAll('사용 환경'); data.delete('사용 환경');
      if (env.length) data.append('사용 환경', env.join(', '));
      var w = data.get('가로'), h = data.get('세로'); data.delete('가로'); data.delete('세로');
      if (w || h) data.append('라벨 크기(mm)', (w || '?') + ' × ' + (h || '?'));
      data.append('_subject', '[홈페이지 ' + (data.get('문의 구분') || '견적 문의') + '] ' + (data.get('회사명') || '') + ' ' + (data.get('담당자') || ''));

      if (!cfg.formspreeId) {
        // 양식 서비스 연결 전: 이메일 프로그램으로 내용 전달
        var lines = [];
        data.forEach(function (v, k) { if (k.charAt(0) !== '_' && v) lines.push(k + ': ' + v); });
        location.href = 'mailto:' + cfg.email + '?subject=' + encodeURIComponent(data.get('_subject')) +
          '&body=' + encodeURIComponent(lines.join('\n'));
        return;
      }

      var btn = form.querySelector('.submit');
      btn.disabled = true; btn.textContent = '보내는 중…';
      fetch('https://formspree.io/f/' + cfg.formspreeId, {
        method: 'POST', body: data, headers: { 'Accept': 'application/json' }
      }).then(function (r) {
        if (r.ok) {
          form.reset();
          msg.className = 'form-msg ok';
          msg.textContent = '견적 문의가 접수되었습니다. 확인 후 빠르게 연락드리겠습니다. 감사합니다!';
        } else { throw new Error('send failed'); }
      }).catch(function () {
        msg.className = 'form-msg err';
        msg.textContent = '전송에 실패했습니다. 잠시 후 다시 시도하시거나 ' + cfg.phone + ' 또는 ' + cfg.email + '로 연락 부탁드립니다.';
      }).then(function () { btn.disabled = false; btn.textContent = '견적 요청 보내기'; msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    });
  }
})();

/* ---------- 제작 실적 브랜드 띠: 멈춤/재생 ---------- */
(function () {
  var b = document.querySelector('.marquee-toggle'), m = document.querySelector('.marquee');
  if (!b || !m) return;
  b.addEventListener('click', function () {
    var p = m.classList.toggle('paused');
    b.setAttribute('aria-pressed', String(p));
    b.textContent = p ? '재생' : '멈춤';
  });
})();

/* ---------- 첫 화면 라벨 이야기: 7초마다 다음 사진, 마우스 깊이감 ---------- */
(function () {
  var s = document.querySelector('.story');
  if (!s) return;
  var scenes = s.querySelectorAll('.scene'), b = s.querySelector('.story-toggle'), i = 0, line = document.querySelector('.story-line');
  setInterval(function () {
    if (s.classList.contains('paused') || document.hidden) return;
    scenes[i].classList.remove('on');
    i = (i + 1) % scenes.length;
    scenes[i].classList.add('on');
    if (line) {
      line.classList.add('out');
      setTimeout(function () { line.textContent = scenes[i].dataset.line; line.classList.remove('out'); }, 600);
    }
  }, 7000);
  b.addEventListener('click', function () {
    var p = s.classList.toggle('paused');
    b.setAttribute('aria-pressed', String(p));
    b.textContent = p ? '재생' : '멈춤';
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hero = s.parentNode;
  hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    s.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    s.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
})();

/* ---------- 브랜드 선언문: 화면에 들어오면 문단이 하나씩 나타남 ---------- */
(function () {
  var m = document.querySelector('.manifesto');
  if (!m || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  m.classList.add('armed');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.4 });
  m.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
})();
