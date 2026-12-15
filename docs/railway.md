# Railway 배포

## 새 프로젝트 연결

신규 연결은 [`.railway/railway.ts`](../.railway/railway.ts)를 사용합니다. API·web Docker 빌드, PostgreSQL, 1GB 업로드 Volume, 배포 전 마이그레이션과 healthcheck를 정의했습니다. GitHub 저장소는 `JackDosen3/room-keeper`, 배포 브랜치는 `main`입니다.

1. Railway에서 빈 프로젝트를 만들고 GitHub 저장소 접근을 허용합니다.
2. 환경의 Shared Variables에 아래 값을 등록합니다. 지도 기능을 사용하지 않으면 두 Kakao 키는 빈 문자열로 등록합니다.

   | 변수 | 값 |
   | --- | --- |
   | `JWT_SECRET` | `openssl rand -hex 32`로 생성한 값 |
   | `KAKAO_REST_API_KEY` | 주소 좌표 변환용 REST API 키 또는 빈 문자열 |
   | `NEXT_PUBLIC_KAKAO_MAP_KEY` | Kakao JavaScript 앱 키 또는 빈 문자열 |

3. 최신 Railway CLI를 설치하고 저장소 루트에서 실행합니다.

   ```bash
   npm ci
   railway login
   railway link
   railway config plan
   railway config apply
   ```

4. `web`의 Networking에서 공개 도메인을 생성하고 대상 포트를 `3000`으로 설정합니다. `api`의 `WEB_ORIGIN`은 해당 도메인을 참조합니다. API와 web을 재배포하고 Kakao SDK 허용 도메인을 등록합니다.
5. 아래 Volume 권한과 연결 확인 절차를 수행합니다.

IaC 파일 변경은 `railway config plan` / `railway config apply`로 반영합니다. 저장소 push만으로 인프라 설정이 적용되지는 않습니다. 실제 서비스 코드는 GitHub 연결 후 배포됩니다. 비밀값은 설정 파일에 기록하지 않습니다.

[Railway 공식 문서](https://docs.railway.com/infrastructure-as-code)에 따르면 신규 서비스는 기존 `railway.json` 방식 대신 IaC를 사용합니다. 이미 운영 중인 프로젝트라면 먼저 `railway config pull`로 현재 리소스를 가져와 병합하고, 기존 Config File Path는 `railway config migrate cutover`로 전환한 뒤 plan을 확인하세요. 기존 서비스용 JSON은 전환 전 배포가 깨지지 않도록 유지했습니다.

## 서비스 구성

아래 Config File Path 절차는 기존 `railway.json` 서비스를 유지할 때 사용하는 참고입니다. 신규 연결은 위 절차를 따르세요.

동일 Git 저장소에서 `Postgres`, `api`, `web` 세 서비스를 구성합니다. 이 프로젝트는 Railway 전용이며 Sites 호스팅은 사용하지 않습니다. 두 앱 서비스 모두 **Root Directory는 저장소 루트**로 두세요. npm workspaces 및 루트 lockfile이 빌드에 필요합니다.

1. Railway 프로젝트에서 PostgreSQL을 추가하고 서비스 이름을 `Postgres`로 지정합니다.
2. 저장소를 연결한 `api` 서비스의 Config File Path를 `/apps/api/railway.json`으로 설정합니다.
3. `api`에 아래 변수를 설정합니다. `${{...}}`는 Railway 서비스 참조 표현식입니다. URL에 계정 정보를 직접 복사할 필요가 없습니다.
4. `api` 서비스에 Volume을 `/data`로 마운트합니다. PDF는 `/data/uploads`에 보관합니다.
5. 같은 저장소의 `web` 서비스는 Config File Path `/apps/web/railway.json`을 사용합니다.
6. `web`의 공개 도메인을 생성하고 API의 `WEB_ORIGIN`을 정확히 맞춘 뒤 재배포합니다.

### API 환경변수

```dotenv
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=<openssl rand -hex 32로 생성한 값>
KAKAO_REST_API_KEY=<주소 좌표 변환용 REST API 키, 선택>
WEB_ORIGIN=https://<web의 공개 도메인>
COOKIE_SECURE=true
UPLOAD_DIR=/data/uploads
NODE_ENV=production
PORT=4000
```

### Web 환경변수

```dotenv
API_INTERNAL_URL=http://api.railway.internal:4000
NEXT_PUBLIC_KAKAO_MAP_KEY=<Kakao JavaScript 앱 키>
PORT=3000
```

`api`는 Railway 서비스 이름과 동일해야 합니다. Private Networking이 활성화되어야 하며 HTTP를 사용합니다. API 포트를 4000으로 명시했으므로 내부 URL도 동일하게 설정합니다. Railway가 다른 PORT를 제공하게 구성했다면 URL의 포트도 맞추세요. API는 `0.0.0.0:$PORT`, Next standalone은 `0.0.0.0:$PORT`에서 실행됩니다. API는 private network만으로 이용할 수 있어 공개 도메인이 필수는 아닙니다.

`API_INTERNAL_URL`은 요청 시 서버에서 읽어 런타임 변경이 가능합니다. `NEXT_PUBLIC_KAKAO_MAP_KEY`는 공개 JavaScript SDK 키이고 빌드 시 번들에 포함되므로 변경 시 재빌드하세요. Kakao Developers에서 web 공개 도메인과 localhost:3000을 JavaScript SDK 허용 도메인으로 등록합니다.

`web`이 같은 출처 `/api`를 프록시하므로 브라우저는 API 내부 URL이나 데이터베이스 자격증명을 받지 않습니다. HttpOnly·Secure·SameSite=Lax 쿠키는 web 도메인에서 보관됩니다. `WEB_ORIGIN`에는 후행 슬래시 없이 정확한 공개 origin을 입력하세요.

## 빌드 및 마이그레이션

Dockerfile은 저장소 루트 컨텍스트에서 빌드합니다. Node 22 Debian 이미지로 Prisma의 OpenSSL 호환성을 확보합니다. API는 빌드 단계에서 Prisma Client 생성과 TypeScript 컴파일, runtime 이미지에는 production 의존성만 포함합니다.

```bash
docker build -f apps/api/Dockerfile -t roomkeeper-api .
docker build -f apps/web/Dockerfile -t roomkeeper-web .
```

`api` 배포 전 명령은 `npm run db:migrate -w @room/api`입니다. 이 명령은 커밋된 마이그레이션만 적용하며 운영에서 `db push`, `migrate reset`, seed를 실행하지 않습니다. 실패 시 새 배포는 중단됩니다. 빈 DB에 배포한 뒤 UI에서 첫 사무실을 만드세요.

API의 `/api/health`는 PostgreSQL 연결과 이번 두 마이그레이션의 완료 기록도 확인하고, web의 `/`는 UI 기동을 확인합니다. API가 `{status:"ok",migrations:"applied"}`를 반환해야 정상입니다. web healthcheck가 API의 정상 상태까지 보장하지는 않습니다. Railway healthcheck는 새 배포 기동 확인용이므로 별도 uptime 모니터링을 연결할 수 있습니다.

## Volume 주의사항

`/data/uploads`는 runtime의 node 사용자(UID 1000)가 쓸 수 있어야 합니다. 새 Volume의 소유권이 다른 경우 Railway Volume 권한을 UID 1000으로 조정한 뒤 시작하세요. 컨테이너 루트 파일시스템은 영구 저장소가 아닙니다. 현재 저장 방식은 API 단일 인스턴스용이며 복제본 확장에는 비공개 S3 호환 스토리지로 교체해야 합니다. 볼륨 및 DB 백업 정책을 함께 설정하세요.

## 연결 확인

- 웹에서 새 사무실 생성 → 직원·매물·고객 등록
- 자동매칭에서 해당 고객 추천 확인
- 지도 이동 후 Network에서 `/api/properties/map?sw_lat=...` 요청 확인
- 계약 생성 → 순차 단계 변경 → 매물 완료 및 매출 반영 확인
- 실제 PDF 업로드·다운로드 후 재배포해 파일 유지 확인
- 다른 사무실 계정으로 로그인해 기존 매물 UUID 조회가 404인지 확인

이 저장소를 생성하는 과정에서는 Railway 계정/프로젝트 접근이 없어 실제 배포 및 Volume 권한 검증은 수행하지 않았습니다.

## 공식 참고

- [Railway Dockerfile 설정](https://docs.railway.com/builds/dockerfiles)
- [Railway 환경변수](https://docs.railway.com/variables/reference)
- [Railway healthcheck](https://docs.railway.com/deployments/healthchecks)
- [Next.js Docker/standalone 배포](https://nextjs.org/docs/app/getting-started/deploying)
- [Prisma 6 datasource 형식](https://www.prisma.io/docs/v6/orm/prisma-schema/overview/data-sources)
