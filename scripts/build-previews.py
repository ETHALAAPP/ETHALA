"""Writes src/assets/previews.ts: a 20-pixel copy of each illustration, small
enough to travel inside the script. ProgressiveImage shows it, blurred, while
the picture itself is on its way. Run after adding or changing a picture:

    python3 scripts/build-previews.py      (needs Pillow)
"""
import base64
import io
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parent.parent / "src/assets/illustrations"
PICTURES = {
    "welcome": "welcome/welcome-woman-480.webp",
    "plaque": "welcome/ethala-plaque-309.webp",
    "owner": "journeys/owner-600.webp",
    "sitter": "journeys/sitter-600.webp",
    "animals": "home/animals-group.webp",
    "messages": "messages/messages-empty.webp",
    "received": "requests/requests-received.webp",
    "sent": "requests/requests-sent.webp",
    "validated": "requests/requests-validated.webp",
    "bed": "home/pet-bed.webp",
    "bowls": "home/pet-bowls.webp",
}


def preview(path: Path) -> str:
    picture = Image.open(path).convert("RGBA")
    picture.thumbnail((20, 20), Image.LANCZOS)
    out = io.BytesIO()
    picture.save(out, "WEBP", quality=40, method=6, alpha_quality=50)
    return "data:image/webp;base64," + base64.b64encode(out.getvalue()).decode()


lines = [f'  {name}: "{preview(ART / file)}",' for name, file in PICTURES.items()]
target = ART.parent / "previews.ts"
target.write_text(
    "/* Written by scripts/build-previews.py. Do not edit. */\nexport const PREVIEW = {\n" + "\n".join(lines) + "\n} as const;\n",
    encoding="utf-8",
)
print(f"{len(lines)} previews, {target.stat().st_size} bytes")
