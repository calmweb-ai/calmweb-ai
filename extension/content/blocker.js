// CalmWeb AI - distraction and pop-up blocker.
// Hides ads, sign-up / cookie / "special offer" overlays and sticky bars,
// then gives scrolling back to the page. Learning tools are never hidden.
(() => {
  const CW = globalThis.CalmWeb;
  const HIDDEN = "data-calmweb-hidden";

  // ---------- Ads and distracting widgets ----------
  const AD_SELECTORS = [
    "ins.adsbygoogle",
    '[id^="google_ads_iframe"]',
    'iframe[id^="google_ads"]',
    '[id^="div-gpt-ad"]',
    '[id^="gpt-ad"]',
    "[data-google-query-id]",
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[src*="amazon-adsystem.com"]',
    '[id^="taboola-"]',
    ".trc_related_container",
    ".OUTBRAIN",
    '[data-widget-id^="AR_"]',
    '[aria-label="Advertisement" i]',
    '[aria-label="Advertisements" i]',
    '[aria-label="Sponsored" i]',
    "[data-ad-slot]",
    "[data-ad-unit]",
    "[data-adunit]",
    "[data-ad-name]",
    "[data-ad]",
    '[data-testid*="ad-slot" i]',
    ".ad-slot",
    ".ad-container",
    ".ad-wrapper",
    ".ad-banner",
    ".ad-unit",
    ".adsbox",
    ".adbox",
    ".advertisement",
    ".advert",
    ".sponsored-content",
    ".sponsored-post",
    ".promoted-content",
    '[id^="dfp-ad"]',
    ".dfp-ad",
    ".htl-ad",
    // Outstream / floating video ad players
    ".cnx-player",
    '[class*="connatix" i]',
    'iframe[src*="connatix"]',
    "#primis_container_div",
    '[id^="primis"]',
    '[class*="primis" i]',
    "#ac-lre-player",
    ".ac-lre-player",
    '[class*="anyclip" i]',
    '[class*="exco-" i]',
    'iframe[src*="ex.co/"]',
    '[id^="aniBox"]',
    '[class*="aniview" i]',
    '[class*="vidazoo" i]',
    'iframe[src*="vidazoo"]',
    '[class*="teads" i]',
    '[class*="outstream" i]',
    '[id*="outstream" i]',
    '[class*="video-ad" i]',
    '[id*="video-ad" i]',
    '[class*="videoad" i]',
    ".jw-flag-ads-vpaid",
    // YouTube ads around the video (the video itself is handled below)
    "ytd-ad-slot-renderer",
    "ytd-in-feed-ad-layout-renderer",
    "ytd-promoted-sparkles-web-renderer",
    "ytd-promoted-video-renderer",
    "ytd-display-ad-renderer",
    "ytd-banner-promo-renderer",
    "ytd-statement-banner-renderer",
    "ytd-companion-slot-renderer",
    "ytd-action-companion-ad-renderer",
    "ytd-player-legacy-desktop-watch-ads-renderer",
    "ytd-rich-item-renderer:has(ytd-ad-slot-renderer)",
    'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"]',
    "#player-ads",
    "#masthead-ad",
    ".ytp-ad-overlay-container",
    ".calmweb-test-ad"
  ].join(",");

  // Only clearly marked ad units are removed inside web apps like Gmail.
  const APP_SAFE_SELECTORS = 'ins.adsbygoogle, [id^="google_ads_iframe"], iframe[id^="google_ads"], [id^="div-gpt-ad"], iframe[src*="doubleclick.net"], iframe[src*="googlesyndication.com"]';

  // Class or id names that mean "ad": ad-inline, top_ad, ArticleAd, AdSlot, advert-box, sponsored-card...
  const AD_TOKEN = /^(ads?|advert\w*|adslot|adunit|adbox|adbanner|dfp|mpu|leaderboard-ad|sponsored)$|(^|[-_])(ads?|advert\w*|adslot|adunit|dfp)([-_]|$)|[a-z]{3}Ads?(?=[A-Z][a-z]{2}|$)|^Ads?(?=[A-Z][a-z]{2})|^(adv|ad)\d+$/;
  const looksLikeAdName = (el) => {
    const names = `${el.id || ""} ${typeof el.className === "string" ? el.className : ""}`.split(/\s+/);
    return names.some((n) => n && n.length < 40 && AD_TOKEN.test(n) && !/^(add|address|admin|adapt|advance|advice|adverb|adventure|header|shadow|loading|reading|download|thread|upload|gradient|ads-free|ad-free|ad-?hoc|no-?ads?|ad-(showing|interrupting|created|playing|mode|muted|loaded|blocker))/i.test(n));
  };

  // Video ad hosts: their players are always ads.
  const VIDEO_AD_HOSTS = /(connatix|primis|anyclip|ex\.co|aniview|vidazoo|teads|springserve|spotx|minute-?media|playwire|jwpltx|adthrive|ezoic|stickyadstv|imasdk)/i;

  const AD_LABEL =
    /^(advertisement|advertisements|advertising|ad|ads|sponsored|sponsored (content|links?|stories|posts?)|promoted|paid (content|post|partner content)|ad feedback|report (this )?ad|ad ?choices|ads by google|skip advertisement|(advertisement|ad)[\s\-–—:·|]*(continue reading below|scroll to continue( with content)?|story continues below|article continues below)|(the )?(story|article|content|text) continues (below|after)( (this|the))? (advertisement|ad)|continue reading (below|after (the )?(ad|advertisement))|scroll to continue( with content)?|close ad)$/i;
  // Text left behind once the ad itself is gone.
  const LABEL_TEXT = new RegExp("\\b" + AD_LABEL.source.replace(/^\^\(/, "(").replace(/\)\$$/, ")") + "\\b", "gi");
  const leftoverText = (el) => (el.innerText || "").replace(LABEL_TEXT, "").replace(/[\s·|•\-–—:×✕]+/g, "");
  const RECOMMEND_HEADING =
    /^(you might also like|you may also like|recommended( for you| reading| stories)?|related (stories|articles|posts|content|videos)|more stories|more from|popular now|most read|most popular|around the web|promoted stories|sponsored stories|from our partners|more from our partners|trending now|don'?t miss)\b/i;

  const counted = new WeakSet();

  // Hidden videos keep playing sound unless they are stopped too.
  const silence = (el) => {
    const media = el.matches("video, audio") ? [el] : Array.from(el.querySelectorAll("video, audio"));
    for (const m of media) {
      try {
        if (!m.paused) m.setAttribute("data-calmweb-was-playing", "");
        m.pause();
        if (!m.muted) m.setAttribute("data-calmweb-was-unmuted", "");
        m.muted = true;
      } catch (_) { /* ignore */ }
    }
    const frames = el.matches("iframe") ? [el] : Array.from(el.querySelectorAll("iframe"));
    for (const f of frames) {
      const src = f.getAttribute("src") || "";
      if (src && src !== "about:blank" && !f.hasAttribute("data-calmweb-src")) {
        f.setAttribute("data-calmweb-src", src);
        f.setAttribute("src", "about:blank");
      }
    }
  };
  const unsilence = (root) => {
    const all = (sel) => (root.matches(sel) ? [root] : []).concat(Array.from(root.querySelectorAll(sel)));
    const el = { querySelectorAll: all };
    el.querySelectorAll("[data-calmweb-src]").forEach((f) => {
      f.setAttribute("src", f.getAttribute("data-calmweb-src"));
      f.removeAttribute("data-calmweb-src");
    });
    el.querySelectorAll("[data-calmweb-was-unmuted]").forEach((m) => { m.muted = false; m.removeAttribute("data-calmweb-was-unmuted"); });
    el.querySelectorAll("[data-calmweb-was-playing]").forEach((m) => { m.removeAttribute("data-calmweb-was-playing"); try { m.play().catch(() => {}); } catch (_) { /* ignore */ } });
  };

  const hide = (el, kind, quiet) => {
    if (!el || el.hasAttribute(HIDDEN) || el.hasAttribute("data-calmweb-ui")) return false;
    el.setAttribute(HIDDEN, kind);
    silence(el);
    if (!quiet && !counted.has(el)) {
      counted.add(el);
      CW.report(kind === "overlay" ? "overlay" : "ad");
    }
    if (kind === "ad") collapseLeftovers(el);
    return true;
  };

  const visibleMedia = (el) =>
    Array.from(el.querySelectorAll("img, video, iframe, canvas, svg, input, select, textarea, button")).some((m) => {
      if (m.closest(`[${HIDDEN}]`)) return false;
      const r = m.getBoundingClientRect();
      return r.width > 24 && r.height > 24;
    });

  const pseudoLabel = (el) => {
    for (const which of ["::before", "::after"]) {
      const c = getComputedStyle(el, which).content || "";
      if (/advert|sponsor|\bads?\b/i.test(c)) return true;
    }
    return false;
  };

  // After an ad is removed, also remove the box it sat in when all that is left
  // is an "Advertisement" label, a "Skip advertisement" link or empty space.
  const collapseLeftovers = (el) => {
    let child = el;
    let parent = el.parentElement;
    for (let i = 0; i < 4 && parent && parent !== document.body; i++) {
      if (parent.hasAttribute(HIDDEN)) return;
      if (CW.holdsMainContent(parent) || CW.isWorkspace(parent)) break;
      if (leftoverText(parent).length > 2 || visibleMedia(parent)) break;
      parent.setAttribute(HIDDEN, "ad");
      child = parent;
      parent = parent.parentElement;
    }
    // The label may sit right beside the ad instead of around it.
    for (const sib of [child.previousElementSibling, child.nextElementSibling, child.previousElementSibling?.previousElementSibling]) {
      if (!sib || sib.hasAttribute(HIDDEN) || sib.matches("script, style")) continue;
      const t = (sib.innerText || "").trim();
      if ((t && t.length < 70 && AD_LABEL.test(t)) || (!t && pseudoLabel(sib) && !visibleMedia(sib))) sib.setAttribute(HIDDEN, "ad");
    }
  };

  // Climb from a small "Advertisement" label to the box that holds the ad.
  // Stops at a list row (like one sponsored email) so lists and apps are never hidden.
  const ROW = 'tr, li, article, [role="row"], [role="listitem"], [role="article"], ytd-rich-item-renderer';
  const adBoxFor = (start) => {
    let best = null;
    let el = start;
    for (let i = 0; i < 5 && el && el !== document.body; i++) {
      if (el !== start && (CW.holdsMainContent(el) || CW.isWorkspace(el) || el.querySelector("h1") || el.querySelectorAll(ROW).length > 1)) break;
      if (leftoverText(el).length > 320) break;
      const r = el.getBoundingClientRect();
      if (el.matches(ROW)) {
        // One sponsored email or list item: hide the whole row, however wide.
        if (r.height > 0 && r.height < 400) best = el;
        break;
      }
      if (r.height > 0 && r.height < 700 && r.width < 1100) best = el;
      el = el.parentElement;
    }
    return best;
  };

  const scanAds = (root) => {
    if (!CW.adsActive() || !root || !root.querySelectorAll) return;

    const app = CW.isAppPage();
    const selectors = app ? APP_SAFE_SELECTORS : AD_SELECTORS;
    const found = root.matches && root.matches(selectors) ? [root] : [];
    found.push(...root.querySelectorAll(selectors));
    for (const el of found) {
      if (!CW.holdsMainContent(el) && !CW.isWorkspace(el)) hide(el, "ad");
    }

    // Boxes whose class or id names them as ads (ad-inline, ArticleAd, top_ad...).
    if (!app) {
      const named = [];
      if (root.matches && root.matches("[class], [id]")) named.push(root);
      const all = root.querySelectorAll("[class], [id]");
      for (let i = 0; i < all.length && i < 8000; i++) named.push(all[i]);
      for (const el of named) {
        if (el.hasAttribute(HIDDEN) || el.closest(`[${HIDDEN}]`) || /^(HTML|BODY|MAIN|ARTICLE|NAV|HEADER|P|A|SPAN|BUTTON|INPUT|LABEL|H1|H2|H3|H4|IMG|SVG|PATH|SCRIPT|STYLE|LINK|META|LI|UL|OL|TD|TR|TH|TABLE|TBODY|SUP|SUB|CITE|B|I|EM|STRONG|SECTION|FIGCAPTION)$/.test(el.tagName)) continue;
        if (!looksLikeAdName(el)) continue;
        if (CW.holdsMainContent(el) || CW.isWorkspace(el) || el.querySelector("h1, h2")) continue;
        if (leftoverText(el).length > 300) continue;
        const r = el.getBoundingClientRect();
        if (r.height > 1200) continue;
        if (Array.from(el.querySelectorAll("video")).some((v) => !CW.isAdLikeVideo(v))) continue; // a real video player
        if (Array.from(el.querySelectorAll("iframe")).some((f) => /(youtube|vimeo|khanacademy|phet|desmos|geogebra|docs\.google)/i.test(f.getAttribute("src") || ""))) continue;
        hide(el, "ad");
      }
    }

    // Small text labels like "Advertisement" or "Sponsored".
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    let count = 0;
    while ((node = walker.nextNode()) && count++ < 6000) {
      const value = node.nodeValue.trim();
      if (value.length < 2 || value.length > 70 || !AD_LABEL.test(value)) continue;
      const parent = node.parentElement;
      if (!parent || parent.closest(`[${HIDDEN}]`) || parent.closest('[contenteditable=""], [contenteditable="true"], textarea, [role="textbox"], h1, h2, h3')) continue;
      // Inside an article's own paragraphs only a label-only paragraph counts.
      const para = parent.closest("main p, article p, .mw-parser-output p");
      if (para && (para.innerText || "").trim() !== value) continue;
      const box = adBoxFor(para || parent);
      if (box && !CW.isProtected(box, { adLabelled: true })) hide(box, "ad");
    }

    if (app) return;

    // Newsletter and sign-up boxes placed in the middle of an article.
    for (const box of root.querySelectorAll('[class*="newsletter" i], [id*="newsletter" i], [class*="signup" i], [class*="sign-up" i], [class*="subscribe" i], [id*="subscribe" i]')) {
      if (box.closest(`[${HIDDEN}]`) || CW.holdsMainContent(box) || box.matches("p, a, button, input, span, nav, header")) continue;
      const email = box.querySelector('input[type="email"], input[placeholder*="mail" i], input[name*="mail" i]');
      if (email && box.getBoundingClientRect().height < 500 && (box.innerText || "").length < 600) hide(box, "ad");
    }

    // "You might also like" / "Around the web" link farms.
    for (const h of root.querySelectorAll("h2, h3, h4, h5, h6, [role='heading']")) {
      const t = (h.textContent || "").trim();
      if (t.length > 45 || !RECOMMEND_HEADING.test(t)) continue;
      const box =
        h.closest('aside, section, [class*="related" i], [class*="recommend" i], [id*="related" i], [id*="recommend" i]') ||
        (h.parentElement && h.parentElement.parentElement);
      if (box && !CW.holdsMainContent(box) && box.getBoundingClientRect().height < 1400) hide(box, "ad");
    }
  };

  // ---------- Overlay pop-ups and sticky bars ----------
  const POPUP_WORDS =
    /(subscribe|newsletter|sign ?up|join (now|free|us|today)|create (a |an )?(free )?account|log ?in to (continue|read)|cookie|consent|accept all|we value your privacy|\d+\s?% off|\bsale\b|discount|coupon|special offer|limited[- ]time|free trial|download (our|the) app|get (the|our) app|open in (the )?app|(download|get|install|using|use|try) (the |our )?([\w-]+ ){0,2}app\b|ad ?block|allow notifications|turn on notifications|advertisement|sponsored|don'?t miss|before you go|\bwait\b!?|unlock|go premium|upgrade now|shop now|you'?ve won|giveaway|gift card|sweepstakes|(enter|join) (the|our|this) contest|win a (free|brand[- ]new)|save \d+\s?%|(with|use) (promo )?code [a-z]*\d+|(rate|review) us\b|spin the wheel|deals? (end|ends|tonight|today)|\$\d+(\.\d\d)? (a|per) (week|month)|free shipping)/i;
  const STRONG_AD_WORDS =
    /(\d+\s?% off|\bsale\b|coupon|special offer|ad ?block|advertisement|sponsored|allow notifications|shop now|limited[- ]time)/i;

  // Clear promotions in a thin bar at the top. "Sign up" alone is left out: many real site headers have it.
  const TOP_BAR_PROMO =
    /(cookie|consent|newsletter|subscribe|download (our|the) app|get (the|our) app|% off|\bsale\b|ad ?block|don'?t miss|limited[- ]time|free trial|premium free|exclusive (deals?|offers?)|turn on notifications|allow notifications|enter your e-?mail|you'?ve won|giveaway|gift card|sweepstakes|(enter|join) (the|our|this) contest|win a (free|brand[- ]new)|special offer|coupon|promo code|before you go|save \d+\s?%|(with|use) (promo )?code [a-z]*\d+|(rate|review) us\b|spin the wheel|deals? (end|ends|tonight|today)|\$\d+(\.\d\d)? (a|per) (week|month)|free shipping)/i;

  const visibleArea = (r) => {
    const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return w > 0 && h > 0 ? (w * h) / (innerWidth * innerHeight) : 0;
  };

  const isDimmingLayer = (cs) => {
    const bg = cs.backgroundColor || "";
    const m = bg.match(/rgba?\(([^)]+)\)/);
    const alpha = m ? parseFloat(m[1].split(",")[3] ?? "1") : 0;
    return (alpha > 0.05 && alpha < 1) || (parseFloat(cs.opacity) < 1 && alpha > 0) || (cs.backdropFilter && cs.backdropFilter !== "none");
  };

  // Real pop-ups almost always have an "×", "Close" or "No thanks" button.
  const CLOSE_WORDS = /^(×|x|✕|✖|close|close this|no,? thanks|not now|maybe later|dismiss|skip|continue to site)$/i;
  const hasCloseButton = (el) =>
    Array.from(el.querySelectorAll('button, [role="button"], a, span, div')).slice(0, 80).some((c) => {
      const label = `${c.getAttribute("aria-label") || ""}`.trim();
      const text = (c.textContent || "").trim();
      return CLOSE_WORDS.test(text) || CLOSE_WORDS.test(label) || /(^|[-_ ])close([-_ ]|$)/i.test(c.getAttribute("class") || "");
    });

  let bodyTextLength = 0;
  const refreshBodyText = () => {
    bodyTextLength = document.body ? (document.body.innerText || "").length : 0;
  };

  const userOpenedOverlays = new WeakSet();
  const openedByUser = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      if (userOpenedOverlays.has(node)) return true;
    }
    return false;
  };

  // A small video floating in a corner that started by itself with no sound.
  const isFloatingVideoAd = (el, r, cover, sinceGesture) => {
    if (cover <= 0 || cover > 0.35 || sinceGesture < 5000) return false;
    const frames = Array.from(el.querySelectorAll("iframe"));
    if (frames.some((f) => VIDEO_AD_HOSTS.test(f.getAttribute("src") || ""))) return true;
    if (frames.length) return false; // YouTube, Vimeo and other embeds: could be the lesson
    const videos = el.matches("video") ? [el] : Array.from(el.querySelectorAll("video"));
    return videos.length > 0 && videos.every(CW.isAdLikeVideo) && (el.innerText || "").length < 200;
  };

  const checkOverlay = (el) => {
    if (!(el instanceof HTMLElement) || el.hasAttribute(HIDDEN) || el.hasAttribute("data-calmweb-ui")) return;
    if (openedByUser(el) || CW.isAppPage()) return;
    if (el === document.body || el === document.documentElement || el.closest(`[${HIDDEN}]`)) return;

    const cs = getComputedStyle(el);
    const isOpenDialog = el.tagName === "DIALOG" && el.open;
    if (cs.position !== "fixed" && cs.position !== "sticky" && !isOpenDialog) return;
    if (cs.display === "none" || cs.visibility === "hidden") return;

    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 24) return;
    const cover = visibleArea(r);
    if (cover <= 0) return;

    const text = (el.innerText || "").slice(0, 800);
    const ruleWords = POPUP_WORDS.test(text) || POPUP_WORDS.test(`${el.id} ${el.getAttribute("class") || ""}`);
    // Machine-learning model: probability that this text is promotional / pop-up style.
    const ai = CW.promoScore(text);
    const words = ruleWords || ai >= 0.5;
    const strong = STRONG_AD_WORDS.test(text) || ai >= 0.9;
    const links = el.querySelectorAll("a[href]").length;
    const isNavigation =
      el.matches('nav, header, [role="navigation"], [role="banner"], [role="toolbar"], [role="menu"]') ||
      !!el.querySelector('nav, [role="navigation"]') ||
      links > 8;
    // Something the student clicked can take a few seconds to load (a sign-in box, a menu).
    const sinceGesture = performance.now() - CW.lastGesture;
    const hasForm = !!el.querySelector('input[type="password"], input[type="email"], input[type="search"], select, textarea');
    const userOpened = sinceGesture < 1500 || (sinceGesture < 5000 && hasForm);
    const holdsPage = CW.holdsMainContent(el) || (bodyTextLength > 500 && text.length > bodyTextLength * 0.5);

    if (!holdsPage && cs.position === "fixed" && !isOpenDialog && isFloatingVideoAd(el, r, cover, sinceGesture) && !CW.isWorkspace(el)) {
      hide(el, "float");
      return;
    }
    if (holdsPage || CW.isProtected(el)) return;
    if (isNavigation && !/cookie|consent|subscribe|newsletter/i.test(text)) return;
    if (userOpened && !strong) {
      // The student clicked something that opened this: leave it alone from now on.
      userOpenedOverlays.add(el);
      return;
    }

    let reason = null;
    if (cs.position === "sticky") {
      if (strong && r.height < innerHeight * 0.4) reason = "sticky ad";
    } else if (cover > 0.5 && text.trim().length < 20 && isDimmingLayer(cs) && !el.querySelector("video, img, iframe, canvas")) {
      reason = "backdrop";
    } else if (r.top <= 4 && r.height < 140 && !isOpenDialog) {
      // Top bars are usually the site's header: only hide clear promos or cookie notices.
      if (TOP_BAR_PROMO.test(text)) reason = "bar";
    } else if (cover >= 0.015 && words) {
      reason = "popup";
    } else if (cover >= 0.35 && !isOpenDialog && (parseInt(cs.zIndex, 10) || 0) >= 10 && hasCloseButton(el)) {
      reason = "unrequested overlay";
    } else if (isOpenDialog && words) {
      reason = "dialog";
    } else if (words && r.height < innerHeight * 0.35 && r.width > innerWidth * 0.4 && (r.bottom >= innerHeight - 4 || r.top <= 4)) {
      reason = "bar";
    }
    if (!reason) return;

    if (isOpenDialog) {
      try { el.close(); } catch (_) { /* ignore */ }
    }
    const fresh = !counted.has(el);
    if (hide(el, "overlay") && fresh && !ruleWords && ai >= 0.5) CW.stats.aiCaught += 1;
    requestAnimationFrame(unlockScroll);
  };

  // Many pop-ups freeze the page underneath. Give scrolling back.
  const unlockScroll = () => {
    if (!document.body) return;
    const html = document.documentElement;
    const hcs = getComputedStyle(html);
    const bcs = getComputedStyle(document.body);
    const locked = /hidden|clip/.test(hcs.overflow + hcs.overflowY + bcs.overflow + bcs.overflowY);
    if (locked) html.classList.add("calmweb-unlock");
    if (bcs.position === "fixed") html.classList.add("calmweb-unlock-position");
    if (bcs.pointerEvents === "none") html.classList.add("calmweb-unlock-pointer");
  };

  const topLevelCandidates = () => {
    if (!document.body) return [];
    return Array.from(document.body.querySelectorAll(":scope > *, :scope > * > *, :scope > * > * > *, dialog[open]")).slice(0, 600);
  };

  const sweep = () => {
    restoreDocked();
    if (!CW.popupsActive()) return;
    refreshBodyText();
    topLevelCandidates().forEach(checkOverlay);
  };

  // ---------- Watching for new pop-ups ----------
  const queue = new Set();
  let timer = null;
  const flush = () => {
    timer = null;
    const items = Array.from(queue).slice(0, 400);
    queue.clear();
    if (!CW.active()) return;
    restoreDocked();
    refreshBodyText();
    for (const el of items) {
      if (!el.isConnected) continue;
      if (CW.adsActive()) scanAds(el);
      if (CW.popupsActive()) {
        checkOverlay(el);
        el.querySelectorAll(":scope > *, :scope > * > *").forEach((child, i) => i < 60 && checkOverlay(child));
      }
    }
  };
  const enqueue = (el) => {
    if (!(el instanceof HTMLElement) || el.hasAttribute("data-calmweb-ui")) return;
    queue.add(el);
    if (!timer) timer = setTimeout(flush, 150);
  };

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === "childList") m.addedNodes.forEach(enqueue);
      else enqueue(m.target);
    }
  });

  let scrollTimer = null;
  const onScroll = () => {
    if (scrollTimer) return;
    scrollTimer = setTimeout(() => {
      scrollTimer = null;
      sweep();
    }, 900);
  };

  // ---------- YouTube video ads ----------
  // The lesson video is never hidden: ads that play inside it are muted and skipped as soon as possible.
  let ytTimer = null;
  let ytAdCounted = false;
  const youTubeAds = () => {
    const player = document.querySelector(".html5-video-player");
    const video = player && player.querySelector("video");
    if (!player || !video) return;
    const adShowing = player.classList.contains("ad-showing") || player.classList.contains("ad-interrupting");
    if (adShowing && CW.adsActive()) {
      if (!video.hasAttribute("data-calmweb-ad-muted")) video.setAttribute("data-calmweb-ad-muted", video.muted ? "1" : "0");
      video.muted = true;
      const skip = player.querySelector(".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .videoAdUiSkipButton");
      if (skip && skip.getBoundingClientRect().width > 0) skip.click();
      if (!ytAdCounted) { ytAdCounted = true; CW.report("ad"); }
    } else if (video.hasAttribute("data-calmweb-ad-muted")) {
      if (video.getAttribute("data-calmweb-ad-muted") === "0") video.muted = false;
      video.removeAttribute("data-calmweb-ad-muted");
      ytAdCounted = false;
    }
  };

  CW.startBlocker = () => {
    if (/(^|\.)youtube\.com$/.test(location.hostname) && !ytTimer) ytTimer = setInterval(youTubeAds, 400);
    if (!document.body) return;
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "open", "hidden"]
    });
    addEventListener("scroll", onScroll, { passive: true });
    CW.applyBlocking();
    [800, 2000, 4000, 8000, 15000].forEach((ms) => setTimeout(() => CW.applyBlocking(true), ms));
  };

  CW.applyBlocking = (quiet) => {
    if (!document.body) return;
    if (CW.adsActive()) scanAds(document.body);
    else restore("ad");
    if (CW.popupsActive()) sweep();
    else if (!quiet) restore("overlay");
  };

  // A page's own video that floated in a corner comes back once it is back in its place.
  const restoreDocked = () => {
    document.querySelectorAll(`[${HIDDEN}="float"]`).forEach((el) => {
      if (getComputedStyle(el).position === "fixed") return;
      el.removeAttribute(HIDDEN);
      el.querySelectorAll("[data-calmweb-src]").forEach((f) => { f.setAttribute("src", f.getAttribute("data-calmweb-src")); f.removeAttribute("data-calmweb-src"); });
      el.querySelectorAll("[data-calmweb-was-playing], [data-calmweb-was-unmuted]").forEach((m) => { m.removeAttribute("data-calmweb-was-playing"); m.removeAttribute("data-calmweb-was-unmuted"); });
    });
  };

  const restore = (kind) => {
    document.querySelectorAll(kind === "ad" ? `[${HIDDEN}="ad"], [${HIDDEN}="float"]` : `[${HIDDEN}="${kind}"]`).forEach((el) => { el.removeAttribute(HIDDEN); unsilence(el); });
    if (kind === "overlay") {
      document.documentElement.classList.remove("calmweb-unlock", "calmweb-unlock-position", "calmweb-unlock-pointer");
    }
  };

  CW.restoreAll = () => {
    restore("ad");
    restore("overlay");
  };
})();
