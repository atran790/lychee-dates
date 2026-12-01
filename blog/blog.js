// Blog reading analytics, on top of assets/analytics.js (page views, App Store taps and clicks come from there).
// Post pages have <body data-slug>: we record the post viewed, how far people read (25/50/75/100% of the post),
// which links they follow to other posts, and quiz answers. The index records which post people open and its position.
(function () {
  "use strict";
  function track(e, p, once) { if (window.lyTrack) window.lyTrack(e, p, once); }
  var slug = document.body.getAttribute("data-slug");

  if (slug) {
    track("blog_post_viewed", { slug: slug, keyword: document.body.getAttribute("data-keyword") || null }, true);
    var body = document.querySelector("article .body");
    var marks = [25, 50, 75, 100];
    var depth = function () {
      if (!body) return;
      var r = body.getBoundingClientRect();
      var seen = Math.min(1, Math.max(0, (window.innerHeight - r.top) / Math.max(1, r.height)));
      marks.forEach(function (m) { if (seen * 100 >= m) track("blog_read_depth", { slug: slug, depth: m }, "d" + m); });
    };
    window.addEventListener("scroll", depth, { passive: true });
    window.addEventListener("load", depth);
  } else {
    track("blog_index_viewed", {}, true);
  }

  // Quiz: add up the chosen answers and mark the matching result (all results stay readable without script).
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form.hasAttribute || !form.hasAttribute("data-quiz")) return;
    e.preventDefault();
    var total = 0;
    Array.prototype.forEach.call(form.querySelectorAll("input:checked"), function (i) { total += Number(i.value) || 0; });
    var mine = null;
    Array.prototype.forEach.call(document.querySelectorAll(".result"), function (r) {
      var hit = total >= Number(r.getAttribute("data-min")) && total <= Number(r.getAttribute("data-max"));
      r.classList.toggle("yours", hit);
      if (hit) mine = r;
    });
    if (mine) {
      mine.scrollIntoView({ behavior: "smooth", block: "center" });
      track("blog_quiz_completed", { slug: slug, score: total, result: (mine.querySelector("h3") || {}).textContent || null });
    }
  });

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="/blog/"]');
    if (!a) return;
    var to = (a.getAttribute("href") || "").split("/").pop();
    if (a.closest(".more")) track("blog_related_clicked", { from: slug, to: to });
    else if (a.closest(".body")) track("blog_inline_link_clicked", { from: slug, to: to });
    else if (a.closest(".posts")) {
      var all = Array.prototype.slice.call(document.querySelectorAll(".posts a"));
      track("blog_index_clicked", { to: to, position: all.indexOf(a) + 1 });
    }
  }, true);
})();
