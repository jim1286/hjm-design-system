---
"@hjmds/react": patch
"@hjmds/react-native": patch
---

하단형 `Menu`의 제목·보조 설명을 목록과 같은 카드 안 맨 위에 둔다. 닫기 버튼이 아래에 있으면(`dismissPlacement="footer"`, Web은 `none`도) 가림막 위에 그려져 밝은 테마에서 읽기 어려웠다. 불러오는 중·빈·오류 문구도 Web에서 같은 카드에 놓인다.

Native `Menu`의 `grouped`·`bottom` 제목·보조 설명이 닫기 자리와 관계없이 Web과 같은 모양이 된다. 가운데의 옅은 제목 대신 행 내용의 시작선에 맞춘 강조 제목과 한 줄 보조 설명이며, 제목 없이 `description`만 줘도 보인다.

Native `anchored` 메뉴의 `title`은 이제 보이지 않고 접근성 이름으로만 쓰인다(Web과 같음). `SearchScreen`의 정렬 메뉴도 그렇다.

Native 메뉴의 묶음 사이에 Web과 같은 구분선을 그린다. 항목이 없는 묶음은 이름과 선을 그리지 않는다.

Web에서 보이는 제목은 메뉴의 접근성 이름, 보조 설명은 접근성 설명이 된다.

Native Menu의 `sections` 항목도 `items`처럼 `textValue`를 생략할 수 있다(생략하면 `label`). 문서에는 선택값인데 `sections`로 주면 던졌다.

메뉴 묶음 사이 선의 폭을 항목 사이 선과 같게 했다. 8pt씩 짧아 더 큰 구분이 약해 보였다.

하단형 메뉴의 아래 닫기 버튼에 초점이 가면 초점 테두리가 위쪽만 보이던 것을 고쳤다(Web).
