# CalmWeb AI 3.5.1 (Chrome extension)

A calmer, more focused web for learning. Made for neurodivergent people.

**It does not work in LockDown Browser.** LockDown Browser blocks extra tools during a test. If you need reading help on a test, ask your teacher about accommodations.

## Install (no Python needed)
1. Extract the ZIP (right-click > Extract All).
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. If an older CalmWeb AI is listed, click **Remove** on it first.
4. Click **Load unpacked** and pick the extracted folder (the one with `manifest.json` directly inside).
5. Pin CalmWeb AI from the puzzle-piece menu. No pin there? Click the three dots next to it, then **Pin to toolbar**. Refresh any tabs that were already open.

## What it does
- **Block pop-ups:** stops pop-up/pop-under windows, sign-up, cookie and "special offer" overlays, sticky promo bars and "allow notifications" prompts. Gives scrolling back to the page.
- **Remove distractions:** hides ads and video ads (and blocks about 80 ad networks), sponsored boxes and "you might also like" link farms.
- **Never hide learning tools:** quizzes, lesson videos, labs, diagrams and the main article are always kept.
- **Reading comfort:** dyslexia-friendly font, text size, line spacing, reading mask, 11 page colors, light and dark.
- **AI summary:** an overview and key points from the article text only (menus, sidebars, info boxes and references are skipped). Brief, Balanced or Detailed. "Show in page" jumps to where each point came from.
- **Select to simplify:** select text and a small "Simplify / Read" button appears. Simplify shows it in plain language with a built-in school glossary. Also in the right-click menu.
- **Read aloud:** hear the summary, the plain-language card, or any selected text (uses Chrome's built-in voice, works offline).
- **Pause on a site:** leave one website alone; CalmWeb remembers it.
- **View original page:** turns CalmWeb off on the current tab until you press "Calm this page" again.

## Keyboard shortcuts
- **Alt+Shift+W** open CalmWeb
- **Alt+Shift+C** calm / un-calm this page
- **Alt+Shift+R** read selected text aloud
Change them at `chrome://extensions/shortcuts`.

## What's new in 3.5
- 7 more page colors: lemon, peach, rose, lavender, gray, forest and night. That makes 11. The name of the color you picked is now shown.
- Page color moved up, so you can see every color without scrolling.
- Fixed: links lost their color when a page color was on. Now they stand out again.

## What's new in 3.4.3
- Fixed: Simplify could cut off the first letter of a sentence, or show the wrong sentence when a word was used twice.
- Clearer privacy note on the welcome page.

## What's new in 3.4.2
- Fixed: windows a student has to answer could be hidden, such as "Submit your quiz?", "Join your class" or a verification code box. These are now always kept.
- Better at spotting promo bars at the top of a page, giveaways, gift cards and discount codes.

## What's new in 3.4.1
- Read aloud now only uses voices stored on your computer. Some Chrome voices work by sending text to a server, and CalmWeb no longer uses those.

## What's new in 3.4 (tested on real sites)
- Gmail: sponsored emails in Promotions are now hidden as a whole row. Before, half of each row was hidden and the rest was left broken.
- YouTube: ad tiles on the home page are hidden completely, not just their caption.
- A site's own video that floats in a corner while you scroll is hidden, and comes back in its place when you scroll back up.
- Empty sticky ad boxes and sticky "get our app" bars are removed.
- Fixed: on Wikipedia, some citation numbers could have been mistaken for ads.
- Fixed: a cookie pop-up that locks scrolling no longer makes CalmWeb think a news site is a web app.

## What's new in 3.3
- Fixed: in Gmail (and other web apps) CalmWeb could hide the whole email list when a sponsored email was in the inbox. Now only the sponsored email is hidden, and CalmWeb never touches the app's own panels, editors or dialogs.
- Fixed: video ads were not removed. CalmWeb now removes outstream and floating video ad players (Connatix, Primis, AnyClip, ex.co, Teads and others), stops their sound, and blocks 17 more video ad networks.
- New: on YouTube, ads inside the video are muted and skipped as soon as Skip appears; ads around the video are hidden. The lesson video itself is never hidden.
- Fixed: the "Advertisement" label (and empty space) left behind after an ad was removed. Labels like "Advertisement - Continue Reading Below", "Story continues below advertisement" and "Skip advertisement" now go too.
- On web apps like Gmail, the text size slider is turned off because it could push parts of the app off screen; use Chrome's zoom (Ctrl/Cmd +) there.

## What's new in 3.2
- New: read aloud, per-site pause, keyboard shortcuts, right-click menu, Simplify/Read button, welcome page.
- Fixed: sign-in boxes that load slowly after a click were sometimes hidden.
- Fixed: settings could be lost while dragging a slider (Chrome save limit).
- Fixed: "Related stories" boxes and in-article newsletter sign-ups now hidden.
- Fixed: blocked items no longer counted twice after turning CalmWeb off and on.

## The AI model
CalmWeb's pop-up detector is a machine-learning model trained on two public datasets:
- **SMS Spam Collection** (UCI; also on Kaggle as `uciml/sms-spam-collection-dataset` and Hugging Face as `ucirvine/sms_spam`): 5,574 messages labeled promotional (spam) or normal.
- **BBC News** (2,225 articles, Greene & Cunningham 2006; the articles behind Kaggle's `pariza/bbc-news-summary`): 4,000 article sentences used as examples of normal, learning-style text.

How it works: each piece of text becomes 3,000 word and word-pair features (TF-IDF), **truncated SVD
(dimensionality reduction) squeezes them into 200 dimensions**, and a logistic-regression classifier
decides whether the text is promotional. On 1,915 held-out text messages and news sentences: 98.0% accuracy,
94% of promotional texts caught (recall), 83% of its flags correct (precision).
`models/popup_model.json` holds the trained weights; the SVD and classifier are folded into one weight
per word so it runs fast in the browser (predictions verified identical to Python).
The model works together with CalmWeb's hand-written pop-up rules. Training code: the separate
CalmWeb_AI_training.zip.

## Privacy
Everything runs inside Chrome on your device. Page text is never stored or sent anywhere. Your settings, including the list of sites you paused, are saved by Chrome and may sync to your own Google account.

## How the summary works
CalmWeb finds the article's paragraphs, splits them into sentences, and scores each sentence by
how many of the article's most important words it contains and where it appears. It then picks
the best opening sentences for the overview and the strongest non-repeating sentences as key points.
This is an extractive summarizer: it chooses real sentences from the page rather than writing new ones.

## Files
- `manifest.json` - extension setup
- `background.js` - ad-network blocking rules, toolbar badge, shortcuts and right-click menu
- `rules/ad_rules.json` - ad networks that are blocked
- `content/` - code that runs on web pages (pop-up guard, AI model, blocker, reading tools, summarizer, simplifier)
- `models/popup_model.json` - the trained pop-up detector
- `popup/` - the CalmWeb window (HTML, CSS, JS)
- `welcome/` - the page that opens after install
