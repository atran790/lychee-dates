// PostHog for withlychee.com: the same PostHog project as the app (Lychee, 772938), so website visits and the app
// funnel live in one place. Every page loads this with its name: <script src="assets/analytics.js" data-page="home"></script>
// - No cookies (localStorage only), Do Not Track respected, anonymous events. PostHog records the IP but we turn off
//   location lookup from it ($geoip_disable), as the privacy policy says (owner, 2026-12-01: keep IPs, reword the policy).
// - The agreement page doesn't load this at all (its URL carries the private signing token). As a second guard, any
//   signing token that still turns up (a referrer, a stored entry URL) is cut out of every property, however nested.
// - Pages call lyTrack("event", {props}); on localhost it only logs to the console unless the URL has ?ph=1.
(function () {
  "use strict";
  var me = document.currentScript;
  var page = (me && me.getAttribute("data-page")) || "other";
  var sensitive = page === "creators";
  var live = /(^|\.)withlychee\.com$/.test(location.hostname) || /[?&]ph=1\b/.test(location.search);

  // The signing link's token never leaves the browser in analytics
  function scrub(v, depth) {
    if (typeof v === "string") return v.replace(/([?&]t=)[0-9a-fA-F]{32}/g, "$1redacted");
    if (v && typeof v === "object" && (depth || 0) < 6) Object.keys(v).forEach(function (k) { v[k] = scrub(v[k], (depth || 0) + 1); });
    return v;
  }
  function scrubAll(obj) { return scrub(obj, 0); }

  var sent = {};
  window.lyTrack = function (event, props, once) {
    if (once) { if (sent[event + (once === true ? "" : ":" + once)]) return; sent[event + (once === true ? "" : ":" + once)] = 1; }
    var p = Object.assign({ page: page }, props || {});
    if (!live) { if (window.console) console.debug("[lyTrack]", event, p); return; }
    try { window.posthog.capture(event, p); } catch (e) { /* analytics never breaks the page */ }
  };
  if (!live) return;

  // PostHog's loader: a stub that queues calls until the library arrives
  !function (t, e) { var o, n, p, r; e.__SV || (window.posthog = e, e._i = [], e.init = function (i, s, a) { function g(t, e) { var o = e.split("."); 2 == o.length && (t = t[o[0]], e = o[1]), t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } } (p = t.createElement("script")).type = "text/javascript", p.crossOrigin = "anonymous", p.async = !0, p.src = s.api_host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js", (r = t.getElementsByTagName("script")[0]).parentNode.insertBefore(p, r); var u = e; for (void 0 !== a ? u = e[a] = [] : a = "posthog", u.people = u.people || [], u.toString = function (t) { var e = "posthog"; return "posthog" !== a && (e += "." + a), t || (e += " (stub)"), e }, u.people.toString = function () { return u.toString(1) + ".people (stub)" }, o = "init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags on onFeatureFlags onSessionId identify setPersonProperties group resetGroups reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException get_property getSessionProperty opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "), n = 0; n < o.length; n++)g(u, o[n]); e._i.push([i, s, a]) }, e.__SV = 1) }(document, window.posthog || []);

  window.posthog.init("phc_wwJV4U9wB5WXTH3vnfo7rTiSeomnV2KmQkAMLAtXqPJR", {
    api_host: "https://us.i.posthog.com",
    person_profiles: "identified_only",
    persistence: "localStorage",
    respect_dnt: true,
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: !sensitive,
    disable_session_recording: sensitive,
    session_recording: { maskAllInputs: true },
    before_send: function (ev) {
      if (ev && ev.properties) scrubAll(ev.properties);
      if (ev && ev.$set) scrubAll(ev.$set);
      if (ev && ev.$set_once) scrubAll(ev.$set_once);
      return ev;
    },
    loaded: function (ph) { ph.register({ site: "withlychee.com", page: page, $geoip_disable: true }); }
  });

  // Every App Store button, wherever it is: which one people tap
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    var w = a.closest("[data-where]"), where = w ? w.getAttribute("data-where") : "";
    if (/apps\.apple\.com\/(app|redeem)/.test(href)) window.lyTrack("app_store_clicked", { where: where || "unlabeled", text: (a.textContent || "").trim().slice(0, 40) });
    else if (a.hasAttribute("data-mail")) window.lyTrack("contact_clicked", { where: where || "unlabeled" });
  }, true);

  // How far people get: each section marked data-section, once per page view
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { window.lyTrack("section_viewed", { section: en.target.getAttribute("data-section") }, en.target.getAttribute("data-section")); io.unobserve(en.target); } });
    }, { threshold: 0.35 });
    var watch = function () { document.querySelectorAll("[data-section]").forEach(function (el) { io.observe(el); }); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();
  }
})();
