# 구조 및 ERD

## 선택한 구성

동일한 TypeScript 도구 체인과 Prisma 기반 DDL 관리를 위해 NestJS를 선택했습니다. Next.js 15 App Router와 Prisma 6.19.3으로 버전을 고정한 계열을 사용하며, 재현 가능한 정확한 해석 결과는 package-lock.json에 기록합니다. Prisma 7 이상의 설정 형식과 섞지 않습니다.

```mermaid
flowchart LR
  Browser[브라우저 / Next.js UI] -->|동일 출처 /api + HttpOnly 쿠키| Web[Next.js Railway 서비스]
  Web -->|API_INTERNAL_URL / 런타임 프록시| API[NestJS Railway 서비스]
  API -->|DATABASE_URL / private network| DB[(PostgreSQL)]
  API --> Volume[Railway Volume / PDF]
  Browser --> Kakao[Kakao JavaScript SDK]
```

```mermaid
erDiagram
  Office ||--|{ User : employees
  Office ||--o{ Property : owns
  Office ||--o{ Customer : owns
  Office ||--o{ Contract : owns
  Office ||--o{ Schedule : owns
  Office ||--o{ Task : owns
  Office ||--o{ Revenue : owns
  User ||--o{ Property : assigned
  User ||--o{ Customer : assigned
  User ||--o{ Schedule : assigned
  User ||--o{ Task : assigned
  Customer ||--o{ Consultation : notes
  Property ||--o{ Contract : transactions
  Customer ||--o{ Contract : party
  Contract ||--o{ ContractHistory : audit
  Contract ||--o{ Document : files
  Contract ||--o| Revenue : commission
  Office { uuid id PK string name }
  User { uuid id PK uuid officeId FK string email UK string passwordHash enum role }
  Property { uuid id PK uuid officeId FK uuid assigneeId FK enum category enum dealType enum status decimal latitude decimal longitude decimal area decimal price decimal deposit decimal monthlyRent }
  Customer { uuid id PK uuid officeId FK uuid assigneeId FK enum type string phone string_array regions enum_array categories decimal budgetMax decimal depositMax decimal rentMax decimal areaMin decimal areaMax }
  Contract { uuid id PK uuid officeId FK uuid propertyId FK uuid customerId FK enum stage decimal amount decimal commission timestamptz balanceAt }
  Schedule { uuid id PK uuid officeId FK uuid assigneeId FK timestamptz startsAt timestamptz endsAt int reminderMinutes }
```

## 관계와 무결성

모델 이름 `Property`, `Customer`, `Contract`, `Schedule`, `User`는 요청한 Properties, Customers, Contracts, Schedules, Users에 해당합니다. DDL은 Prisma 기본 표기인 따옴표 있는 단수 PascalCase 테이블을 사용합니다.

- 모든 주요 레코드에 officeId가 포함됩니다. JWT에는 사용자 ID만 저장하고 매 요청 DB에서 소속·권한을 다시 확인합니다. 요청 body의 officeId는 허용하지 않습니다.
- `(officeId, assigneeId)` → `User(officeId, id)`, 계약의 `(officeId, propertyId/customerId)` 복합 외래키로 사무실 간 잘못된 관계를 DB에서도 차단합니다.
- 상담·계약 이력·문서는 상위 레코드를 통해 소속을 검증합니다. PDF 실제 저장 경로는 외부에 노출하지 않고 랜덤 UUID 키를 사용합니다.
- 가격은 `numeric(18,0)`, 면적은 `numeric(12,2)`, 위경도는 `numeric(9,6)`입니다. API 응답의 Decimal은 정밀도 보존을 위해 문자열로 직렬화합니다. 입력 숫자는 JavaScript 안전 정수 범위로 제한합니다.
- 시간은 `timestamptz`, 저장은 UTC, 업무일·매출 집계는 Asia/Seoul입니다.
- 진행 중인 계약에 대한 매물별 부분 unique 인덱스로 중복 진행 계약을 방지합니다. 생성 시 매물 row lock, 단계 변경 시 계약 row lock을 사용합니다.
- 완료 계약마다 Revenue 1행만 허용합니다. 단계 변경·로그·매물 상태·매출을 한 트랜잭션에서 기록합니다. 자동 역진행·단계 건너뛰기는 허용하지 않습니다.
- 비음수 가격, 면적, 좌표 범위, 일정 종료 시간, 조건 최소/최대는 SQL CHECK 제약으로 검증합니다.
- PostgreSQL RLS를 사용하지 않으므로 DB 직접 접근 권한은 운영자에게만 부여해야 합니다. 앱 쿼리의 officeId 필터가 조회 격리를 담당합니다.

## 매칭 점수

공실만 대상으로 고객의 거래 유형이 지정되어 있으면 먼저 해당 유형으로 제한합니다. 지역 25, 매물 유형 15, 거래 유형 20, 면적 15, 매매 예산 25 또는 임대 보증금 15·월세 10의 가중치를 적용합니다. 고객이 입력한 조건만 분모에 포함하며, 일치 점수 / 적용 가중치 합계를 백분율로 반올림합니다. 조건이 없으면 0점입니다. 동일 점수는 ID 오름차순으로 정렬합니다. 선호 조건 미달은 근거와 함께 낮은 점수로 제공하며 거래 유형 외의 조건은 하드 필터가 아닙니다.

## 권한

| 행동                              | 마스터 | 일반 중개사 | 인턴 |
| --------------------------------- | ------ | ----------- | ---- |
| 같은 사무실 업무 조회             | O      | O           | O    |
| 매물·고객·일정·계약·PDF 등록/변경 | O      | O           | X    |
| 자신의 할 일 생성/완료            | O      | O           | O    |
| 직원 생성·권한 변경·담당 재배정   | O      | X           | X    |

마지막 마스터는 강등할 수 없습니다. 일반 중개사는 등록 시 본인 담당으로 생성됩니다. 사무실 내 고객 연락처·PDF 조회를 인턴에게도 허용하는 정책이므로 사무실의 실제 개인정보 접근 정책에 맞춰 운영 전 조정할 수 있습니다.

보안 패치된 전이 의존성은 루트 `overrides`에 고정합니다(PostCSS, effect, deepmerge-ts). 의존성을 갱신할 때 `npm audit`와 `npm run build`, 마이그레이션 검증을 함께 수행하세요.
