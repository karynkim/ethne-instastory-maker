# ethne movement story maker

`index.html` 을 더블클릭해서 열면 됩니다. 설치나 서버가 필요 없습니다.

배경(검정·흰색·내 사진), 사진 톤, 글씨 색, 로고 색, 본문 위치, 구절을 바꾸고 1080×1920 PNG 로 저장합니다.

- 배치: “오늘의 묵상” 위치 고정 → 구절 → 장절(구절 길이에 따라 내려감), 로고는 아래 가운데. 좌표는 `app.js` 맨 위 상수
- 배경 기준: Figma `🌎 GRP 하와이 - ETHNE`, 섹션 `407:4916`
- 배경별 색 규칙: `app.js` 의 `RULES`
- `assets.js` 는 `python3 build-assets.py` 가 만듭니다. 로고·글꼴(`../ethne-logo`, `../ethne-fonts`)이나 `assets/` 를 바꾸면 다시 실행하세요.

## 배포

https://karynkim.github.io/ethne-instastory-maker/ (GitHub Pages, `main` 브랜치)
이 폴더에서 고친 뒤 commit · push 하면 반영됩니다.
