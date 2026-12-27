"""
CalmWeb AI - download the two datasets into training/data/.

Run this once before training:
    python get_data.py

It saves:
    data/sms.tsv            5,574 text messages labeled spam or ham
    data/bbc/<topic>/*.txt  2,225 BBC News articles in 5 topics
"""
import io
import sys
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

DATA = Path(__file__).parent / "data"
SMS_URL = "https://raw.githubusercontent.com/justmarkham/pycon-2016-tutorial/master/data/sms.tsv"
BBC_URL = "https://codeload.github.com/suraj-deshmukh/BBC-Dataset-News-Classification/zip/refs/heads/master"
TOPICS = {"business", "entertainment", "politics", "sport", "tech"}


def download(url):
    print("Downloading", url)
    with urllib.request.urlopen(url, timeout=120) as response:
        return response.read()


def get_sms():
    path = DATA / "sms.tsv"
    if not path.exists():
        path.write_bytes(download(SMS_URL))
    lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
    print(f"Text messages: {len(lines):,}")


def get_bbc():
    folder = DATA / "bbc"
    if not any(folder.glob("*/*.txt")):
        with zipfile.ZipFile(io.BytesIO(download(BBC_URL))) as archive:
            for name in archive.namelist():
                parts = name.split("/")
                # Keep only <topic>/<number>.txt, and build the path ourselves.
                if len(parts) >= 2 and parts[-2] in TOPICS and parts[-1].endswith(".txt"):
                    target = folder / parts[-2] / parts[-1]
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(archive.read(name))
    print(f"BBC articles: {len(list(folder.glob('*/*.txt'))):,}")


if __name__ == "__main__":
    DATA.mkdir(exist_ok=True)
    try:
        get_sms()
        get_bbc()
    except urllib.error.URLError as error:
        sys.exit(f"Could not download the data: {error}\nCheck your internet connection and try again.")
    print("Done. Next: python train_popup_model.py")
