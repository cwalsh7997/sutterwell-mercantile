/* Sutterwell Mercantile — Storefront UI, Search, Filters & PDP Lightbox */
(function () {
  "use strict";

  var catalogPromise = null;
  function getCatalog() {
    if (!catalogPromise) {
      catalogPromise = fetch("/assets/catalog.json")
        .then(function (r) { return r.ok ? r.json() : []; })
        .catch(function () { return []; });
    }
    return catalogPromise;
  }

  function fmtPrice(n) {
    return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  /* 1. Mobile Navigation Drawer */
  var menuBtn = document.getElementById("menuBtn");
  var mobileDrawer = document.getElementById("mobileDrawer");
  var drawerBackdrop = document.getElementById("drawerBackdrop");
  var drawerClose = document.getElementById("drawerClose");

  function closeAllDrawers() {
    if (mobileDrawer) mobileDrawer.classList.remove("open");
    var fs = document.getElementById("filterSidebar");
    if (fs) fs.classList.remove("open");
    if (drawerBackdrop) drawerBackdrop.classList.remove("open");
    document.body.style.overflow = "";
  }

  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener("click", function () {
      mobileDrawer.classList.add("open");
      if (drawerBackdrop) drawerBackdrop.classList.add("open");
      document.body.style.overflow = "hidden";
    });
  }
  if (drawerClose) drawerClose.addEventListener("click", closeAllDrawers);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeAllDrawers);

  /* 2. Header Live Search Dropdown */
  var headerInput = document.getElementById("headerSearchInput");
  var searchDropdown = document.getElementById("searchDropdown");
  var headerForm = document.getElementById("headerSearchForm");

  if (headerInput && searchDropdown) {
    headerInput.addEventListener("focus", function () { getCatalog(); });
    headerInput.addEventListener("input", function () {
      var q = headerInput.value.trim().toLowerCase();
      if (!q) {
        searchDropdown.classList.remove("open");
        searchDropdown.innerHTML = "";
        return;
      }
      getCatalog().then(function (items) {
        var hits = items.filter(function (p) {
          return (p.title + " " + p.brand + " " + p.sku + " " + p.catName).toLowerCase().indexOf(q) !== -1;
        });
        if (!hits.length) {
          searchDropdown.innerHTML = '<div class="search-empty">No products matching "' + esc(headerInput.value.trim()) + '"</div>';
        } else {
          var html = hits.slice(0, 6).map(function (p) {
            return '<a class="search-hit" href="/products/' + esc(p.slug) + '">' +
              '<img src="/' + esc(p.img) + '" alt="">' +
              '<div class="search-hit-body">' +
              '<div class="search-hit-title">' + esc(p.title) + '</div>' +
              '<div class="search-hit-meta"><span>' + esc(p.brand) + '</span><span class="search-hit-price">' + fmtPrice(p.price) + '</span></div>' +
              '</div></a>';
          }).join("");
          html += '<a class="search-all-link" href="/shop?q=' + encodeURIComponent(headerInput.value.trim()) + '">View all ' + hits.length + ' result' + (hits.length === 1 ? '' : 's') + ' &rarr;</a>';
          searchDropdown.innerHTML = html;
        }
        searchDropdown.classList.add("open");
      });
    });

    document.addEventListener("click", function (ev) {
      if (!searchDropdown.contains(ev.target) && ev.target !== headerInput) {
        searchDropdown.classList.remove("open");
      }
    });

    if (headerForm) {
      headerForm.addEventListener("submit", function (ev) {
        var q = headerInput.value.trim();
        if (!q) { ev.preventDefault(); window.location.href = "/shop"; }
      });
    }
  }

  /* 3. Shop Catalog Interactive Filters & Sorting */
  var shopRoot = document.getElementById("shopApp");
  if (shopRoot) {
    var gridEl = document.getElementById("shopGrid");
    var countEl = document.getElementById("shopCount");
    var chipsEl = document.getElementById("activeChips");
    var searchEl = document.getElementById("shopSearch");
    var sortEl = document.getElementById("shopSort");
    var clearBtn = document.getElementById("filterClearBtn");
    var mobileFilterBtn = document.getElementById("mobileFilterBtn");
    var filterSidebar = document.getElementById("filterSidebar");
    var filterCloseMobile = document.getElementById("filterCloseMobile");
    var defaultCat = shopRoot.getAttribute("data-default-cat") || "";

    if (mobileFilterBtn && filterSidebar) {
      mobileFilterBtn.addEventListener("click", function () {
        filterSidebar.classList.add("open");
        if (drawerBackdrop) drawerBackdrop.classList.add("open");
        document.body.style.overflow = "hidden";
      });
    }
    if (filterCloseMobile) filterCloseMobile.addEventListener("click", closeAllDrawers);

    var PRICE_BUCKETS = {
      "under-50": { label: "Under $50", test: function (p) { return p.price < 50; } },
      "50-150":   { label: "$50 – $150", test: function (p) { return p.price >= 50 && p.price < 150; } },
      "150-300":  { label: "$150 – $300", test: function (p) { return p.price >= 150 && p.price < 300; } },
      "300-plus": { label: "$300+", test: function (p) { return p.price >= 300; } }
    };

    var params = new URLSearchParams(window.location.search);
    var state = {
      cats: new Set(),
      brands: new Set(),
      prices: new Set(),
      q: params.get("q") || "",
      sort: params.get("sort") || "featured"
    };

    var urlCat = params.get("category") || defaultCat;
    if (urlCat) {
      urlCat.split(",").forEach(function (c) { if (c) state.cats.add(c); });
    }
    if (params.get("brand")) {
      params.get("brand").split(",").forEach(function (b) { if (b) state.brands.add(b); });
    }
    if (params.get("price")) {
      params.get("price").split(",").forEach(function (pr) { if (pr) state.prices.add(pr); });
    }

    if (searchEl) searchEl.value = state.q;
    if (sortEl) sortEl.value = state.sort;

    function syncCheckboxes() {
      document.querySelectorAll('input[name="cat"]').forEach(function (cb) {
        cb.checked = state.cats.has(cb.value);
      });
      document.querySelectorAll('input[name="brand"]').forEach(function (cb) {
        cb.checked = state.brands.has(cb.value);
      });
      document.querySelectorAll('input[name="price"]').forEach(function (cb) {
        cb.checked = state.prices.has(cb.value);
      });
    }

    getCatalog().then(function (allItems) {
      function renderShop() {
        var q = state.q.trim().toLowerCase();
        var filtered = allItems.filter(function (p) {
          if (state.cats.size && !state.cats.has(p.cat)) return false;
          if (state.brands.size && !state.brands.has(p.brand)) return false;
          if (state.prices.size) {
            var okPrice = false;
            state.prices.forEach(function (k) {
              if (PRICE_BUCKETS[k] && PRICE_BUCKETS[k].test(p)) okPrice = true;
            });
            if (!okPrice) return false;
          }
          if (q && (p.title + " " + p.brand + " " + p.sku + " " + p.catName).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });

        var sorted = filtered.slice();
        if (state.sort === "price-asc") sorted.sort(function (a, b) { return a.price - b.price; });
        else if (state.sort === "price-desc") sorted.sort(function (a, b) { return b.price - a.price; });
        else if (state.sort === "name-asc") sorted.sort(function (a, b) { return a.title.localeCompare(b.title); });

        if (countEl) {
          countEl.textContent = "Showing " + sorted.length + " of " + allItems.length + " products";
        }

        if (!sorted.length) {
          gridEl.innerHTML = '<li style="grid-column:1/-1"><div class="empty-state"><h3>No matching products</h3><p>Try clearing one of your filters or searching with a different keyword.</p><button type="button" class="btn btn-secondary" id="emptyResetBtn">Clear all filters</button></div></li>';
          var eb = document.getElementById("emptyResetBtn");
          if (eb) eb.addEventListener("click", resetAll);
        } else {
          gridEl.innerHTML = sorted.map(function (p) {
            return '<li class="pcard">' +
              '<a class="pcard-media" href="/products/' + esc(p.slug) + '"><img src="/' + esc(p.img) + '" alt="' + esc(p.title) + '" loading="lazy"></a>' +
              '<div class="pcard-body">' +
              '<p class="pcard-eyebrow"><span>' + esc(p.brand) + '</span><span>' + esc(p.sku) + '</span></p>' +
              '<h3 class="pcard-title"><a href="/products/' + esc(p.slug) + '">' + esc(p.title) + '</a></h3>' +
              '<div class="pcard-foot"><span class="pcard-price">' + fmtPrice(p.price) + '</span><span class="pcard-ship">Free US Shipping</span></div>' +
              '</div></li>';
          }).join("");
        }

        // Chips
        var chips = [];
        state.cats.forEach(function (c) {
          var label = c === "diecast" ? "Diecast Collectibles" : c === "tools" ? "Carbide Burrs" : "Home Security";
          chips.push({ type: "cat", value: c, label: label });
        });
        state.brands.forEach(function (b) { chips.push({ type: "brand", value: b, label: b }); });
        state.prices.forEach(function (pr) {
          if (PRICE_BUCKETS[pr]) chips.push({ type: "price", value: pr, label: PRICE_BUCKETS[pr].label });
        });
        if (state.q.trim()) chips.push({ type: "q", value: "", label: 'Search: "' + state.q.trim() + '"' });

        if (chipsEl) {
          chipsEl.innerHTML = chips.map(function (ch) {
            return '<span class="chip">' + esc(ch.label) + '<button type="button" aria-label="Remove filter" data-type="' + ch.type + '" data-val="' + esc(ch.value) + '">&times;</button></span>';
          }).join("");
          chipsEl.querySelectorAll("button").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var t = btn.getAttribute("data-type");
              var v = btn.getAttribute("data-val");
              if (t === "cat") state.cats.delete(v);
              else if (t === "brand") state.brands.delete(v);
              else if (t === "price") state.prices.delete(v);
              else if (t === "q") { state.q = ""; if (searchEl) searchEl.value = ""; }
              syncCheckboxes();
              renderShop();
            });
          });
        }

        if (clearBtn) {
          clearBtn.classList.toggle("visible", chips.length > 0);
        }
      }

      function resetAll() {
        state.cats.clear();
        state.brands.clear();
        state.prices.clear();
        state.q = "";
        state.sort = "featured";
        if (searchEl) searchEl.value = "";
        if (sortEl) sortEl.value = "featured";
        syncCheckboxes();
        renderShop();
      }

      document.querySelectorAll('input[name="cat"]').forEach(function (cb) {
        cb.addEventListener("change", function () {
          if (cb.checked) state.cats.add(cb.value); else state.cats.delete(cb.value);
          renderShop();
        });
      });
      document.querySelectorAll('input[name="brand"]').forEach(function (cb) {
        cb.addEventListener("change", function () {
          if (cb.checked) state.brands.add(cb.value); else state.brands.delete(cb.value);
          renderShop();
        });
      });
      document.querySelectorAll('input[name="price"]').forEach(function (cb) {
        cb.addEventListener("change", function () {
          if (cb.checked) state.prices.add(cb.value); else state.prices.delete(cb.value);
          renderShop();
        });
      });
      if (searchEl) {
        searchEl.addEventListener("input", function () {
          state.q = searchEl.value;
          renderShop();
        });
      }
      if (sortEl) {
        sortEl.addEventListener("change", function () {
          state.sort = sortEl.value;
          renderShop();
        });
      }
      if (clearBtn) clearBtn.addEventListener("click", resetAll);

      syncCheckboxes();
      renderShop();
    });
  }

  /* 4. PDP Gallery & Click-to-Zoom Lightbox */
  var mainImg = document.getElementById("pdpMainImg");
  var mainFrame = document.getElementById("pdpMainFrame");
  var thumbBtns = Array.prototype.slice.call(document.querySelectorAll(".pdp-thumbs button"));
  var lightbox = document.getElementById("pdpLightbox");
  var lightboxImg = document.getElementById("lightboxImg");
  var currentIdx = 0;

  if (mainImg && thumbBtns.length) {
    var sources = thumbBtns.map(function (b) { return b.getAttribute("data-src"); });
    function selectIdx(idx) {
      currentIdx = (idx + sources.length) % sources.length;
      mainImg.src = sources[currentIdx];
      if (lightboxImg) lightboxImg.src = sources[currentIdx];
      thumbBtns.forEach(function (b, i) { b.classList.toggle("active", i === currentIdx); });
    }
    thumbBtns.forEach(function (b, i) {
      b.addEventListener("click", function () { selectIdx(i); });
    });
    if (mainFrame && lightbox && lightboxImg) {
      mainFrame.addEventListener("click", function () {
        lightboxImg.src = sources[currentIdx];
        lightbox.classList.add("open");
        document.body.style.overflow = "hidden";
      });
      var lbClose = document.getElementById("lightboxClose");
      var lbPrev = document.getElementById("lightboxPrev");
      var lbNext = document.getElementById("lightboxNext");
      function closeLb() {
        lightbox.classList.remove("open");
        document.body.style.overflow = "";
      }
      if (lbClose) lbClose.addEventListener("click", closeLb);
      if (lbPrev) lbPrev.addEventListener("click", function (e) { e.stopPropagation(); selectIdx(currentIdx - 1); });
      if (lbNext) lbNext.addEventListener("click", function (e) { e.stopPropagation(); selectIdx(currentIdx + 1); });
      lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLb(); });
      document.addEventListener("keydown", function (e) {
        if (!lightbox.classList.contains("open")) return;
        if (e.key === "Escape") closeLb();
        else if (e.key === "ArrowLeft") selectIdx(currentIdx - 1);
        else if (e.key === "ArrowRight") selectIdx(currentIdx + 1);
      });
    }
  } else if (mainImg && mainFrame && lightbox && lightboxImg) {
    mainFrame.addEventListener("click", function () {
      lightboxImg.src = mainImg.src;
      lightbox.classList.add("open");
      document.body.style.overflow = "hidden";
    });
    var lbCloseSingle = document.getElementById("lightboxClose");
    if (lbCloseSingle) lbCloseSingle.addEventListener("click", function () {
      lightbox.classList.remove("open");
      document.body.style.overflow = "";
    });
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) { lightbox.classList.remove("open"); document.body.style.overflow = ""; }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAllDrawers();
  });
})();
