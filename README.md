# Roomkeeper · 부동산 중개업무 관리

Next.js App Router + Tailwind CSS + TypeScript + shadcn/ui 스타일의 Radix 컴포넌트, NestJS + Prisma, PostgreSQL로 구성된 Railway 배포용 모노레포입니다. 프런트엔드에는 DB 없이 체험할 수 있는 **브라우저 저장형 데모 모드**가 포함됩니다. 실제 업무 데이터는 로그인 후 서버 모드에서 관리합니다.

## 빠른 시작

Node.js 22 LTS, npm 10 이상을 권장합니다. PostgreSQL 17을 직접 준비하거나 Docker Compose를 사용하세요.

```bash
npm ci
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
# apps/api/.env의 JWT_SECRET 및 SEED_PASSWORD를 각자 생성한 값으로 수정
# 예: openssl rand -hex 32
# Docker가 있다면:
docker compose up -d
npm run db:generate
# 아래 명령은 apps/api/.env의 DATABASE_URL을 사용합니다.
npm run db:migrate
npm run db:seed
npm run dev
```

http://localhost:3000 에서 바로 데모 화면을 볼 수 있습니다. `내 사무실 연결하기`에서 `demo@roomkeeper.local` / 설정한 `SEED_PASSWORD`로 로그인하거나, 새 사무실을 만드세요. API는 http://localhost:4000 입니다.

NestJS 개발 실행은 `.env` 로딩을 위해 Node의 `--env-file` 기능을 사용합니다. PostgreSQL 없이 프런트엔드만 실행하려면 `npm run dev -w @room/web`을 사용하세요.

```bash
npm run typecheck
npm test
npm run build
```

## 구조

```text
apps/
  web/
    app/[[...section]]/page.tsx     # 업무 메뉴의 App Router 진입점
    app/api/[...path]/route.ts     # 같은 출처 API 프록시, HttpOnly 쿠키 전달
    components/sidebar.tsx        # 반응형 좌측 내비게이션
    components/workspace.tsx      # 대시보드 및 업무 화면
    components/property-map.tsx   # Kakao 지도, 클러스터, bounds 검색
    components/calendar.tsx       # FullCalendar
    components/ui/                # shadcn 방식 Button, Dialog
    lib/                          # 타입, 데모 데이터, 유틸리티
    Dockerfile / railway.json     # JSON은 기존 Railway 서비스용
  api/
    src/main.ts                   # Nest 모듈·인증·API·권한·트랜잭션
    src/dto.ts                    # 입력 허용 목록 및 검증
    src/matching.ts               # 조건별 점수 계산
    prisma/schema.prisma          # 모델과 관계의 원본
    prisma/migrations/            # DDL 및 DB 제약
    prisma/seed.ts                # 개발 데이터
    Dockerfile / railway.json     # JSON은 기존 Railway 서비스용
docs/
  architecture.md                 # ERD, 테넌트 경계 및 설계
  api.md                         # API 요청/응답과 권한
  openapi.yaml                   # 핵심 API OpenAPI 3.0
  schema.sql                     # 배포 마이그레이션과 동일한 PostgreSQL DDL
  railway.md                     # 서비스별 배포 및 환경변수
compose.yaml                     # 로컬 PostgreSQL
.railway/railway.ts               # 신규 Railway 프로젝트 인프라 설정
```

## 구현 범위

- 대시보드: 한국 시간 기준 오늘 할 일·일정, 신규 매물 5건, 계약 상태, 매출 추이
- 매물: 등록, 상세, 상태 변경, 검색, 목록/카드 뷰, 현재 조회 목록 CSV 다운로드
- 지도: Kakao SDK 클러스터링, 지도 이동 시 bounds 검색(250ms debounce), 최대 500건·잘림 표시
- 고객: 등록, 상세, 조건, 상담 메모, 담당 배정
- 자동매칭: 공실 + 거래 유형 선필터, 지역·유형·예산·면적 점수 및 조건별 근거
- 일정: FullCalendar, 등록·수정·삭제, 알림 시간 저장, 상단 알림 패널
- 계약: 가계약→본계약→중도금→잔금 완료, 변경 이력, PDF 업로드/권한 다운로드
- 업무도구: 대출 전후 임대 수익률·월 수익 비교, 사무소 지역·매물·거래 유형별 중개보수 자동 계산 및 협의 요율 선택
- 매출: 한국 시간 기준 월별/연간 누적 중개보수 Recharts
- 사무실: 직원 생성, 마스터/중개사/인턴 권한, 매물·고객 담당 배정

## 운영 범위와 후속 작업

현재 구현은 초기 운영 검토용 MVP입니다. 일정 알림은 앱이 열린 상태에서 패널을 통해 확인하는 방식이며 이메일/SMS·백그라운드 발송 워커는 포함되지 않습니다. 데모와 서버 모드 데이터는 별개이며 자동 이전되지 않습니다.

임대 수익률은 매매가에서 보증금과 대출금을 뺀 실투자금을 기준으로 합니다. 연 임대료에서 고정금리 1년분 이자를 차감하며 원금 상환·세금·관리비·공실 비용은 제외합니다.

중개보수는 [공인중개사법 시행규칙 제20조 및 별표 1·2](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1013419503)와 [서울시 요율표](https://land.seoul.go.kr/land/broker/brokerageCommission.do)를 기준으로 한쪽 의뢰인의 부가세 제외 예상액을 계산합니다. 주택은 공통 상한표를 사용하고 중개사무소 소재지별 조례를 연결합니다. 최종 금액은 해당 지역 조례와 사무소 게시 상한을 확인해 협의해야 합니다. 연세는 12개월로 나눠 환산한 추정액입니다. 지역별 요율이나 한도액이 바뀌면 `apps/web/lib/brokerage.ts`의 지역별 요율표 연결과 테스트를 함께 갱신합니다.

고객·계약 목록은 최대 200건, 일정은 최대 1,000건을 반환합니다. 대규모 운영에는 해당 목록의 커서 페이지네이션, 서버 집계 대시보드 연결 확대, 매칭 SQL 선필터/인덱스 최적화가 필요합니다. 대시보드는 서버 집계 API를 사용하며 매물 목록은 서버 페이지네이션(50건)과 유형·상태 검색을 지원합니다.

운영 확장 시 비밀번호 재설정·이메일 검증, MFA, 감사 로그 범위 확대, 악성 PDF 검사, 비공개 오브젝트 스토리지, PostgreSQL 백업 복구 훈련을 추가하세요. 업로드는 현재 Railway Volume 단일 인스턴스 방식입니다. 실제 Railway 계정 배포는 수행하지 않았습니다.

상세 설계는 [ERD](docs/architecture.md), [API](docs/api.md), [Railway 가이드](docs/railway.md)를 참고하세요.

실제 수행한 검사와 검증하지 못한 환경은 [검증 기록](docs/validation.md)에 정리했습니다.

## 2026-12 업무 흐름 확장

- 거래 유형은 매매 → 전세 → 월세 → 단기 → 연(년)세 순서입니다. 연세는 `monthlyRent` 필드에 **연간** 임대료를 저장하며 화면에서도 연간 금액으로 표시합니다. 기존 `LEASE` 데이터와 고객 조건은 마이그레이션에서 `MONTHLY`로 보존합니다.
- 매물 등록·수정에서 관리비, 전용·계약면적, 방향, 임대인·임차인 연락처, 중도 퇴실과 만기 날짜, 출입 비밀번호, 전세 보증보험 한도, 광고 중인 매체를 저장합니다. 중도 퇴실을 체크하면 만기 날짜가 필수입니다.
- [Kakao 우편번호 서비스](https://postcode.map.kakao.com/guide)로 주소를 검색하면 지역이 자동 입력됩니다. 주소 검색 자체는 키 없이 동작합니다. 소재지 옆에 동과 호수를 각각 입력하면 하나의 상세주소로 저장됩니다. 시 단위 검색에 하위 동이 함께 검색되며 결과는 상위 지역으로 묶입니다.
- 같은 사무실·건물의 공동현관 비밀번호는 등록·수정 시 트랜잭션으로 함께 변경됩니다. 다른 사무실에는 공유하지 않습니다.
- 매물 등록·수정 시 계약면적과 전용면적은 m²와 평 중 어느 쪽에 입력해도 자동 환산되며 m²로 저장됩니다. 매물 상세에서는 `평수로 보기`로 단위를 바꿀 수 있습니다.
- `브리핑 자료 · PDF`에서 거래 금액과 전용면적을 먼저 확인하고 `인쇄 · PDF 저장`으로 A4 자료를 출력합니다. 등록한 사진을 함께 보내려면 `매물 사진 포함`을 선택하세요. 비어 있는 선택 항목은 생략하고 위반건축물 여부는 확인 전에도 표시합니다. 외부 전달용 자료에는 임대인·임차인 연락처, 임대인 통신사, 출입 비밀번호, 특이사항, 공동중개 메모가 포함되지 않습니다.
- 계약 생성 및 진행 화면에 공동중개 여부를 기록합니다. 전세 계약의 보증보험 한도는 매물에서 기본값을 가져옵니다.
- 직원 관리와 매출은 대표(`MASTER`) 전용입니다. 사무실 로그인 후 대표 비밀번호를 추가로 확인하며 인증은 15분간 유지됩니다. 서버는 별도 HttpOnly 쿠키를 검증합니다. 데모의 `대표 추가 인증 체험`은 화면 체험 기능입니다.

기존 설치에서는 `npm run db:migrate`와 재빌드가 필요합니다. 지도에 신규 매물을 자동 배치하려면 API 서비스의 `KAKAO_REST_API_KEY`와 기존 웹 서비스의 `NEXT_PUBLIC_KAKAO_MAP_KEY`를 설정하세요. 좌표는 입력 화면에서 제거했으며, [Kakao 주소 좌표 변환 API](https://developers.kakao.com/docs/ko/local/dev-guide#address-coord)로 내부에서 조회합니다. 키가 없거나 조회가 실패하면 매물은 정상 저장되고 지도 마커는 생략됩니다. 광고 매체 체크는 광고 현황을 기록하며 해당 사이트에 광고를 자동 게시하지 않습니다.

## 2026-12-15 요청사항 반영

- 매물 등록·수정: 사용승인일, 상가 권리금, 주차 대수, 건축물 용도, 공동중개 여부. 등록자와 현재 담당자를 구분해 표시합니다.
- 실제 사진을 최대 5장(장당 2MB, JPEG/PNG/WebP) 등록·삭제하고 상세 갤러리로 확인합니다. 기본 참고 사진은 표시하지 않습니다. 사진은 현재 DB에 저장하며 대규모 운영 시 비공개 이미지 저장소로 이전할 수 있습니다.
- 직원별 즐겨찾기와 공동중개 필터를 제공합니다. 데모 데이터와 사진·이력은 IndexedDB에 함께 저장하며 기존 localStorage 데모를 자동으로 가져옵니다.
- 변경 이력 메뉴와 각 상세 화면에 수정자·시각·변경 전후 값을 표시합니다. 매물·고객·상담·일정·계약·업무·직원 변경을 트랜잭션으로 기록합니다. 출입 비밀번호 원문과 사진 원본은 이력에 복제하지 않으며, 급여 조건과 즐겨찾기 기록은 본인에게만 보입니다.
- 신규 일정 종류는 계약·미팅·일반 일정·잔금·휴무입니다. 일정 담당자 이름이 달력에 표시되고 등록·수정할 수 있습니다. 기존 만기 일정은 보존하며 수정 시 새 유형으로 선택합니다.
- 개인 업무·정산에서 본인 일정과 담당 계약을 조회합니다. 기본급 + 해당 월 완료 계약 중개보수 합계 × 성과급 비율 − 공제액으로 월별 정산합니다. 현재 저장한 급여 조건이 과거 월에도 적용되며 정산 시점의 조건을 별도 확정하는 기능은 포함하지 않습니다.
- 정산서를 엑셀에서 열 수 있는 UTF-8 CSV로 다운로드하거나 브라우저 인쇄 창에서 PDF로 저장합니다. 파일을 대표에게 전달할 수 있으며 자동 전송 기능은 포함하지 않습니다.

기존 서버는 배포 전에 `npm run db:migrate`로 `202612150001_requested_workflow`를 적용하고 API·웹을 재빌드해야 합니다. 신규 변경 이력만 기록하며 과거 수정 이력·원래 등록자를 추정하지 않습니다. 기존 계약 담당자는 마이그레이션 시 해당 매물의 현재 담당자로 설정합니다.

## 매물 방·화장실 및 위반건축물 정보 추가

방 개수와 화장실 개수는 모든 매물 유형에서 입력할 수 있습니다. 화장실 개수 옆에서 남녀공용·남녀구분을 선택하고 위반건축물 여부는 미확인·해당 없음·위반건축물로 구분합니다. 빈 개수는 미등록이며 0개와 구분합니다. 기존 매물 값은 미확인으로 유지합니다. 등록·수정, 상세 화면, 변경 이력, 매물 CSV와 브리핑 PDF에 반영됩니다. 기존 서버에는 `202612150002_property_facilities` 마이그레이션과 재빌드가 필요합니다.

## 매물 등록·수정 항목

부가세 포함 여부, 주차 가능 여부, 임대인 통신사, 특이사항, 공동중개 부동산 이름과 메모를 저장할 수 있습니다. 외부에 전달할 내용은 매물 설명에, 내부에서만 참고할 내용은 특이사항에 작성하세요.

기존 서버는 `npm run db:migrate`로 `202612150003_property_listing_details`를 적용하고 API와 웹을 다시 빌드하세요. 기존 매물의 주차 대수가 1대 이상이면 주차 가능, 0대면 불가, 미등록이면 미확인으로 설정됩니다.
