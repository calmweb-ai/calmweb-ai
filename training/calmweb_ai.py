"""
CalmWeb AI in Python: the pop-up detector and the summarizer.

It uses the same trained model as the Chrome extension and needs nothing installed
except Python 3.9 or newer.

    python calmweb_ai.py score "Win a free gift card! Click here."
    python calmweb_ai.py summarize article.txt
    python calmweb_ai.py demo
"""
import argparse
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path

MODEL_PATH = Path(__file__).resolve().parent.parent / "extension" / "models" / "popup_model.json"

STOP_WORDS = set("""a about after all also an and any are as at be because been before being but by can could did do
does each few for from had has have he her his how i if in into is it its more most my no not of on one only or other
our out over she should so some such than that the their them then there these they this those through to too under
until up very was we were what when where which while who why will with would you your""".split())


# Boxes a student has to answer are always kept, whatever the score says. The extension has a longer list.
SCHOOL_BOX = re.compile(
    r"(submit|turn in|start|finish) (your |the |this )?(quiz|test|exam|assignment|homework|answers?)\b"
    r"|unanswered|unsaved|your (teacher|grade|score|class)|are you sure|verification code",
    re.IGNORECASE,
)


class PopupDetector:
    """Scores how much a piece of text sounds like a pop-up: 0 = normal, 1 = promotional."""

    def __init__(self, model_path=MODEL_PATH):
        model = json.loads(Path(model_path).read_text(encoding="utf-8"))
        self.word_number = {word: i for i, word in enumerate(model["terms"])}
        self.idf = model["idf"]
        self.weights = model["weights"]
        self.intercept = model["intercept"]

    def score(self, text):
        # 1. Split the text into words and word pairs, and count the ones the model knows.
        words = re.findall(r"\w{2,}", text.lower())
        pairs = [f"{first} {second}" for first, second in zip(words, words[1:])]
        counts = Counter(self.word_number[t] for t in words + pairs if t in self.word_number)
        if not counts:
            return 0.0

        # 2. TF-IDF: rare words count more than common ones.
        values = {i: (1 + math.log(n)) * self.idf[i] for i, n in counts.items()}
        length = math.sqrt(sum(v * v for v in values.values()))

        # 3. Multiply by the learned weights and squeeze the total into 0-1.
        total = self.intercept + sum(v / length * self.weights[i] for i, v in values.items())
        return 1 / (1 + math.exp(-total))

    def is_popup(self, text):
        """The final decision: sounds promotional, and isn't a school box."""
        return self.score(text) >= 0.5 and not SCHOOL_BOX.search(text)


def summarize(text, count=3):
    """Pick the sentences with the most important words, in the order they appear."""
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", " ".join(text.split())) if len(s.split()) >= 4]
    word_sets = [{w for w in re.findall(r"[^\W\d_]{3,}", s.lower()) if w not in STOP_WORDS} for s in sentences]
    how_common = Counter(w for words in word_sets for w in words)

    scores = []
    for place, words in enumerate(word_sets):
        score = sum(math.log(1 + how_common[w]) for w in words if how_common[w] > 1) / math.sqrt(len(words) + 4)
        scores.append(score + (0.3 if place == 0 else 0))  # the first sentence usually says the topic

    best = sorted(range(len(sentences)), key=lambda i: -scores[i])[:count]
    return [sentences[i] for i in sorted(best)]


DEMO = [
    "Congratulations! You've won a free gift card. Click here to claim.",
    "Limited time offer: try Premium free for 30 days.",
    "Plants use sunlight, water and carbon dioxide to make food.",
    "Submit your quiz? You have 2 unanswered questions.",
]


def show(detector, text):
    print(f"{detector.score(text):6.1%}  {'HIDE' if detector.is_popup(text) else 'keep'}  {text}")


def main():
    parser = argparse.ArgumentParser(description="CalmWeb AI in Python")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("score", help="score some text").add_argument("text")
    summary = commands.add_parser("summarize", help="summarize a text file")
    summary.add_argument("file")
    summary.add_argument("-n", type=int, default=3, help="how many sentences (default 3)")
    commands.add_parser("demo", help="try a few examples")
    args = parser.parse_args()

    if args.command == "summarize":
        try:
            text = Path(args.file).read_text(encoding="utf-8")
        except OSError as error:
            sys.exit(f"Could not open {args.file}: {error.strerror}")
        for sentence in summarize(text, args.n):
            print("-", sentence)
    elif args.command == "score":
        show(PopupDetector(), args.text)
    else:
        detector = PopupDetector()
        for text in DEMO:
            show(detector, text)


if __name__ == "__main__":
    main()
