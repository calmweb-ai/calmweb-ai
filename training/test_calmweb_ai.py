"""Checks for the Python version of CalmWeb AI. Run: python test_calmweb_ai.py"""
import json
import unittest
from pathlib import Path

from calmweb_ai import PopupDetector, summarize

ROOT = Path(__file__).resolve().parent


class DetectorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.detector = PopupDetector()

    def test_same_answers_as_training(self):
        saved = json.loads((ROOT / "results" / "parity.json").read_text(encoding="utf-8"))
        for text, expected in zip(saved["text"], saved["proba"]):
            self.assertAlmostEqual(self.detector.score(text), expected, places=2, msg=text)

    def test_popup_and_school_text(self):
        self.assertTrue(self.detector.is_popup("Congratulations! You've won a free gift card. Click here to claim."))
        self.assertFalse(self.detector.is_popup("Submit your quiz? You have 2 unanswered questions."))

    def test_empty_or_unknown_text(self):
        for text in ("", "   ", "!!!", "zzqx"):
            self.assertEqual(self.detector.score(text), 0.0)


class SummaryTests(unittest.TestCase):
    TEXT = (
        "Volcanoes erupt when magma rises through cracks in the crust. My dog likes long walks at night. "
        "Magma is lighter than the rock around it, so the magma pushes up. "
        "Gas bubbles in the magma make volcanoes erupt with more force."
    )

    def test_picks_real_sentences_in_order(self):
        picked = summarize(self.TEXT, 3)
        self.assertEqual(len(picked), 3)
        self.assertNotIn("My dog likes long walks at night.", picked)
        places = [self.TEXT.index(sentence) for sentence in picked]
        self.assertEqual(places, sorted(places))

    def test_empty_text(self):
        self.assertEqual(summarize(""), [])


if __name__ == "__main__":
    unittest.main()
