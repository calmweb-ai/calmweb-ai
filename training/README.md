# CalmWeb AI - training and testing

The Python side of CalmWeb: the AI model, how it was trained, and how it was tested.

## Datasets
| Dataset | Where it's published | Used for |
|---|---|---|
| SMS Spam Collection (5,574 messages, 747 spam) | UCI; Kaggle `uciml/sms-spam-collection-dataset`; Hugging Face `ucirvine/sms_spam` | Promotional vs normal text (pop-up detector) |
| BBC News (2,225 articles, 5 topics) | Greene & Cunningham 2006; the articles behind Kaggle `pariza/bbc-news-summary` | Normal "learning" text for the pop-up detector, and testing the summarizer |

## Try the AI in Python
Nothing to install, just Python 3.9 or newer. Run these from this folder (on Windows, use `python`):

```
python3 calmweb_ai.py demo
python3 calmweb_ai.py score "Win a free gift card! Click here."
python3 calmweb_ai.py summarize article.txt
python3 test_calmweb_ai.py
```

`calmweb_ai.py` uses the same trained model as the extension. Its summarizer and school-box rule are shorter versions of the extension's.

## Train it yourself
```
pip3 install -r ../requirements.txt
python3 get_data.py
python3 train_popup_model.py
python3 evaluate_summarizer.py
python3 make_charts.py
```

## Files
1. `calmweb_ai.py` - the pop-up detector and a summarizer in plain Python. `test_calmweb_ai.py` checks it.
2. `get_data.py` - downloads both datasets into `data/` (copies hosted on GitHub).
3. `train_popup_model.py` - TF-IDF -> truncated SVD (dimensionality reduction) -> logistic regression.
   Picks the number of SVD dimensions by 5-fold cross-validation on training data, tests on held-out data,
   writes `models/popup_model.json`, `models/extension_model.json` (small copy for the extension) and `results/popup_metrics.json`.
4. `evaluate_summarizer.py` - compares summarizers on BBC articles (hide the journalist's opening
   summary sentence, pick 3 sentences from the rest, measure ROUGE recall). Includes an LSA (SVD) summarizer.
   Tunes on 80% of articles, reports on 20%. Writes `results/summary_metrics.json`.
5. `make_charts.py` - charts for slides in `charts/`.
6. `parity_test.mjs` - checks the extension's JavaScript model gives the same answers as Python (`node parity_test.mjs`).

Chrome extensions have to be written in JavaScript, so `extension/` is JavaScript and everything about the AI model is Python.

## Results
Pop-up detector (1,915 held-out test examples): accuracy 98.0%, precision 82.8%, recall 94.0%, F1 0.88.
Without dimensionality reduction (all 3,000 features): accuracy 99.1%, F1 0.94, but 3,000 learned weights instead of 200.
On 20 pop-up style sentences the team wrote as a check: 10/10 normal sentences kept, only 4/10 pop-ups caught,
because text messages and website pop-ups use different words. That's why the model runs together with rules.

Summarizer (443 held-out BBC articles, ROUGE-1 recall): random 34.1%, first 3 sentences 34.6%, LSA/SVD only 34.8%,
CalmWeb + LSA + news word weights 38.2%, CalmWeb summarizer 38.5% (kept).
