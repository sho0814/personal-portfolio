# 방명록 AppSync 설정

`schema.graphql`은 방명록 등록과 목록 조회의 입력 및 응답 타입을 정의합니다. `resolvers/createGuestbookEntry.js`는 이름과 메시지의 양끝 공백을 제거하고 길이를 검사한 뒤, 고유 ID와 밀리초까지 고정 폭인 UTC ISO 8601 시각을 생성합니다. `pk=GUESTBOOK`, `sk=createdAt#id`로 `PutItem`을 실행합니다.

`resolvers/listGuestbookEntries.js`는 같은 파티션을 `Query`로 역순 조회합니다. 같은 밀리초에 작성된 항목은 ID로 순서가 결정됩니다. 페이지 크기는 최대 10개이며, 다음 요청에는 직전 응답의 `nextToken`을 그대로 전달합니다. 토큰이 `null`이면 조회를 종료합니다.

## 콘솔에 적용

1. AWS 콘솔에서 서울 리전(`ap-northeast-2`)의 AppSync를 열고 `GuestbookAPI`를 선택합니다.
2. **Schema** 편집기에 [schema.graphql](schema.graphql)의 내용을 붙여 넣고 **Save Schema**를 선택합니다. API에 보존해야 할 스키마 필드가 있다면 기존 정의와 병합합니다.
3. **Resolvers**에서 `Mutation.createGuestbookEntry` 옆 **Attach**를 선택합니다. 런타임은 `APPSYNC_JS`, 유형은 **Unit resolver**, 데이터 소스는 `GuestbookDataSource`를 선택합니다. [저장 리졸버](resolvers/createGuestbookEntry.js)를 편집기에 붙여 넣고 저장합니다.
4. `Query.listGuestbookEntries`에도 같은 방식으로 [조회 리졸버](resolvers/listGuestbookEntries.js)를 연결합니다. 등록 직후의 조회를 확인할 수 있도록 리졸버 캐싱은 비활성 상태로 둡니다.
5. 데이터 소스가 서울 리전의 `Guestbook` 테이블과 `AppSyncGuestbookRole`을 사용하는지 확인합니다. 역할의 DynamoDB 권한은 해당 테이블에 대한 `dynamodb:PutItem`과 `dynamodb:Query`로 한정합니다.

[AppSync 콘솔에서 리졸버 구성](https://docs.aws.amazon.com/appsync/latest/devguide/configuring-resolvers-js.html)

## 콘솔에서 등록과 조회 확인

**Queries**에서 인증 모드를 **API key**로 선택하고 발급한 키를 사용합니다. 실제 키는 저장소에 기록하지 않습니다. 아래 등록 요청은 연결된 테이블에 테스트 글을 남깁니다.

```graphql
mutation CreateGuestbookEntry($name: String!, $message: String!) {
  createGuestbookEntry(input: { name: $name, message: $message }) {
    id
    name
    message
    createdAt
  }
}
```

등록 요청의 변수 예시입니다.

```json
{ "name": "  방문자  ", "message": "  반갑습니다!  " }
```

응답에서 공백이 정리된 이름과 메시지, 서버가 생성한 ID와 UTC 작성 시각을 확인합니다.

```graphql
query ListGuestbookEntries($nextToken: String) {
  listGuestbookEntries(nextToken: $nextToken) {
    items {
      id
      name
      message
      createdAt
    }
    nextToken
  }
}
```

- 첫 요청의 변수는 `{}`로 두고, 최신 글부터 최대 10개가 반환되는지 확인합니다.
- 테스트 글을 11개 이상 준비합니다. 첫 응답의 토큰을 `{"nextToken":"반환된 토큰"}`에 넣어 같은 쿼리를 다시 실행합니다. 다음 페이지가 최대 10개이며 첫 페이지와 ID가 겹치지 않는지 확인합니다. 끝까지 이어서 조회해 `nextToken`이 `null`인지 확인합니다. 페이지 사이에는 새 글을 추가하지 않아야 비교하기 쉽습니다.
- 데이터가 없는 경우 `items: []`와 `nextToken: null`을 확인합니다. 임의의 잘못된 토큰을 보내면 `GuestbookReadError`가 반환되는지 확인합니다.

## 입력 검증

- 이름과 메시지 각각에 빈 문자열과 공백·탭·줄바꿈만 있는 값을 보내 `ValidationError`가 반환되는지 확인합니다.
- 한글 이름 20자와 한글 메시지 300자는 저장되어야 합니다. 다른 필드는 유효하게 유지하면서 이름 21자와 메시지 301자를 각각 보내 거부되는지 확인합니다.
- 필수 변수를 빼거나 `null`로 보내면 GraphQL 입력 검증 단계에서 거부되는지 확인합니다. 실패한 등록이 목록에 나타나지 않아야 합니다.
- 데이터 소스에서 오류를 반환하면 등록은 `GuestbookWriteError`, 조회는 `GuestbookReadError`로 응답합니다.

저장소 단계에서는 로컬 검토를 수행합니다. AWS AppSync 런타임 및 실제 DynamoDB 연동 검증은 위 콘솔 절차를 실행한 뒤 기록합니다.
