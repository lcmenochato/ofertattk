(function (w, d, t) {
  var PIXEL_ID = "DBBADTBC77U73JC3S8L0";
  w.TiktokAnalyticsObject = t;
  var ttq = w[t] = w[t] || [];
  ttq.methods = [
    "page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group",
    "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent",
  ];
  ttq.setAndDefer = function (tt, e) {
    tt[e] = function () {
      tt.push([e].concat(Array.prototype.slice.call(arguments, 0)));
    };
  };
  for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
  ttq.instance = function (id) {
    for (var e = ttq._i[id] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]);
    return e;
  };
  ttq.load = function (e, n) {
    var r = "https://analytics.tiktok.com/i18n/pixel/events.js";
    var o = n && n.partner;
    ttq._i = ttq._i || {};
    ttq._i[e] = [];
    ttq._i[e]._u = r;
    ttq._t = ttq._t || {};
    ttq._t[e] = +new Date;
    ttq._o = ttq._o || {};
    ttq._o[e] = n || {};
    n = d.createElement("script");
    n.type = "text/javascript";
    n.async = true;
    n.src = r + "?sdkid=" + e + "&lib=" + t;
    e = d.getElementsByTagName("script")[0];
    e.parentNode.insertBefore(n, e);
  };

  w.__ttqIdentify = function (email, phone) {
    try {
      if (!w.ttq) return;
      var payload = {};
      if (email) payload.email = String(email).trim().toLowerCase();
      var p = String(phone || "").replace(/\D/g, "");
      if (p.length === 11 || p.length === 10) p = "55" + p;
      if (p) payload.phone_number = "+" + p;
      if (payload.email || payload.phone_number) ttq.identify(payload);
    } catch (_) {}
  };

  w.__ttqTrack = function (eventName, props, eventId) {
    try {
      if (!w.ttq || typeof ttq.track !== "function") return;
      var p = Object.assign({ currency: "BRL" }, props || {});
      if (eventId) ttq.track(eventName, p, { event_id: String(eventId) });
      else ttq.track(eventName, p);
    } catch (_) {}
  };

  ttq.load(PIXEL_ID);
  ttq.page();
})(window, document, "ttq");
