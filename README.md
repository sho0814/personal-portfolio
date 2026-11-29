# 자기소개 웹앱

HTML5, CSS3, Vanilla JavaScript로 만든 반응형 원페이지 포트폴리오입니다. 설치와 빌드 없이 실행할 수 있습니다.

## 로컬 실행

1. `js/guestbook-config.example.json`을 `js/guestbook-config.local.json`으로 복사하고 `apiKey`에 AppSync API Key를 입력합니다. 로컬 설정은 Git에서 제외됩니다.
2. 프로젝트 폴더에서 아래 명령을 실행하고 브라우저에서 `http://127.0.0.1:8000/`을 엽니다. 방명록 설정을 HTTP로 읽으므로 파일을 직접 여는 대신 이 주소를 사용합니다. 서버는 터미널에서 `Ctrl+C`로 종료합니다.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

## 테스트

- 메뉴의 Home, 소개, 프로젝트, 연락처, 방명록을 각각 눌러 해당 섹션으로 이동하는지 확인합니다. 브라우저 뒤로 가기로 메뉴 표시가 돌아오는지도 확인합니다.
- 각 프로젝트의 ‘상세 보기’를 눌러 기간, 역할, 기술, 결과를 펼치고 다시 접습니다. 키보드에서는 Tab으로 이동하고 Enter로 열거나 닫을 수 있습니다.
- 방명록을 등록하고 입력창 초기화, 목록 갱신, 새로고침 후 기록 유지, 한국 시간 표시를 확인합니다.
- 글이 11개 이상이면 **더 보기**로 다음 페이지를 불러오고 마지막 페이지에서 버튼이 사라지는지 확인합니다.
- 공백으로만 작성하면 제출이 차단되는지 확인합니다. 네트워크를 끊어 저장 실패 시 입력이 유지되고 조회 실패 시 재시도가 가능한지 확인합니다.
- 브라우저 개발자 도구에서 폭을 320px로 줄여 메뉴, 프로젝트 카드, 방명록이 화면 안에 배치되는지 확인합니다.

## 방명록 API와 배포

브라우저에서 AppSync GraphQL 엔드포인트로 `fetch` POST 요청을 보냅니다. 입력과 페이지 토큰은 GraphQL variables로, AppSync API Key는 `x-api-key` 헤더로 전달합니다. 콘솔 설정과 스키마는 [인프라 안내](infra/README.md)를 참고합니다.

API Key를 Git에서 제외해도 브라우저의 네트워크 도구에서 설정 파일과 요청 헤더를 볼 수 있습니다. 키를 가진 방문자는 사이트 화면을 거치지 않고 공개 조회와 등록 API를 호출할 수 있습니다. 이 키는 방문자별 인증이나 스팸 방지를 제공하지 않으며 키가 만료되면 방명록이 작동하지 않습니다. IAM 액세스 키와 시크릿 키를 브라우저 설정에 넣지 않습니다.

배포할 때 `index.html`, `css/style.css`, `js/app.js`, `js/guestbook-api.js`, 별도로 준비한 `js/guestbook-config.local.json`, `assets/icon.png`를 기존 상대 경로에 맞춰 업로드합니다. 예시 설정과 `infra/`는 정적 사이트 실행에 필요하지 않습니다.

### AWS 재배포 절차

1. `portfolio` 프로필의 인증과 기본 리전 `ap-northeast-2`를 확인합니다. 아래 명령은 `aws`가 PATH에 있다고 가정합니다. Windows에서 경로를 직접 지정할 때는 `& 'C:/Program Files/Amazon/AWSCLIV2/aws.exe'`를 사용합니다.
2. 기존 버킷 `amzn-s3-personal-portfolio-383418747790-ap-northeast-2-an`에 위 6개 파일만 업로드합니다. 아래 예시처럼 각 파일의 상대 경로를 객체 키로 사용합니다. HTML, CSS, JavaScript, JSON, PNG에는 각각 `text/html; charset=utf-8`, `text/css; charset=utf-8`, `text/javascript; charset=utf-8`, `application/json`, `image/png`를 지정합니다. 설정 JSON에는 `Cache-Control: no-store`를 지정합니다.
3. 업로드가 모두 성공하면 기존 CloudFront 배포에서 `/*`를 무효화하고 완료까지 기다립니다. 배포 URL에서 정적 파일과 방명록 흐름을 확인합니다.

```powershell
aws s3api put-object --profile portfolio --region ap-northeast-2 --bucket amzn-s3-personal-portfolio-383418747790-ap-northeast-2-an --key index.html --body index.html --content-type 'text/html; charset=utf-8' --cache-control no-cache --expected-bucket-owner 383418747790

$invalidationId = aws cloudfront create-invalidation --profile portfolio --distribution-id E2MY3JQFQ8TRPC --paths '/*' --query 'Invalidation.Id' --output text
aws cloudfront wait invalidation-completed --profile portfolio --distribution-id E2MY3JQFQ8TRPC --id $invalidationId
```

### 3주차 배포 결과

2026-11-29에 프런트엔드 커밋 `16efbfba79f24949637d437aaf15cc3252a0b24f` 기준으로 6개 파일을 배포했습니다. CloudFront 캐시 무효화 `I2NUS4HCNLDYKPI31SQOYQA50X`가 완료됐습니다. [배포 사이트](https://dzzl836s5x596.cloudfront.net/)

CloudFront에서 6개 파일 모두 HTTP 200과 예상 Content-Type을 반환했습니다. 실제 방명록 등록, 등록 직후 목록 갱신, 새로고침 후 재조회, 최신순 정렬 및 더 보기(10건 → 12건)를 확인했습니다. 버킷의 Public Access Block 4개 항목이 활성화되어 있었고, S3의 HTML 및 설정 JSON에 대한 익명 직접 요청은 HTTP 403을 반환했습니다.

## 내용 수정

- `index.html`에서 이름, 소개, 프로젝트, 연락처를 수정할 수 있습니다. 이름을 바꾸면 브라우저 탭에 표시되는 제목도 함께 수정합니다.
- `css/style.css`에서 색상과 레이아웃을, `js/app.js`에서 메뉴의 선택 상태 표시를 수정할 수 있습니다.
- `assets/`에 파비콘 등 정적 이미지를 둡니다. 이미지를 추가할 때는 `index.html`에서 상대 경로로 연결합니다.
