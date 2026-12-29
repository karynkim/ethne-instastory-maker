#!/usr/bin/env python3
"""로고·등고선·글꼴을 assets.js 하나로 묶습니다.

index.html 을 더블클릭(file://)으로 열어도 이미지 저장이 되도록,
캔버스에 그리는 파일은 모두 data URL 로 넣습니다. 원본 파일은 바꾸지 않습니다.
자산을 바꾼 뒤:  python3 build-assets.py
"""
import base64
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
A = HERE / "assets"
LOGO = ROOT / "ethne-logo" / "logo-vertical"

SVG, WOFF2 = "image/svg+xml", "font/woff2"

FILES = {
    # 제공된 로고 파일 그대로
    "logoWhite": (LOGO / "logo_vertical_white.svg", SVG),
    "logoBlack": (LOGO / "logo_vertical_black.svg", SVG),
    # 회색 세로 로고는 ethne-logo 에 없어 Figma 컴포넌트에서 내보낸 것
    "grayWave": (A / "logo-gray-wave.svg", SVG),
    "grayEthne": (A / "logo-gray-ethne.svg", SVG),
    "grayMovement": (A / "logo-gray-movement.svg", SVG),
    # 사진 스토리 아래쪽 물결 마크 (Figma)
    "waveWhite": (A / "wave-white.svg", SVG),
    "contoursBlackA": (A / "contours-black-a.svg", SVG),
    "contoursBlackB": (A / "contours-black-b.svg", SVG),
    "contoursWhiteA": (A / "contours-white-a.svg", SVG),
    "contoursWhiteB": (A / "contours-white-b.svg", SVG),
    "fontBold": (ROOT / "ethne-fonts" / "web" / "IBMPlexSansKR-Bold.woff2", WOFF2),
}


def data_url(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


assets = {key: data_url(*spec) for key, spec in FILES.items()}

# 검정 물결 마크는 같은 모양에 색만 --logo-black (Figma 의 검정 변형과 동일)
wave = (A / "wave-white.svg").read_text()
assert "#FCFBFA" in wave
assets["waveBlack"] = f"data:{SVG};base64," + base64.b64encode(
    wave.replace("#FCFBFA", "#0D0600").encode()
).decode()

(HERE / "assets.js").write_text(
    "// build-assets.py 가 만든 파일입니다. 직접 고치지 마세요.\n"
    "window.STORY_ASSETS = " + json.dumps(assets) + ";\n"
)
print("assets.js", (HERE / "assets.js").stat().st_size, "bytes")
