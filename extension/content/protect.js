// CalmWeb AI - "Never hide learning tools".
// Decides whether an element holds something a student needs:
// an embedded lesson video, a quiz, a lab simulation or the main article.
(() => {
  const CW = globalThis.CalmWeb;

  const LEARNING_HOSTS =
    /(youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com|khanacademy\.org|phet\.colorado\.edu|desmos\.com|geogebra\.org|docs\.google\.com|forms\.gle|classroom\.google\.com|quizlet\.com|kahoot\.it|edpuzzle\.com|instructure\.com|canvas|schoology\.com|blackboard\.com|nearpod\.com|padlet\.com|brainpop\.com|ck12\.org|pbslearningmedia\.org|wolframalpha\.com|scratch\.mit\.edu|codepen\.io|replit\.com|wikipedia\.org|wikimedia\.org)/i;
  const LEARNING_WORDS =
    /(quiz|exercise|practice|problem|question|answer|lab\b|simulat|interactive|diagram|equation|worksheet|flashcard|lesson|assessment|assignment|lecture|tutorial)/i;
  const AD_WORDS = /(advert|sponsor|promo|\bads?\b|banner|outbrain|taboola|doubleclick|googlesyndication)/i;
  const MAIN_CONTENT = 'main, article, [role="main"], #content, #mw-content-text, .mw-parser-output, [itemprop="articleBody"]';

  // Windows a student has to answer: handing in work, unsaved work, timers, sign-out and "are you sure?".
  const TASK_WORDS =
    /((submit|turn in|hand in|finish|start|begin|end|resume|retake|leave) (your |this |the |my )?(\w+ )?(quiz|test|exam|assignment|homework|work|answers?|attempt|assessment|essay|project|lesson)\b|unanswered|unsaved|not (been )?saved|save (your |my )?(changes|work|draft|progress)|discard (changes|draft)|are you sure|(session|time) (is|has|will|limit|left|remaining|expire)|minutes? (left|remaining)|your (teacher|instructor|grade|score|class|answer)|you scored|log(ging)? out|sign(ing)? out|incorrect password|verification code)/i;
  const PROMO_WORDS = /(\d+\s?% off|\bsale\b|coupon|discount|special offer|limited[- ]time|shop now|newsletter|advertisement|sponsored|gift card|giveaway|go premium|free trial)/i;
  CW.isTaskWindow = (el) => {
    const text = (el.innerText || "").slice(0, 800);
    return TASK_WORDS.test(text) && !PROMO_WORDS.test(text);
  };

  const label = (el) => `${el.id || ""} ${el.getAttribute("class") || ""} ${el.getAttribute("aria-label") || ""}`;

  CW.holdsMainContent = (el) => {
    if (!(el instanceof Element)) return false;
    if (el === document.body || el === document.documentElement) return true;
    return el.matches(MAIN_CONTENT) || !!el.querySelector(MAIN_CONTENT);
  };

  // Web apps (Gmail, Docs, Classroom...) fill the whole window with their own panels and dialogs.
  // CalmWeb only removes clearly marked ads there and never touches the app's layout.
  const APP_HOSTS =
    /^(mail|calendar|drive|docs|sheets|slides|classroom|meet|chat|keep|contacts|jamboard)\.google\.com$|^(outlook\.(live|office|office365)\.com|teams\.(microsoft|live)\.com|app\.slack\.com|discord\.com|web\.whatsapp\.com|(www\.)?notion\.so|(www\.)?figma\.com|(www\.)?canva\.com|app\.schoology\.com|[\w-]+\.instructure\.com|onedrive\.live\.com|[\w-]+\.sharepoint\.com|(www\.)?office\.com)$/i;
  let appCache = null;
  CW.isAppPage = () => {
    if (APP_HOSTS.test(location.hostname)) return true;
    if (appCache !== null || !document.body) return !!appCache;
    const html = document.documentElement;
    const locked = /hidden|clip/.test(getComputedStyle(html).overflowY + getComputedStyle(document.body).overflowY);
    const appParts = document.querySelector('[role="application"]') ||
      (document.querySelector('[role="main"]') && document.querySelector('[role="grid"], [role="treegrid"], [role="listbox"], [role="tree"]'));
    const fits = Math.max(html.scrollHeight, document.body.scrollHeight) <= innerHeight + 4;
    // A pop-up can lock scrolling too, so the page must also fit in one window like an app does.
    const app = !!(appParts && fits && (locked || document.querySelector('[role="application"]')));
    if (document.readyState === "complete") appCache = app;
    return app;
  };

  // Things a student is typing in or working with are never hidden.
  CW.isWorkspace = (el) =>
    !!(el.matches('[contenteditable=""], [contenteditable="true"], textarea, [role="textbox"], [role="grid"], [role="treegrid"], [role="tree"], [role="navigation"], [role="tablist"], [role="main"], nav') ||
      el.querySelector('[contenteditable=""], [contenteditable="true"], textarea, [role="textbox"], [role="grid"], [role="treegrid"], [role="tree"], [role="navigation"], [role="tablist"], [role="main"], nav'));

  // A video that plays by itself with no sound is how video ads behave.
  CW.isAdLikeVideo = (v) => v.tagName === "VIDEO" && (v.muted || v.hasAttribute("muted")) && (v.autoplay || v.hasAttribute("autoplay") || !v.paused);

  CW.isProtected = (el, opts = {}) => {
    if (!(el instanceof Element)) return false;
    if (CW.holdsMainContent(el)) return true;
    if (CW.isWorkspace(el)) return true;
    if (CW.isTaskWindow(el)) return true;
    if (!CW.settings.protectLearning) return false;

    const iframes = el.matches("iframe") ? [el] : Array.from(el.querySelectorAll("iframe"));
    if (iframes.some((f) => LEARNING_HOSTS.test(f.getAttribute("src") || ""))) return true;

    const text = (el.innerText || "").slice(0, 800);
    const looksLikeAd = AD_WORDS.test(label(el));

    // Quizzes and practice questions: answer choices or input boxes plus learning words.
    const inputs = el.querySelectorAll('input[type="radio"], input[type="checkbox"], input[type="number"], textarea, [role="radio"], [role="radiogroup"]');
    if (inputs.length && (LEARNING_WORDS.test(text) || LEARNING_WORDS.test(label(el)))) return true;

    // Lesson videos, simulations and diagrams that aren't marked as ads.
    // Next to an "Advertisement" label, a silent self-playing video is the ad itself.
    const videos = Array.from(el.querySelectorAll("video"));
    const adVideosOnly = opts.adLabelled && videos.length > 0 && videos.every(CW.isAdLikeVideo) && !el.querySelector("canvas, math, .MathJax, .katex");
    if (!looksLikeAd && !adVideosOnly && el.querySelector("video, canvas, math, .MathJax, .katex")) return true;
    if (!looksLikeAd && LEARNING_WORDS.test(label(el))) return true;

    return false;
  };
})();
