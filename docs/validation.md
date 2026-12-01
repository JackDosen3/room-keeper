# 검증 기록

2026-11-29, 로컬 macOS에서 수행했습니다.

- `npm ci`: 격리된 임시 디렉터리에서 lockfile 재현 설치 성공
- `npm run typecheck`: NestJS·Next.js 타입 검사 성공
- `npm run build`: Prisma Client 생성, NestJS 컴파일, Next.js standalone 운영 빌드 성공
- `npm test`: 입력 검증과 매칭 산식에 대한 6개 테스트 성공
- Prisma `migrate deploy`: 빈 PostgreSQL 호환 DB에 초기 마이그레이션 적용 성공
- `seed.ts`: 초기 사무실·계정·매물·고객·계약·일정·할 일 생성 성공
- `scripts/smoke.mjs`: HTTP 인증, 사무실 간 접근 차단, 위경도 오류 처리, 담당자 소속 검증, 매칭, 중복 진행 계약 차단, 순차 계약 단계, 완료 매출 중복 방지, PDF 접근 격리, 인턴 권한, 본인 할 일, 마지막 마스터 보호 확인
- Chrome + Playwright: 10개 메뉴, 매물 등록/검색, 자동매칭, 할 일 localStorage 복원, 모바일 내비게이션 확인. 페이지 JavaScript 오류 없음
- 운영 빌드 UI: 사무실 생성 → Next.js API 프록시 → HttpOnly 쿠키 발급 → DB 저장 → 새로고침 후 세션/매물 복원 확인
- `npm audit --omit=dev`: 발견된 취약점 0건(검사 시점)

## 검증 환경의 경계

실행 호스트에는 Docker와 PostgreSQL 서버 실행 파일이 없어 DB 검증에는 임시 메모리 PGlite + 공식 socket 어댑터를 사용했습니다. 해당 어댑터는 단일 PostgreSQL 연결을 공유하므로 테스트 시 `connection_limit=1`, `pgbouncer=true`, `statement_cache_size=0`을 사용했습니다. 이 옵션은 Railway PostgreSQL에 필수인 설정이 아닙니다. 실제 PostgreSQL의 다중 연결 경합, 복제본, 장애복구는 별도 운영 환경에서 검증해야 합니다.

Dockerfile 내용과 standalone 출력 경로를 확인했으나 Docker 이미지 빌드·실행은 수행하지 못했습니다. Railway 프로젝트 생성, 서비스 배포, Volume 권한 및 Kakao 키를 사용한 실제 지도 SDK 연결 역시 외부 계정 설정이 없어 검증하지 않았습니다.

## 재실행

로컬 PostgreSQL을 준비한 뒤 README의 마이그레이션과 API 기동 절차를 수행하세요. 업무 smoke 검증은 **격리된 테스트 DB**에서 실행해야 합니다. 실행마다 QA 사무실 두 개와 테스트 업무 데이터를 생성합니다.

```bash
npm test
npm run typecheck
npm run build
TEST_API_URL=http://localhost:4000/api node scripts/smoke.mjs
```

브라우저 QA 도구와 임시 DB 실행 파일은 프로젝트의 운영 의존성에 포함하지 않았습니다.

## 2026-12-01 추가 검증

- `npm run typecheck`, `npm run build`: API·웹 타입 검사와 운영 빌드 성공.
- `npm test`: 9개 테스트 성공. 5종 거래 유형, 잘못된 날짜·방향·광고 매체 거부, 연세의 연간 예산 비교 포함.
- 빈 임시 PGlite DB에 두 마이그레이션 적용 성공. 기존 `LEASE` enum 값은 `MONTHLY`로 이름을 바꾸어 보존하도록 작성.
- `scripts/smoke.mjs`: 매물 추가 필드 저장, 중도 퇴실 만기 필수, 계약면적 검증, 동일 건물 비밀번호 등록·수정 동기화, 타 사무실 접근 차단, 상위 시·하위 동 검색, 연세 필터, 공동중개 생성·수정, 전세 계약 보증보험 한도 상속, 대표 재인증·잠금·인턴 접근 차단 검증 성공.
- 운영 빌드 + Chrome/Playwright: 거래 유형 순서, 위경도 입력 제거, 주소 검색 SDK 콜백 연결, 연세 등록, 조건부 만기 입력, 두 면적의 평 변환, 비밀번호·연락처를 제외한 브리핑, 지역 묶음, 대표 화면 체험, 모바일 내비게이션 확인. JavaScript 오류 없음.
- 실제 서버 모드 브라우저: Next API 프록시의 쿠키, 대표 비밀번호 재확인, 직원 생성 및 새로고침 복원, 매출 잠금, 일반 직원의 직원·매출 API 차단, 일반 매물 등록 접근 확인.
- 390px 모바일에서 문서 가로 폭 390px 확인. 표는 내부에서 가로 스크롤.

주소 검색 브라우저 테스트는 외부 SDK 응답 경계를 고정한 테스트용 콜백으로 수행했습니다. 실제 Kakao 주소 검색 결과 및 지도 좌표 API 호출은 사용자 키·외부 서비스와의 운영 환경에서 별도 확인이 필요합니다. PGlite의 다중 연결 경합 및 실제 Railway 배포는 이번 검증에 포함하지 않았습니다. 기존 인증 요청 제한은 변경하지 않았으며, 추가 인증 상태를 `auth/me` 응답에 함께 반환해 중복 조회를 줄였습니다.
