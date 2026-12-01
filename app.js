/* 후추 본부 · Woojoo Office — data.json만 갈아끼우면 화면이 갱신됩니다. */
(function () {
  "use strict";

  var state = { data: null };
  var HQ = "office";

  /* 숨긴(삭제한) 항목 저장소 — data.json이 매일 갱신돼도 같은 항목이 다시 뜨지 않게 내용 기반 키 사용 */
  var HIDE_KEY = "woojoo_office_hidden_v1";
  var hidden = loadHidden();
  var lastDeleted = null;
  var toastTimer = null;
  var armAll = false;
  var armAllTimer = null;
  var sheetOpen = false;

  var $ = function (id) { return document.getElementById(id); };
  var view = $("view");
  var tabsEl = $("tabs");

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function parseYMD(str) {
    if (!str) return null;
    var p = String(str).slice(0, 10).split("-").map(Number);
    if (p.length !== 3 || p.some(isNaN)) return null;
    return Date.UTC(p[0], p[1] - 1, p[2]);
  }

  function todayUTC() {
    var n = new Date();
    return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function dday(str) {
    var t = parseYMD(str);
    if (t === null) return null;
    return Math.round((t - todayUTC()) / 86400000);
  }

  function ddayLabel(d) {
    if (d === null) return null;
    if (d === 0) return "오늘";
    if (d > 0) return "D-" + d;
    return "지남";
  }

  function toneOf(d, fallback) {
    if (fallback) return fallback;
    if (d === null) return "";
    if (d <= 1) return "hot";
    if (d <= 3) return "warn";
    if (d <= 7) return "calm";
    return "";
  }

  function tagHTML(item) {
    var d = dday(item.date);
    var label = ddayLabel(d);
    var text = label || item.tag;
    if (!text) return "";
    var tone = toneOf(d, label ? null : item.tone);
    return '<span class="tag' + (tone ? " tag--" + tone : "") + '">' + esc(text) + "</span>";
  }

  function metaHTML(item, withDateTag) {
    var bits = [];
    if (withDateTag && item.tag) bits.push(esc(item.tag));
    var m = item.m || item.meta;
    if (m) bits.push(esc(m));
    if (!bits.length) return "";
    return '<p class="im">' + bits.join(" · ") + "</p>";
  }

  function stampLabel(snapshot) {
    var p = String(snapshot || "").split("-");
    if (p.length < 2) return String(snapshot || "");
    return Number(p[1]) + "." + Number(p[2]);
  }

  /* ---------------- 숨김(삭제) 관리 ---------------- */

  function loadHidden() {
    try {
      var raw = window.localStorage.getItem(HIDE_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      if (obj && typeof obj === "object" && !Array.isArray(obj)) return obj;
    } catch (e) { /* 사파리 프라이빗 모드 등 — 메모리로만 동작 */ }
    return {};
  }

  function saveHidden() {
    try { window.localStorage.setItem(HIDE_KEY, JSON.stringify(hidden)); } catch (e) {}
  }

  function weekKey(it) {
    return "week|" + (it.date || "") + "|" + (it.title || "");
  }

  function itemKey(part, sec, it) {
    return "item|" + part.id + "|" + (sec.title || "") + "|" + (it.t || "");
  }

  function isHidden(key) {
    return Object.prototype.hasOwnProperty.call(hidden, key);
  }

  function hiddenKeys() {
    return Object.keys(hidden).sort(function (a, b) {
      return String((hidden[b] || {}).at || "").localeCompare(String((hidden[a] || {}).at || ""));
    });
  }

  function hiddenCount() { return hiddenKeys().length; }

  function delBtn(key, label, where) {
    return '<button class="del" type="button" data-del="' + esc(key) +
      '" data-label="' + esc(label) + '" data-where="' + esc(where) +
      '" aria-label="' + esc(label) + ' 삭제" title="삭제">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>';
  }

  function deleteItem(key, label, where) {
    if (!key) return;
    hidden[key] = { t: label || "", w: where || "", at: new Date().toISOString() };
    saveHidden();
    lastDeleted = key;
    rerender();
    showToast();
  }

  function unhide(key) {
    if (!key) return;
    if (Object.prototype.hasOwnProperty.call(hidden, key)) {
      delete hidden[key];
      saveHidden();
    }
    if (lastDeleted === key) lastDeleted = null;
    rerender();
    if (sheetOpen) { renderSheet(); }
  }

  function restoreAll() {
    hidden = {};
    saveHidden();
    lastDeleted = null;
    rerender();
    closeSheet();
  }

  /* ---------------- 토스트 ---------------- */

  function showToast() {
    var t = $("toast");
    if (!t) return;
    t.classList.add("on");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { hideToast(); }, 4000);
  }

  function hideToast() {
    var t = $("toast");
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (t) t.classList.remove("on");
  }

  /* ---------------- 복원 시트 ---------------- */

  function renderSheet() {
    var list = $("sheetList");
    var title = $("sheetTitle");
    if (!list) return;
    var keys = hiddenKeys();
    if (title) title.textContent = "삭제한 항목 " + keys.length + "개";
    list.innerHTML = keys.map(function (k) {
      var v = hidden[k] || {};
      return "<li><div class=\"shbody\"><p class=\"sht\">" + esc(v.t || "항목") + "</p>" +
        (v.w ? '<p class="shw">' + esc(v.w) + "</p>" : "") + "</div>" +
        '<button class="shrestore" type="button" data-restore="' + esc(k) + '">복원</button></li>';
    }).join("");
  }

  function openSheet() {
    if (!hiddenCount()) return;
    var wrap = $("sheetWrap");
    if (wrap) wrap.hidden = false;
    sheetOpen = true;
    renderSheet();
    armAll = false;
    var all = $("restoreAll");
    if (all) { all.classList.remove("armed"); all.textContent = "전체 복원"; }
    document.body.style.overflow = "hidden";
  }

  function closeSheet() {
    var wrap = $("sheetWrap");
    if (wrap) wrap.hidden = true;
    sheetOpen = false;
    if (armAllTimer) { clearTimeout(armAllTimer); armAllTimer = null; }
    armAll = false;
    document.body.style.overflow = "";
  }

  function updateRestoreBtn() {
    var btn = $("restoreBtn");
    if (!btn) return;
    var n = hiddenCount();
    btn.hidden = n === 0;
    btn.innerHTML = "삭제한 항목 <b>" + n + "</b>개 복원";
    if (sheetOpen) {
      if (!n) closeSheet();
    }
  }

  /* ---------------- render ---------------- */

  function renderTabs(activeId) {
    tabsEl.innerHTML = state.data.parts.map(function (p) {
      var sel = p.id === activeId ? ' aria-selected="true"' : ' aria-selected="false"';
      return '<button class="tab" type="button" role="tab"' + sel +
        ' data-part="' + esc(p.id) + '"><span class="em">' + esc(p.emoji) + "</span>" + esc(p.tab || p.label) + "</button>";
    }).join("");
    var btn = tabsEl.querySelector('[data-part="' + activeId + '"]');
    if (btn) {
      requestAnimationFrame(function () {
        tabsEl.scrollTo({ left: Math.max(0, btn.offsetLeft - (tabsEl.clientWidth - btn.offsetWidth) / 2), behavior: "smooth" });
      });
    }
  }

  function renderHome() {
    var d = state.data;
    var hero = d.hero || {};
    var html = "";

    html += '<section class="card hero">';
    html += '<div class="eyebrow"><span class="line"></span>' + esc(hero.eyebrow || "WORKSPACE") + "</div>";
    html += '<h2 class="hero-title">' + (hero.title || "") + "</h2>";
    if (hero.sub) html += '<p class="hero-sub">' + esc(hero.sub) + "</p>";
    if (hero.chips && hero.chips.length) {
      html += '<div class="chips">' + hero.chips.map(function (c) {
        return '<span class="chip ' + esc(c.tone || "") + '"><i></i>' + esc(c.text) + "</span>";
      }).join("") + "</div>";
    }
    html += "</section>";

    // map
    var map = d.map || {};
    html += '<section class="card mapcard">';
    html += '<div class="cardhead"><h3>' + esc(map.title || "OFFICE MAP · 5 ROOMS") + "</h3><span>" + esc(map.hint || "핀을 눌러 이동") + "</span></div>";
    html += '<div class="map">';
    html += '<img src="' + esc(map.image || "assets/office.jpg") + '" alt="후추가 일하는 3D 아이소메트릭 미니어처 오피스" width="1100" height="1100">';
    (map.pins || []).forEach(function (p) {
      var cls = "pin" + (p.edge === "l" ? " pin--l" : p.edge === "r" ? " pin--r" : "");
      html += '<button class="' + cls + '" type="button" data-part="' + esc(p.part) + '" style="left:' + Number(p.x) + "%;top:" + Number(p.y) + '%">' +
        '<span class="em">' + esc(p.emoji) + "</span>" + esc(p.label) +
        (p.alert ? '<i class="alert"></i>' : "") + "</button>";
    });
    html += "</div>";
    html += '<div class="maphint">👆 핀을 누르면 그 파트로 이동해요</div>';
    html += "</section>";

    // week
    var week = d.week || {};
    var weekTitle = week.title || "이번 주 마감";
    var items = (week.items || []).slice().sort(function (a, b) {
      return (parseYMD(a.date) || 0) - (parseYMD(b.date) || 0);
    }).filter(function (it) {
      return !isHidden(weekKey(it));
    });
    html += "<section>";
    html += '<div class="sectionhead"><h3>' + esc(weekTitle) + "<b>" + items.length + "</b></h3><span>SNAPSHOT · " + esc(stampLabel(d.app && d.app.snapshot)) + " 기준</span></div>";
    if (!items.length) {
      html += '<div class="card weeklist"><p class="empty">모두 정리했어요</p></div>';
    } else {
      html += '<ul class="card weeklist">';
      items.forEach(function (it) {
        var parts = String(it.label || "").split(" ");
        html += "<li class=\"row\">";
        html += '<div class="dateCol"><b>' + esc(parts[0] || "") + "</b><span>" + esc(parts[1] || "") + "</span></div>";
        html += '<div class="rowbody"><p class="rt">' + esc(it.title) + "</p>" + metaHTML(it, false) + "</div>";
        html += tagHTML(it);
        html += delBtn(weekKey(it), it.title || "", weekTitle);
        html += "</li>";
      });
      html += "</ul>";
    }
    html += "</section>";

    view.innerHTML = html;
  }

  function renderPart(part) {
    var idx = state.data.parts.findIndex(function (p) { return p.id === part.id; });
    var html = "";
    html += '<section class="parthead">';
    html += '<span class="partbadge">' + esc(part.emoji) + " PART 0" + (idx + 1) + "</span>";
    html += "<h2>" + esc(part.heading || part.label) + "</h2>";
    if (part.sub) html += "<p>" + esc(part.sub) + "</p>";
    if (part.chips && part.chips.length) {
      html += '<div class="chips">' + part.chips.map(function (c) {
        return '<span class="chip"><i></i>' + esc(c) + "</span>";
      }).join("") + "</div>";
    }
    html += "</section>";

    (part.sections || []).forEach(function (sec) {
      var all = sec.items || [];
      var shown = all.filter(function (it) { return !isHidden(itemKey(part, sec, it)); });
      html += '<section class="card sec">';
      html += '<div class="sechead"><span class="secicon">' + esc(sec.icon) + "</span><h3>" + esc(sec.title) + "</h3>" +
        (sec.meta ? '<span class="secmeta">' + esc(sec.meta) + "</span>" : "") + "</div>";
      if (!shown.length) {
        if (all.length) html += '<p class="empty">모두 정리했어요</p>';
      } else {
        html += '<ul class="items">';
        shown.forEach(function (it) {
          var hasD = dday(it.date) !== null;
          html += "<li><div class=\"ibody\"><p class=\"it\">" + esc(it.t) + "</p>" + metaHTML(it, hasD) + "</div>" + tagHTML(it) +
            delBtn(itemKey(part, sec, it), it.t || "", ((part.label || part.heading || "") + " · " + (sec.title || ""))) + "</li>";
        });
        html += "</ul>";
      }
      html += "</section>";
    });

    view.innerHTML = html;
  }

  function footer() {
    var d = state.data || {};
    var up = d.app && d.app.updated ? d.app.updated : "";
    var label = up ? up.slice(0, 10).replace(/-/g, ".") + " " + up.slice(11, 16) + " 갱신" : "갱신 시각 없음";
    $("footUpdated").textContent = label;
    $("footNote").textContent = (d.footer && d.footer.note) || "";
  }

  /* ---------------- routing ---------------- */

  function draw(scroll, quiet) {
    if (!state.data) return;
    var id = (location.hash || "").replace("#", "") || HQ;
    var part = state.data.parts.find(function (p) { return p.id === id; });
    if (!part) { part = state.data.parts[0]; id = HQ; }

    var activeId = (id === HQ) ? HQ : id;
    renderTabs(activeId);

    if (id === HQ) {
      renderHome();
    } else {
      renderPart(part);
    }
    if (!quiet) {
      view.style.animation = "none";
      void view.offsetWidth;
      view.style.animation = "";
    }
    if (scroll !== false) window.scrollTo({ top: 0, behavior: "smooth" });
    updateRestoreBtn();
  }

  function route(scroll) { draw(scroll, false); }

  /* 삭제 후 — 스크롤 위치를 유지한 채 다시 그리기 */
  function rerender() { draw(false, true); }

  function go(id) {
    if (("#" + id) === location.hash) { route(true); return; }
    location.hash = id;
  }

  document.addEventListener("click", function (e) {
    var del = e.target.closest ? e.target.closest("[data-del]") : null;
    if (del) {
      e.preventDefault();
      e.stopPropagation();
      deleteItem(del.getAttribute("data-del"), del.getAttribute("data-label"), del.getAttribute("data-where"));
      return;
    }

    var res = e.target.closest ? e.target.closest("[data-restore]") : null;
    if (res) {
      e.preventDefault();
      unhide(res.getAttribute("data-restore"));
      return;
    }

    var all = e.target.closest ? e.target.closest("#restoreAll") : null;
    if (all) {
      e.preventDefault();
      if (!armAll) {
        armAll = true;
        all.classList.add("armed");
        all.textContent = "한 번 더 누르면 전체 복원";
        if (armAllTimer) clearTimeout(armAllTimer);
        armAllTimer = setTimeout(function () {
          armAll = false;
          var b = $("restoreAll");
          if (b) { b.classList.remove("armed"); b.textContent = "전체 복원"; }
        }, 3000);
        return;
      }
      if (armAllTimer) { clearTimeout(armAllTimer); armAllTimer = null; }
      restoreAll();
      return;
    }

    var closer = e.target.closest ? e.target.closest("[data-sheet-close]") : null;
    if (closer) {
      e.preventDefault();
      closeSheet();
      return;
    }

    var undo = e.target.closest ? e.target.closest("#toastUndo") : null;
    if (undo) {
      e.preventDefault();
      var k = lastDeleted;
      hideToast();
      if (k) unhide(k);
      return;
    }

    var rb = e.target.closest ? e.target.closest("#restoreBtn") : null;
    if (rb) {
      e.preventDefault();
      openSheet();
      return;
    }

    var btn = e.target.closest("[data-part]");
    if (!btn) return;
    var id = btn.getAttribute("data-part");
    if (id) go(id);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sheetOpen) closeSheet();
  });

  window.addEventListener("hashchange", function () { route(true); });

  /* ---------------- boot ---------------- */

  function fail(msg) {
    view.innerHTML = '<div class="card err">데이터를 불러오지 못했어요.<br>' + esc(msg || "") +
      '<br><button type="button" id="retry">다시 불러오기</button></div>';
    var r = $("retry");
    if (r) r.addEventListener("click", boot);
  }

  function boot() {
    view.innerHTML = '<div class="loading"><div class="spinner"></div><p>본부 문 여는 중…</p></div>';
    fetch("./data.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (json) {
        state.data = json;
        if (json.app) {
          $("appTitle").textContent = json.app.title || "후추 본부";
          $("appSub").textContent = json.app.subtitle || "";
          $("snapshot").innerHTML = '<span class="sdot"></span>SNAPSHOT · ' + esc(stampLabel(json.app.snapshot));
        }
        footer();
        route(false);
      })
      .catch(function (err) { fail(err && err.message); });
  }

  boot();
})();
