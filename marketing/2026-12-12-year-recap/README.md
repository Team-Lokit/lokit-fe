# 연말 결산 커플지도 (2026-12-12)

"1년 동안 데이트한 커플의 커플지도 엿보기." 실제 앱의 지도에서 1월부터 12월까지 전국 지도에 사진이 한 시·도씩 그려지는 모습을 보여주는 릴스·Shorts입니다 (약 18초). 마케팅 README의 "연말 리캡"에 해당합니다.

```bash
cd src
python3 render.py reels      # output/reel.mp4 + reel_cover.png
python3 render.py shorts     # output/shorts.mp4 (내용은 릴스와 같음)
python3 render.py shorts --at 0 5.5 12.5 16   # 미리보기 PNG (output/frames/)
```

## 구성

| 구간          | 화면                                                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------------------------------- |
| 0 – 2.2초     | 제목 "1년 동안 데이트한 커플의 / 커플지도 엿보기"(끝까지 고정) + 자막 "2026년 어떻게 보냈나 보자" + 사진이 없는 지도 |
| 2.2 – 14.2초  | 한 달에 1초씩 사진이 한 시·도씩 늘어남. 한 줄 자막은 지도 아래에서 3초마다 바뀜                                      |
| 14.2 – 17.2초 | 자막 "이게 다 1년 치 데이트"                                                                                         |
| 17.2 – 17.9초 | 첫 화면으로 돌아감 (마지막 프레임 = 첫 프레임)                                                                       |

- 재미 포인트는 "다른 커플은 1년을 어떻게 보냈나 엿보기"입니다. 그래서 폰 프레임 없이 지도를 화면 전체에 깔고, 자막은 지도를 보는 사람의 한마디로, 상자 없이 흰 글자에 검은 테두리만 두고 말하는 느낌의 글꼴(주아, `src/fonts/Jua-Regular.ttf`, SIL OFL)로 썼습니다 (`src/build.py`의 `CAPS`).
- 영상 안에는 앱 홍보 문구·버튼과 사진 출처를 넣지 않습니다. 둘 다 설명란·고정 댓글에 씁니다 (아래 "설명란").
- 틀은 유튜브에서 "커플지도"로 검색했을 때 나오는 쇼츠들(지도에 흔적·사진이 쌓이는 영상)을 참고했습니다: 큰 제목을 끝까지 고정하고, 지도 위 변화에 한 줄 자막을 붙이는 방식. 색과 글꼴은 로킷 것(어두운 바탕, 민트)을 그대로 씁니다.
- 배치는 두 채널에 같이 맞췄습니다. 제목 272~435px, 사진이 그려지는 범위 470~1360px, 자막 1362~1428px (유튜브는 위 240px·아래 1435px부터, 릴스 그리드는 270px 위가 가려짐).
- 달·장소 이름은 화면에 넣지 않습니다 (시선이 흩어져서 뺌). `steps.json`의 `month`·`label`은 기록용입니다. 읽을 문장은 한 줄 자막뿐이고 석 달에 하나, 3초씩 둡니다.
- 실제 커플의 기록이 아니라 예시로 구성한 지도입니다. 영상에서 "예시 화면" 표기를 뺐으므로 설명란에 반드시 적습니다.

## 설명란

```
1년 동안 데이트하고 찍은 사진을 커플지도에 올리면 이런 모습이 돼요.
사진만 올리면 그려지는 커플지도, 로킷 (앱스토어에서 '로킷 커플지도' 검색)

* 예시로 구성한 지도입니다.
* 사진: 위키미디어 공용 (CC0·퍼블릭 도메인) - Bernard Gagnon, Bgag, Ashy Minivet, lumoplank, Kokoloris
* 지도: © Mapbox © OpenStreetMap
```

릴스 캡션은 둘째 줄을 "사진만 올리면 그려지는 커플지도, 로킷 (프로필 링크 · iOS)"로 바꿉니다.

## 앱 지도 (`src/app/`)

지도는 그린 그림이 아니라 실제 앱의 지도입니다. 웹 앱을 목 데이터 모드로 띄운 뒤, 지도 조회(`/map/me`) 응답만 `src/steps.json`의 데이터로 바꿔 끼워서 0~12단계를 찍었습니다. 화면은 영상 크기(360x640pt, 3배 = 1080x1920)로 띄우고, 앱 UI(상단 바, 기록 수, 하단 탭)와 지도 출처 표기는 숨깁니다. 앱 코드는 바꾸지 않습니다.

1. `apps/web`에서 `NEXT_PUBLIC_ENABLE_MOCK=true pnpm next dev -p 3111`
2. `cd src/app && node capture.cjs` → `shots/00.png` ~ `12.png` (`node capture.cjs 4`처럼 한 단계만 찍을 수도 있음)

달·지역·사진을 바꾸려면 `src/steps.json`과 `src/photos/`를 고치고 다시 찍습니다. 지도 위치·줌은 `capture.cjs`의 `VIEW`입니다. `steps.json`의 `level`이 `sd`면 시·도, `sgg`면 시·군·구 단위입니다 (서울 구 단위로 찍으려면 `sgg`와 구 코드, 줌 9.7쯤).

앱 경계 데이터(`apps/web/public/geo/sido.json`)에는 전남이 "전남광주통합특별시"로 들어 있어 앱에서는 그렇게 표시됩니다. 영상에서는 `capture.cjs`의 `RENAME`으로 "전남광주"로 줄였습니다 (찍을 때 응답만 바꾸고 앱 파일은 그대로).

## 사진 출처

`src/photos/`의 사진은 모두 위키미디어 공용의 CC0 또는 퍼블릭 도메인 사진입니다 (표기 의무 없음). 정사각형으로 잘라 썼고, 각 시·도에서 찍힌 사진을 그 시·도에 배정했습니다.

| 달   | 시·도 | 파일             | 내용              | 작가 · 라이선스           | 원본                                                                                                      |
| ---- | ----- | ---------------- | ----------------- | ------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1월  | 강원  | 01-gangwon.jpg   | 속초 전경         | Bernard Gagnon · CC0      | [Commons](https://commons.wikimedia.org/wiki/File:View_of_Sokcho_01.jpg)                                  |
| 2월  | 서울  | 02-seoul.jpg     | 북촌 한옥마을     | Bgag · CC0                | [Commons](https://commons.wikimedia.org/wiki/File:Bukchon_Hanok_Village_03.jpg)                           |
| 3월  | 경기  | 03-gyeonggi.jpg  | 수원 화성         | Bernard Gagnon · CC0      | [Commons](https://commons.wikimedia.org/wiki/File:Hwaseong_Fortress_05.jpg)                               |
| 4월  | 충북  | 04-chungbuk.jpg  | 충주호            | Ashy Minivet · CC0        | [Commons](https://commons.wikimedia.org/wiki/File:Chungjuho_Lake.jpg)                                     |
| 5월  | 전남  | 05-jeonnam.jpg   | 보성 녹차밭       | lumoplank · CC0           | [Commons](https://commons.wikimedia.org/wiki/File:Boseong_-_Boseong3032.jpg)                              |
| 6월  | 전북  | 06-jeonbuk.jpg   | 전주 한옥마을     | Bernard Gagnon · CC0      | [Commons](https://commons.wikimedia.org/wiki/File:Jeonju_Hanok_Maeul_02.jpg)                              |
| 7월  | 충남  | 07-chungnam.jpg  | 공주 전경         | Bernard Gagnon · CC0      | [Commons](https://commons.wikimedia.org/wiki/File:View_of_Gongju_01.jpg)                                  |
| 8월  | 부산  | 08-busan.jpg     | 광안대교와 광안리 | lumoplank · CC0           | [Commons](https://commons.wikimedia.org/wiki/File:Gwangan_Bridge_and_Gwangalli_Beach_-_Gwangalli2721.jpg) |
| 9월  | 제주  | 09-jeju.jpg      | 성산일출봉        | Bernard Gagnon · CC0      | [Commons](https://commons.wikimedia.org/wiki/File:Seongsan_Ilchulbong_01.jpg)                             |
| 10월 | 경북  | 10-gyeongbuk.jpg | 안동 하회마을     | Bernard Gagnon · CC0      | [Commons](https://commons.wikimedia.org/wiki/File:Hahoe_Folk_Village_04.jpg)                              |
| 11월 | 경남  | 11-gyeongnam.jpg | 양산 통도사 연등  | Bernard Gagnon · CC0      | [Commons](https://commons.wikimedia.org/wiki/File:Paper_lanterns_at_Tongdosa_Temple_01.jpg)               |
| 12월 | 대전  | 12-daejeon.jpg   | 엑스포다리 야경   | Kokoloris · 퍼블릭 도메인 | [Commons](https://commons.wikimedia.org/wiki/File:Expo_Bridge_Daejeon_at_night.jpg)                       |
