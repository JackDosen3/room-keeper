# REST API

Base URL은 `/api`입니다. 브라우저는 Next.js 프록시를 통해 같은 출처로 요청합니다. 서버는 JWT를 `rk_session` HttpOnly 쿠키에 발급합니다. 8시간 만료이며 소속·권한은 매 요청 DB에서 확인합니다. 모든 데이터 엔드포인트는 소속 사무실로 제한됩니다.

공통 오류: `400` 유효성/좌표/조건 오류, `401` 인증 필요, `403` 권한 부족, `404` 해당 사무실 내 데이터 없음, `409` 중복 또는 허용하지 않는 상태 전이, `413` 파일 크기 초과, `429` 요청 제한입니다. Decimal 가격·면적·좌표는 응답에서 문자열입니다. 날짜는 ISO 8601입니다. POST 생성은 201, 나머지는 200이 기본입니다.

## 인증과 권한

| Method | Path           | 설명                                                            |
| ------ | -------------- | --------------------------------------------------------------- |
| POST   | /auth/register | `{officeName,name,email,password}` → 사무실·마스터 계정 및 쿠키 |
| POST   | /auth/login    | `{email,password}` → 사용자 및 쿠키                             |
| POST   | /auth/logout   | 쿠키 만료                                                       |
| GET    | /auth/me       | 현재 사용자·사무실                                              |
| GET    | /health        | DB 연결 확인 (비인증)                                           |

회원가입 비밀번호는 12~100자입니다. 이메일은 전역 유일합니다. 사무실 ID는 요청으로 지정할 수 없습니다. 인증 경로는 IP당 15분 30회, 전체 API는 1분 300회 제한(단일 프로세스 메모리 기준)입니다.

## 핵심 API: 매물 등록

`POST /api/properties` (MASTER, AGENT)

```json
{
  "title": "역삼 센트럴 오피스",
  "category": "BUILDING",
  "dealType": "MONTHLY",
  "address": "서울 강남구 테헤란로 152",
  "region": "강남구",
  "latitude": 37.5007,
  "longitude": 127.0365,
  "area": 132,
  "floor": 3,
  "totalFloors": 10,
  "price": 0,
  "deposit": 100000000,
  "monthlyRent": 4500000,
  "description": "역세권 사무실"
}
```

201 응답: 생성한 Property 전체. 상태는 `VACANT`, officeId는 인증 계정의 사무실, assigneeId 생략 시 본인입니다. 타 직원 배정은 마스터만 허용하며 반드시 같은 사무실 직원이어야 합니다. 숫자는 원/m²/십진도 단위입니다. 생성 시 status 또는 officeId를 직접 보내면 400입니다.

## 핵심 API: 지도 범위 검색

`GET /api/properties/map?sw_lat=37.48&sw_lng=127.00&ne_lat=37.55&ne_lng=127.10&category=RETAIL`

```json
{
  "items": [
    {
      "id": "uuid",
      "title": "성수 상가",
      "latitude": "37.544500",
      "longitude": "127.055700",
      "area": "82.50",
      "deposit": "50000000",
      "monthlyRent": "3200000",
      "status": "VACANT"
    }
  ],
  "total": 1,
  "truncated": false
}
```

4개 좌표 모두 필수, 남서≤북동, 위도 -90~90, 경도 -180~180 범위입니다. 경계를 포함하고 같은 사무실 데이터만 반환합니다. category는 선택입니다. 500건 초과 시 잘림을 표시하며 지도를 확대해야 합니다. ID 순 정렬입니다. 날짜 변경선 교차 bounds는 지원하지 않습니다. 전체 응답 레코드는 Property 모델의 모든 필드를 포함합니다.

## 핵심 API: 자동매칭

`GET /api/matching/customer/{id}`

```json
{
  "customerId": "uuid",
  "total": 1,
  "items": [
    {
      "property": {
        "id": "uuid",
        "title": "역삼 센트럴 오피스",
        "status": "VACANT"
      },
      "score": 100,
      "hasCriteria": true,
      "reasons": [
        { "label": "지역", "weight": 25, "pass": true },
        { "label": "보증금", "weight": 15, "pass": true }
      ]
    }
  ]
}
```

고객 유형이 TENANT 또는 BUYER가 아니면 400입니다. 다른 사무실 고객 또는 없는 고객은 404입니다. 적용된 조건을 기준으로 정규화하며 조건이 없으면 0점입니다. 최대 상위 50개를 반환합니다. 세부 산식은 architecture.md를 참고하세요. 현재 후보를 메모리에 로드하므로 큰 데이터셋에서는 SQL 선필터와 페이지네이션을 확장하세요.

## 전체 업무 API

| Method | Path                                    | 요청 / 기능                                                                                                               | 권한          |
| ------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------- |
| GET    | /dashboard                              | 최근 매물, 계약 단계 count, 본인 오늘 task, 오늘 일정, 전체 매물/고객 count                                               | 전체 |
| GET    | /properties?q=&category=&status=&page=1 | `{items,total,page,pageSize:50}`                                                                                          | 전체 |
| GET    | /properties/:id                         | 매물 상세                                                                                                                 | 전체 |
| PATCH  | /properties/:id/status                  | `{status:VACANT\|NEGOTIATING\|COMPLETED}`; 활성 계약 있으면 409                                                           | 마스터·중개사 |
| PATCH  | /properties/:id/assignee                | `{assigneeId}`                                                                                                            | 마스터        |
| GET    | /customers                              | 최근 200명, 상담 메모 최근 3개 포함                                                                                       | 전체 |
| POST   | /customers                              | name,phone,type,regions[],categories[],dealType?,budgetMin?,budgetMax?,depositMax?,rentMax?,areaMin?,areaMax?,assigneeId? | 마스터·중개사 |
| GET    | /customers/:id                          | 고객·상담 메모 전체                                                                                                       | 전체 |
| POST   | /customers/:id/notes                    | `{content}`                                                                                                               | 마스터·중개사 |
| PATCH  | /customers/:id/assignee                 | `{assigneeId}`                                                                                                            | 마스터        |
| GET    | /schedules?start=&end=                  | ISO 기간 겹치는 일정, 최대 400일·1,000건                                                                                  | 전체 |
| POST   | /schedules                              | title,type,startsAt,endsAt,reminderMinutes?,assigneeId?                                                                   | 마스터·중개사 |
| DELETE | /schedules/:id                          | 일정 삭제                                                                                                                 | 마스터·중개사 |
| POST   | /tasks                                  | `{title,dueAt}`; 본인 담당으로 생성                                                                                       | 전체 |
| PATCH  | /tasks/:id                              | `{done:boolean}`; 본인 task만                                                                                             | 전체 |
| GET    | /contracts                              | 최근 200개, 매물·고객·이력·문서 메타데이터                                                                                | 전체 |
| POST   | /contracts                              | `{propertyId,customerId,amount,commission,signedAt?,balanceAt?}`                                                          | 마스터·중개사 |
| GET    | /contracts/:id                          | 계약 및 관계 데이터                                                                                                       | 전체 |
| PATCH  | /contracts/:id/stage                    | `{stage}` 다음 단계만                                                                                                     | 마스터·중개사 |
| POST   | /contracts/:id/documents                | multipart/form-data `file`, PDF 10MiB 이하                                                                                | 마스터·중개사 |
| GET    | /documents/:id                          | 소속 검증 후 PDF attachment                                                                                               | 전체 |
| GET    | /revenues?year=2026                     | 12개 `{month,amount,cumulative}`; 금액 문자열                                                                             | 대표 추가 인증 |
| GET    | /office                                 | 사무실과 직원(비밀번호 제외)                                                                                              | 대표 추가 인증 |
| POST   | /office/users                           | `{name,email,password,role}`                                                                                              | 대표 추가 인증 |
| PATCH  | /office/users/:id                       | `{role}`; 마지막 마스터 강등 불가                                                                                         | 대표 추가 인증 |

PDF는 MIME 타입과 `%PDF-` 서명을 검증하고 UUID 저장명으로 보관합니다. 파일 내용의 악성코드 검사는 별도 운영 기능입니다. 생성/변경 시 위 DTO에 없는 필드는 거부합니다. 전체 필드 제약은 `apps/api/src/dto.ts`, 핵심 API의 기계 가독형 명세는 `openapi.yaml`입니다.

## 예시 curl

```bash
curl -c /tmp/room-cookies.txt -X POST http://localhost:4000/api/auth/login \
 -H 'Content-Type: application/json' \
 -d '{"email":"demo@roomkeeper.local","password":"YOUR_SEED_PASSWORD"}'
curl -b /tmp/room-cookies.txt \
 'http://localhost:4000/api/properties/map?sw_lat=37.48&sw_lng=127&ne_lat=37.55&ne_lng=127.1'
```


## 매물 및 대표 인증 확장 (2026-12-01)

`dealType`: `SALE`, `JEONSE`, `MONTHLY`, `SHORT_TERM`, `YEARLY`. 위경도는 선택값이며 일반 등록 화면에서 입력받지 않습니다. 서버의 `KAKAO_REST_API_KEY`가 있으면 주소에서 좌표를 조회합니다.

`POST /properties`, `PATCH /properties/:id`는 동일한 전체 입력 DTO를 사용합니다. 추가 필드: `contractArea?`, `managementFee?`, `direction?`, `landlordName?`, `landlordPhone?`, `tenantName?`, `tenantPhone?`, `listedByTenant?`, `expiryDate?`(YYYY-MM-DD), `buildingKey?`, `detailAddress?`, `commonPassword?`, `unitPassword?`, `insuranceLimit?`, `advertisingChannels?`(`NAVER`, `ZIGBANG`, `DABANG`, `OTHER`). 중도 퇴실이면 만기 날짜가 필수이며 계약면적은 전용면적 이상이어야 합니다. `buildingKey`는 주소 검색 결과의 건물 식별값이며 같은 사무실의 같은 건물 비밀번호를 함께 변경합니다.

`GET /properties`에 `dealType`, `region`(상위 지역 접두어) 필터가 추가됩니다. `q`는 제목·주소·지역을 검색하고 결과는 지역/최신순으로 정렬됩니다. `GET /properties/building?key=...`는 본인 사무실 내 건물의 공동현관 비밀번호를 반환합니다.

- `GET /auth/representative`: `{verified:boolean}`
- `POST /auth/representative`: `{password}`. MASTER의 현재 비밀번호를 검증하고 15분 유효한 별도 HttpOnly 쿠키를 발급합니다. 로그인만으로는 발급되지 않습니다.
- `DELETE /auth/representative`: 추가 인증을 해제합니다. 재로그인·로그아웃 시에도 해제됩니다.
- `GET /office`, `POST /office/users`, `PATCH /office/users/:id`, `GET /revenues`: MASTER + 추가 인증 필수(미인증 403).
- `POST /contracts`: `coBrokerage?`, `insuranceLimit?`를 추가합니다. 전세 계약의 한도를 생략하면 매물 값을 사용합니다.
- `PATCH /contracts/:id`: `{coBrokerage?,insuranceLimit?}`. 본인 사무실의 계약만 수정하며 보증보험 한도는 전세에만 허용합니다.

## 변경 이력·직원 업무 확장 (2026-12-15)

- 매물 입력 추가: `approvalDate?: string|null` (YYYY-MM-DD), `premium?: number` (상가 외 0), `parkingSpaces?: number|null`, `buildingUse?: string`, `coBrokerage?: boolean`, `photos?: string[]` (JPEG/PNG/WebP base64 data URL, 최대 5장·각 약 2MB). `createdByName`은 서버가 생성하며 입력으로 변경할 수 없습니다.
- `GET /properties?favorites=true&coBrokerage=true`: 본인 즐겨찾기/공동중개 필터. 매물 응답에 `isFavorite`, `assignee.name` 포함.
- `PATCH /properties/:id/favorite`: `{favorite:boolean}`, 본인 즐겨찾기 등록·해제, 인턴도 가능.
- `GET /activity?entityType=&entityId=&cursor=`: 사무실 내 변경 이력 최신순 200건 배열. 이전 응답 마지막 ID를 cursor로 전달하여 이전 기록 조회. `{id,entityType,entityId,entityTitle,action,actorName,changes:[{field,before,after}],createdAt}`. 급여·즐겨찾기 로그는 본인 것만 반환. 비밀번호 원문은 제외, 사진 변경은 장수로 표시.
- `GET /office/members`: 담당 배정용 안전한 직원 정보 배열. 대표 추가 인증 없이 조회 가능하며 급여 조건·비밀번호는 제외.
- `POST /schedules`, `PATCH /schedules/:id`: 동일 일정 DTO, `type`은 CONTRACT/MEETING/GENERAL/BALANCE/HOLIDAY. 응답에 `assigneeId`, `assignee.name` 포함. 다른 직원 배정은 MASTER만 가능. 이전 EXPIRY는 조회만 유지.
- `POST /contracts`: `assigneeId?` 추가. 생략하면 작성자 본인이 담당자. 다른 직원 배정은 MASTER만 가능. 응답에 계약 담당자를 포함.
- `GET /personal`: `{user:{id,name,baseSalary,commissionRate,deductionAmount},contracts:[],schedules:[]}`. 본인 담당 자료만 반환.
- `PATCH /personal/settlement`: `{baseSalary,commissionRate,deductionAmount}`. 본인 조건만 수정(인턴 제외), 원 단위 금액은 0 이상 안전한 정수, 비율은 0~100%, 소수 둘째 자리까지.

## 방·화장실·위반건축물 입력 추가

`POST /properties`, `PATCH /properties/:id` 입력 및 매물 응답에 아래 선택 필드가 추가됩니다. 생략하면 기존 값을 보존하며, 명시적 `null`로 미확인 상태로 되돌릴 수 있습니다.

- `roomCount?: number|null`: 방 개수, 0~100000 정수
- `bathroomCount?: number|null`: 화장실 개수, 0~100000 정수
- `bathroomType?: "SHARED"|"SEPARATE"|null`: 남녀공용·남녀구분
- `isIllegalBuilding?: boolean|null`: 위반건축물 여부, `false`는 해당 없음

매물 유형에 따른 제한은 없습니다. 신규/기존 매물에 임의의 0개나 위반 아님을 기본 적용하지 않습니다. 변경 내용은 기존 감사 로그에 함께 기록합니다.

## 매물 거래 조건과 내부 메모

`POST /properties`와 `PATCH /properties/:id`에서 다음 선택 필드를 받습니다. 수정할 때 해당 필드를 생략하면 기존 값이 유지됩니다.

| 필드 | 입력값 | 의미 |
| --- | --- | --- |
| `vatType` | `INCLUDED`, `SEPARATE`, `NONE`, `null` | 부가세 포함, 별도, 해당 없음, 미확인 |
| `parkingAvailable` | `true`, `false`, `null` | 주차 가능, 불가, 미확인. 대수는 `parkingSpaces`로 전달 |
| `landlordCarrier` | 문자열, 최대 50자 | 임대인 통신사 |
| `specialNotes` | 문자열, 최대 2,000자 | 사무실 내부용 특이사항 |
| `coBrokerageNotes` | 문자열, 최대 1,000자 | 공동중개 부동산 이름과 특이사항. 공동중개 여부는 `coBrokerage`로 전달 |

문자열 세 필드는 빈 문자열로 지울 수 있습니다. 동과 호수는 `101동 1203호`처럼 `detailAddress`에 합쳐서 전달합니다. 계약면적(`contractArea`)과 전용면적(`area`)의 API 단위는 m²입니다. 평으로 입력한 값은 웹에서 m²로 환산합니다.
