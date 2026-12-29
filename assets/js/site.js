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

  /* ---------- 참고 사례 담기 (이 탭에서만 기억) ---------- */
  var cases = [];
  try { cases = JSON.parse(sessionStorage.getItem('cases')) || []; } catch (e) {}
  function saveCases() { try { sessionStorage.setItem('cases', JSON.stringify(cases)); } catch (e) {} }
  function hasCase(no) { return cases.some(function (c) { return c.no === no; }); }
  function toggleCase(it) {
    cases = hasCase(it.no) ? cases.filter(function (c) { return c.no !== it.no; }) : cases.concat({ no: it.no, caption: it.caption, thumb: it.thumb });
    saveCases();
  }

  /* ---------- 라이트박스 ---------- */
  var lb, lbImg, lbCap, lbPick, items = [], idx = 0;
  function buildLightbox() {
    lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<button class="lb-btn lb-close" aria-label="닫기">✕</button>' +
      '<button class="lb-btn lb-prev" aria-label="이전 사진">‹</button>' +
      '<figure><img alt=""><figcaption></figcaption><button type="button" class="lb-pick" hidden></button></figure>' +
      '<button class="lb-btn lb-next" aria-label="다음 사진">›</button>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img'); lbCap = lb.querySelector('figcaption'); lbPick = lb.querySelector('.lb-pick');
    lbPick.onclick = function () { toggleCase(items[idx]); showPick(); markCases(); };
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
  function showPick() {
    var it = items[idx], on = hasCase(it.no);
    lbPick.hidden = !it.no;
    lbPick.classList.toggle('on', on);
    lbPick.textContent = on ? '✓ 담았습니다 (누르면 빼기)' : '참고 사례로 담기';
  }
  function show(i) {
    if (!items.length) return;
    idx = (i + items.length) % items.length;
    lbImg.src = items[idx].src; lbImg.alt = items[idx].caption || '';
    lbCap.textContent = (items[idx].no ? items[idx].no + ' · ' : '') + (items[idx].caption || '');
    showPick();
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
  function markCases() {
    document.querySelectorAll('.g-item').forEach(function (b) { b.classList.toggle('picked', hasCase(b.dataset.no)); });
  }
  if (gal && window.PRODUCT_GALLERY) {
    var list = window.PRODUCT_GALLERY[gal.getAttribute('data-gallery')] || [];
    list.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'g-item'; b.dataset.no = it.no;
      b.innerHTML = '<img loading="lazy" alt=""><span></span>';
      b.querySelector('img').src = it.thumb;
      b.querySelector('img').alt = it.caption;
      b.querySelector('span').textContent = it.no + ' · ' + it.caption;
      b.addEventListener('click', function () { open(list, i); });
      gal.appendChild(b);
    });
    markCases();
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      try { cases = JSON.parse(sessionStorage.getItem('cases')) || []; } catch (err) {}
      markCases();
    });
    var cnt = document.querySelector('[data-count]');
    if (cnt) cnt.textContent = list.length;
  }

  /* ---------- 제품 페이지에서 문의로 가면 제품 종류를 미리 고름 ---------- */
  var item = gal && { pharma: '의약품', cosmetic: '코스메틱', food: '식품', wetwipe: '물티슈', engineoil: '엔진오일·산업용', fancy: '팬시' }[gal.getAttribute('data-gallery')];
  if (item) {
    document.querySelectorAll('a[href^="contact.html"]:not([href="contact.html#location"])').forEach(function (a) {
      a.search += (a.search ? '&' : '?') + 'item=' + encodeURIComponent(item);
    });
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
    // 문의 구분마다 보이는 칸(data-for)과 문구가 다름
    var KINDS = {
      '견적 문의': { key: 'quote', btn: '견적 요청 보내기', done: '견적 문의가', next: '평일 2시간 이내 회신 목표 → 사양·견적 확정 → 제작·출고 (신규 5~6일)' },
      '원단 샘플 신청': { key: 'sample', btn: '원단 샘플 신청하기', done: '원단 샘플 신청이', next: '신청 내용 확인 → 샘플 발송 (택배비 착불)' },
      '재주문': { key: 'reorder', btn: '재주문 요청 보내기', done: '재주문 요청이', next: '평일 2시간 이내 회신 목표 → 수량·납기 확정 → 제작·출고 (3~4일)' }
    };
    var query = new URLSearchParams(location.search);
    form.querySelectorAll('[name="문의 구분"], [name="제품 종류"]').forEach(function (el) {
      if ((query.get('type') === 'sample' && el.value === '원단 샘플 신청') || el.value === query.get('item')) el.checked = true;
    });
    var btn = form.querySelector('.submit');
    var kind = function () { return KINDS[new FormData(form).get('문의 구분')]; };
    // 숨긴 칸은 전송에서도 빠짐 (pageshow: 새로고침·뒤로 가기로 선택이 복원된 경우 포함)
    var setKind = function () {
      var k = kind(), on = [k.key];
      var checked = function (name) { var el = form.querySelector('[name="' + name + '"]:checked'); return el && el.value; };
      if (k.key === 'quote') {
        on.push(checked('상담 방식') === '처음 만들어요' ? 'simple' : 'detail');
        if (on[1] === 'detail' && form.elements['납품 형태'].value !== '낱장(평판)') on.push('roll');
      }
      if (k.key === 'reorder' && checked('지난 주문과 비교') === '변경 있음') on.push('changed');
      btn.textContent = k.btn;
      form.elements['수량'].required = k.key === 'reorder';
      form.querySelectorAll('[data-for]').forEach(function (box) {
        var show = box.dataset.for.split(' ').some(function (f) { return on.indexOf(f) > -1; });
        if (box.id === 'caseField' && !cases.length) show = false;
        box.hidden = !show;
        box.querySelectorAll('input, select').forEach(function (el) { el.disabled = !show; });
      });
    };
    var renderCases = function () {
      var ul = form.querySelector('.case-list');
      ul.textContent = '';
      cases.forEach(function (c) {
        var li = document.createElement('li'), im = document.createElement('img'), t = document.createElement('span'), x = document.createElement('button');
        im.src = c.thumb; im.alt = ''; t.textContent = c.no + ' · ' + c.caption;
        x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', c.no + ' 빼기');
        x.onclick = function () { toggleCase(c); renderCases(); setKind(); (ul.querySelector('button') || form.elements['요청사항']).focus(); };
        li.append(im, t, x); ul.appendChild(li);
      });
      form.elements['참고 사례'].value = cases.map(function (c) { return c.no + ' ' + c.caption; }).join(', ');
    };
    renderCases();
    form.addEventListener('change', setKind);
    window.addEventListener('pageshow', setKind);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.className = 'form-msg'; msg.textContent = '';
      if (!form.reportValidity()) return;

      var data = new FormData(form);
      // 여러 개 고른 항목을 한 줄로
      ['후가공', '사용 환경', '변경 항목'].forEach(function (name) {
        var v = data.getAll(name); data.delete(name);
        if (v.length) data.append(name, v.join(', '));
      });
      var w = data.get('가로'), h = data.get('세로'); data.delete('가로'); data.delete('세로');
      if (w || h) data.append('라벨 크기(mm)', (w || '?') + ' × ' + (h || '?'));
      data.append('_subject', '[홈페이지 ' + (data.get('문의 구분') || '견적 문의') + (data.get('지난 주문과 비교') === '변경 있음' ? ' · 변경 있음' : '') + '] ' + (data.get('회사명') || '') + ' ' + (data.get('담당자') || ''));

      if (!cfg.formspreeId) {
        // 양식 서비스 연결 전: 이메일 프로그램으로 내용 전달
        var lines = [];
        data.forEach(function (v, k) { if (k.charAt(0) !== '_' && v) lines.push(k + ': ' + v); });
        location.href = 'mailto:' + cfg.email + '?subject=' + encodeURIComponent(data.get('_subject')) +
          '&body=' + encodeURIComponent(lines.join('\n'));
        return;
      }

      var sent = kind();
      btn.disabled = true; btn.textContent = '보내는 중…';
      fetch('https://formspree.io/f/' + cfg.formspreeId, {
        method: 'POST', body: data, headers: { 'Accept': 'application/json' }
      }).then(function (r) {
        if (r.ok) {
          if (data.get('참고 사례')) { cases = []; saveCases(); }
          form.reset(); renderCases();
          msg.className = 'form-msg ok';
          msg.textContent = sent.done + ' 접수되었습니다. 감사합니다!\n다음 순서: ' + sent.next;
        } else { throw new Error('send failed'); }
      }).catch(function () {
        msg.className = 'form-msg err';
        msg.textContent = '전송에 실패했습니다. 잠시 후 다시 시도하시거나 ' + cfg.phone + ' 또는 ' + cfg.email + '로 연락 부탁드립니다.';
      }).then(function () { btn.disabled = false; setKind(); msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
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
  // 첫 장면만 바로 받고, 나머지는 차례가 되기 한 장면 전에 받음
  var load = function (n) {
    scenes[n % scenes.length].querySelectorAll('img[data-src]').forEach(function (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); });
  };
  if (document.readyState === 'complete') load(1); else window.addEventListener('load', function () { load(1); });
  setInterval(function () {
    if (s.classList.contains('paused') || document.hidden) return;
    scenes[i].classList.remove('on');
    i = (i + 1) % scenes.length;
    load(i); load(i + 1);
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
