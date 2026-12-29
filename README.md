# CalmWeb AI

**Noise-canceling headphones for the web.** CalmWeb AI is a free Chrome extension made for neurodivergent people, such as students with ADHD, autism or dyslexia. It removes pop-ups, ads and clutter, then gives you calm reading tools and an AI summary. Everything runs on your own computer.

**Website: https://calmweb-ai.github.io**

## Download

**[Download the latest version (CalmWeb_AI_v3.5.1.zip)](https://github.com/calmweb-ai/calmweb-ai/raw/main/download/CalmWeb_AI_v3.5.1.zip)**

### Install (about a minute)

1. **Unzip it.** On a Mac, double-click the ZIP. On Windows, right-click it and choose **Extract All**.
2. In Chrome, go to `chrome://extensions` and turn on **Developer mode** (top right). Remove any older CalmWeb first.
3. Click **Load unpacked** and pick the **CalmWeb_AI_v3.5.1** folder (the one with `manifest.json` inside).
4. Pin CalmWeb from the puzzle-piece menu. No pin there? Click the three dots next to CalmWeb, then **Pin to toolbar**. A welcome page shows the basics.

Keep the folder where it is: if you move or delete it, Chrome turns CalmWeb off.

## What it does

- **Pop-up blocker:** stops pop-up windows, sign-up boxes, cookie banners, "special offer" overlays and notification prompts, then gives scrolling back.
- **Ads and video ads, gone:** hides ads, video ads that play by themselves, sponsored boxes and "you might also like" link farms, plus the empty "Advertisement" gaps they leave. Blocks 80+ ad and video-ad networks.
- **YouTube:** ads around the video are hidden; ads inside the video are muted and skipped as soon as Skip appears. The lesson video always stays.
- **Safe where you work:** in Gmail, Google Docs, Classroom and other web apps, only clearly marked ads (like a sponsored email) are removed.
- **Reading comfort:** easier-to-read font (add OpenDyslexic if you like it), bigger text, more line spacing, a reading mask and 11 page colors, light and dark.
- **AI summary:** an overview and key points from the article only, with "Show in page" to jump to each point.
- **Simplify and read aloud:** select hard text to see it in plain words with a school glossary, or hear it read out loud.
- **You stay in control:** pause CalmWeb on any site, or view the original page in one click.

### Keyboard shortcuts

| Shortcut | What it does |
|---|---|
| Alt+Shift+C | Calm or un-calm this page |
| Alt+Shift+R | Read selected text aloud |
| Alt+Shift+W | Open CalmWeb |

On a Mac, Alt is the Option (⌥) key. Change them at `chrome://extensions/shortcuts`.

## Where it does not work

**It does not work in LockDown Browser.** LockDown Browser blocks extra tools during a test. If you need reading help on a test, ask your teacher about accommodations.

## Privacy

The AI model ships inside the extension. Page text is never stored or sent anywhere: no accounts, no tracking, no server. Read aloud only uses voices stored on your computer. Your settings, including sites you paused, are saved by Chrome and may sync to your own Google account.

## How the AI works

A small pop-up detector runs right in the browser:

1. Text from a pop-up or overlay is turned into **3,000 TF-IDF features** (words and word pairs).
2. **Truncated SVD** (dimensionality reduction) keeps the 200 most useful directions.
3. **Logistic regression** scores how promotional the text sounds.
4. A high score plus CalmWeb's rules means the box is hidden.

Trained on 5,574 labeled messages from the SMS Spam Collection and 4,000 sentences from BBC News articles. On 1,915 held-out text messages and news sentences: **98.0% accuracy**, 94% recall, 83% precision. Website pop-ups are worded differently from text messages, so the score never works alone: it is combined with rules about layout, wording and known ad networks. In a small check of 20 pop-up style sentences the team wrote, the model alone kept 10 of 10 normal sentences and caught 4 of 10 pop-ups; the rules cover the rest of the job.

The summarizer picks real sentences from the page, so it doesn't invent facts. On 443 held-out BBC News articles, 3 picked sentences recover 38.5% of the words in the journalist's own opening summary sentence (ROUGE-1 recall), compared with 34.1% for random sentences.

![Dimensionality reduction chart](docs/1_dimensionality_reduction.png)

Training code, results and charts are in [`training/`](training/). The model card is in [`docs/CalmWeb_AI_Model_Card.pdf`](docs/CalmWeb_AI_Model_Card.pdf).

## Project layout

- `extension/` — the Chrome extension (Manifest V3)
- `training/` — the AI in Python: try it, train it, test it
- `docs/` — model card and website

## Team

CalmWeb started as a team project at the Mark Cuban Foundation AI Bootcamp, Computer Science track. Sreecharan Javalkar and Aasrith Jangala are taking it further.
