# 자기소개 웹앱

![HTML5](https://img.shields.io/badge/Frontend-HTML5%20%7C%20CSS3%20%7C%20JavaScript-5030ba)
![AWS AppSync](https://img.shields.io/badge/Backend-AWS%20AppSync-232f3e)
![Amazon DynamoDB](https://img.shields.io/badge/Database-Amazon%20DynamoDB-4053d6)

## 1. 프로젝트 소개

자기소개와 프로젝트 경험을 한 페이지에서 보여주는 반응형 포트폴리오입니다. 몸짱토큰과 어셈블록의 참여 경험을 소개하고, 방문자가 로그인 없이 메시지를 남길 수 있도록 방명록을 연결했습니다.

## 2. 배포 사이트 URL

**[자기소개 웹앱 열기](https://dzzl836s5x596.cloudfront.net/)**

## 3. 주요 기능

- 메뉴에서 소개, 프로젝트, 연락처, 방명록으로 이동하며 현재 섹션을 확인할 수 있습니다.
- 프로젝트 카드의 상세 내용을 펼쳐 기여 내용, 기술, 관련 저장소를 확인할 수 있습니다.
- 방문자는 이름과 메시지를 등록하고, 한국 시간으로 표시된 방명록을 최신순으로 조회할 수 있습니다.
- 방명록은 최대 10건씩 표시하며, 다음 페이지가 있을 때 **더 보기**를 제공합니다.

## 4. 기술 스택

| 구분 | 기술 |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript, Fetch API |
| Backend | AWS AppSync, GraphQL, `APPSYNC_JS` 리졸버 |
| Database | Amazon DynamoDB |
| Infrastructure | Amazon S3, Amazon CloudFront, CloudFront OAC, AWS IAM |
| Development Tools | Git, GitHub, GitHub CLI, AWS CLI, Python 로컬 HTTP 서버 |

## 5. 시스템 아키텍처

정적 파일은 CloudFront가 S3에서 가져옵니다. 브라우저는 방명록 요청을 AppSync에 직접 보내고, AppSync 리졸버는 데이터 소스의 IAM 서비스 역할을 통해 DynamoDB를 사용합니다.

```mermaid
flowchart LR
    Browser["사용자 브라우저"]

    subgraph Static["정적 웹사이트 제공"]
        CDN["Amazon CloudFront"]
        S3["비공개 Amazon S3 버킷"]
        CDN -->|"OAC로 서명한 원본 요청"| S3
    end

    subgraph Guestbook["방명록 처리"]
        API["AWS AppSync · GraphQL"]
        Resolver["APPSYNC_JS 리졸버"]
        Role["AppSync 데이터 소스 IAM 서비스 역할"]
        DB["Amazon DynamoDB · Guestbook"]
        API --> Resolver
        Resolver --> Role
        Role -->|"PutItem · Query"| DB
    end

    Browser -->|"HTTPS · 정적 파일 요청"| CDN
    Browser -->|"HTTPS · GraphQL · API Key"| API
```

## 6. 프로젝트 디렉터리 구조

```text
.
├── .gitignore
├── README.md
├── index.html
├── assets/
│   └── icon.png
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── guestbook-api.js
│   └── guestbook-config.example.json
└── infra/
    ├── README.md
    ├── schema.graphql
    └── resolvers/
        ├── createGuestbookEntry.js
        └── listGuestbookEntries.js
```

실제 API 연결 설정인 `js/guestbook-config.local.json`과 디버깅 기록인 `DEBUG_LOG.md`는 로컬에서 관리합니다.

## 7. 방명록 기능 구현

| 항목 | 구현 |
| --- | --- |
| 등록 | GraphQL Mutation `createGuestbookEntry`에 이름과 메시지를 variables로 전달합니다. 서버에서 ID와 UTC 작성 시각을 생성하고 DynamoDB `PutItem`으로 저장합니다. |
| 입력값 검증 | 브라우저와 리졸버에서 양끝 공백을 제거한 뒤 이름 1~20자, 메시지 1~300자를 확인합니다. 빈 값과 공백만 입력한 값은 거부합니다. |
| PK·SK 설계 | 파티션 키 `pk`는 `GUESTBOOK`으로 고정하고, 정렬 키 `sk`에는 `createdAt#id`를 저장합니다. |
| 최신순 조회 | GraphQL Query `listGuestbookEntries`가 같은 파티션을 DynamoDB `Query`로 역순 조회합니다. 화면에는 작성 시각을 한국 시간으로 표시합니다. |
| 페이지네이션 | 한 번에 최대 10건을 조회합니다. **더 보기**가 직전 응답의 `nextToken`을 보내고 다음 결과를 기존 목록에 추가합니다. 토큰이 없으면 버튼을 숨깁니다. |

등록 처리 중에는 중복 제출을 막습니다. 등록에 성공하면 입력창을 비우고 목록을 다시 조회합니다. 등록에 실패하면 입력값을 유지합니다.

## 8. 보안 설계

- **정적 파일 접근** — S3 퍼블릭 액세스를 차단하고 CloudFront OAC가 서명한 요청으로 정적 파일을 제공합니다.
- **IAM 최소 권한** — AppSync 서비스 역할의 DynamoDB 권한은 방명록 테이블에 대한 `dynamodb:PutItem`과 `dynamodb:Query`로 한정합니다.
- **XSS 방지** — 작성자 이름과 메시지는 `textContent`로 렌더링합니다.
- **공개 API Key의 한계** — Git에서 키를 제외해도 브라우저에 전달되는 설정 파일과 요청 헤더에서는 키를 볼 수 있습니다. 방문자는 화면을 거치지 않고 허용된 API를 직접 호출할 수 있으며, 키 자체로 방문자 식별이나 스팸 방지를 할 수 없습니다. AWS IAM 자격 증명은 브라우저에 전달하지 않습니다.

## 9. 로컬 실행 방법

1. [예시 설정](js/guestbook-config.example.json)을 `js/guestbook-config.local.json`으로 복사하고 본인의 AppSync API Key를 입력합니다.
2. 프로젝트 루트에서 아래 명령을 실행한 뒤 브라우저에서 `http://127.0.0.1:8000/`을 엽니다.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

## 10. 개발 및 배포 결과

2026년 11월 29일, 기존 S3와 CloudFront 환경에 3주차 MVP를 재배포했습니다.

| 검증 항목 | 결과 |
| --- | --- |
| 정적 사이트 배포 | 정적 파일 6개를 업로드하고 CloudFront 캐시 무효화 완료를 확인했습니다. HTTPS에서 파일 모두 HTTP `200`과 예상 Content-Type을 반환했습니다. |
| 포트폴리오 화면 | 메뉴 이동과 프로젝트 상세 펼치기를 확인했습니다. Chrome의 320px 모바일 뷰포트에서 가로 넘침이 없었습니다. |
| 방명록 저장·조회 | 초기 조회, 등록 직후 갱신, 새로고침 후 재조회, 최신순 정렬을 실제 AppSync 연동으로 확인했습니다. |
| 페이지네이션 | 최초 10건이 **더 보기** 클릭 후 12건으로 늘었고 마지막 페이지에서 버튼이 숨겨졌습니다. |
| 입력·오류 처리 | 배포 사이트에서 공백과 길이 초과 입력이 차단됐습니다. 로컬 브라우저의 모의 응답으로 등록 실패 시 입력 유지, 조회 재시도, 사용자 입력의 텍스트 렌더링을 확인했습니다. |
| S3 접근 제어 | 퍼블릭 액세스 차단 옵션 4개가 활성화되어 있었으며, HTML과 설정 JSON에 대한 익명 S3 직접 요청은 HTTP `403`을 반환했습니다. |

## 11. 관련 문서

- [인프라 가이드](infra/README.md) — AppSync 스키마·리졸버 적용, API 테스트, AWS 재배포 절차
- [DEBUG_LOG.md](DEBUG_LOG.md) — 로컬 전용 디버깅 이력. GitHub에는 게시되지 않습니다.
