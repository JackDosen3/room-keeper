import { defineRailway, github, postgres, project, service, volume } from "railway/iac";

export default defineRailway((ctx) => {
  const source = github("JackDosen3/room-keeper", { branch: "main", rootDirectory: "/" });
  const db = postgres("Postgres");
  const uploads = volume("api-uploads", { sizeMB: 1024 });
  const restart = {
    restartPolicyType: "ON_FAILURE" as const,
    restartPolicyMaxRetries: 5,
  };

  const api = service("api", {
    source,
    build: {
      builder: "DOCKERFILE",
      dockerfilePath: "apps/api/Dockerfile",
      watchPatterns: ["/apps/api/**", "/apps/web/package.json", "/package.json", "/package-lock.json", "/.dockerignore"],
    },
    preDeploy: "npm run db:migrate -w @room/api",
    healthcheck: "/api/health",
    healthcheckTimeout: 120,
    replicas: 1,
    deploy: restart,
    volumeMounts: { "/data": uploads },
    env: {
      NODE_ENV: "production",
      PORT: "4000",
      DATABASE_URL: db.env.DATABASE_URL,
      JWT_SECRET: ctx.shared.JWT_SECRET,
      WEB_ORIGIN: "https://${{web.RAILWAY_PUBLIC_DOMAIN}}",
      COOKIE_SECURE: "true",
      UPLOAD_DIR: "/data/uploads",
      KAKAO_REST_API_KEY: ctx.shared.KAKAO_REST_API_KEY,
    },
  });

  const web = service("web", {
    source,
    build: {
      builder: "DOCKERFILE",
      dockerfilePath: "apps/web/Dockerfile",
      watchPatterns: ["/apps/web/**", "/apps/api/package.json", "/package.json", "/package-lock.json", "/.dockerignore"],
    },
    healthcheck: "/",
    healthcheckTimeout: 120,
    deploy: restart,
    env: {
      NODE_ENV: "production",
      PORT: "3000",
      API_INTERNAL_URL: "http://${{api.RAILWAY_PRIVATE_DOMAIN}}:4000",
      NEXT_PUBLIC_KAKAO_MAP_KEY: ctx.shared.NEXT_PUBLIC_KAKAO_MAP_KEY,
    },
  });

  return project("room-keeper", { resources: [db, uploads, api, web] });
});
