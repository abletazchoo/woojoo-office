# 🏢 후추 본부 · Woojoo Office

우주님의 하루를 챙기는 5개 파트 미니어처 오피스 대시보드.
마젠타 후추가 일하는 3D 아이소메트릭 방 위의 핀을 누르면 그 파트가 열립니다.

- 배포 주소: <https://abletazchoo.github.io/woojoo-office/>
- 아이폰: **사파리로 열기 → 공유 → 홈 화면에 추가** (전체 화면 웹앱으로 실행)

## 구조

```
index.html            화면 껍데기 (헤더·탭·본문 컨테이너)
style.css             크림 톤 디자인 (모바일 우선, max-width 480px)
app.js                data.json을 읽어 렌더링 · 해시 라우팅(#kids 등)
data.json             ★ 매일 갱신하는 데이터 (여기만 고치면 됩니다)
manifest.webmanifest  PWA 매니페스트 (홈 화면 추가용)
assets/office.jpg     후추 3D 아이소메트릭 오피스 (글자 없는 원본 일러스트)
assets/icon-180.png   애플 터치 아이콘 (후추 얼굴)
assets/icon-192/512   PWA 아이콘
```

## 매일 아침 갱신 방법

1. `data.json`만 수정한다.
2. `git add -A && git commit -m "chore: 12/01 아침 스냅샷" && git push`
3. 1~2분 뒤 배포 주소를 새로고침하면 반영 (탭을 닫았다 열면 바로 최신).

D-day 배지는 `date`(YYYY-MM-DD)에서 **브라우저가 그날 날짜로 자동 계산**합니다.
따라서 날짜만 바꿔 넣으면 `D-1`, `오늘`, `지남` 표시와 색(빨강/주황/베이지)이 알아서 맞습니다.

### data.json 필드

| 키 | 설명 |
|---|---|
| `app.title` / `app.subtitle` | 헤더 제목과 부제 |
| `app.snapshot` | 우측 상단 `SNAPSHOT · 11.29` 배지 (YYYY-MM-DD) |
| `app.updated` | 하단 갱신 시각 (ISO 8601) |
| `hero.title` | 히어로 문장. `<em>…</em>`는 노란 형광 밑줄 |
| `hero.chips[]` | `{tone:"ok\|hot\|warn", text}` 상태 알약 |
| `map.pins[]` | 오피스 맵 핀. `{part, emoji, label, x, y, edge:"c\|l\|r", alert:true\|false}` — x/y는 이미지 대비 %, `alert`는 빨간 점 |
| `week.items[]` | 홈 하단 이번 주 마감 `{date, label:"11/30 월", title, meta, tone}` |
| `parts[]` | 탭 5개. `{id, emoji, label, heading, sub, chips[], sections[]}` |
| `parts[].sections[]` | `{icon, title, meta, items[]}` |
| `items[]` | `{t, m, date, tag, tone}` — `date`가 있으면 D-day 배지가 `tag` 자리에 표시되고, 원래 `tag`는 설명 앞에 붙습니다 |

`tone`: `hot`(빨강) · `warn`(주황) · `ok`(초록) · `calm`(베이지). 지정하지 않으면 D-day로 자동.

### 파트(방) 늘리기

1. `parts`에 `{id:"new", emoji:"🌱", label:"…", heading:"…", sub:"…", sections:[…]}` 추가
2. `map.pins`에 같은 `id`로 핀 추가 (`x`,`y`만 맞추면 됨)
3. 탭바와 핀 이동은 자동으로 붙습니다. (홈은 `id:"office"`)

## 주의

공개 저장소입니다. **집 주소, 전화번호, 실명 전체 이름, 카드·계좌번호, 아이 학교·이름**은 넣지 않습니다.
아이는 `첫째(5학년)` / `둘째(2학년)`처럼만 적고, 외부 링크(설문 폼 URL 등)는 채팅 브리핑에서 확인합니다.
