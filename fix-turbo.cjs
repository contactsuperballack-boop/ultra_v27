const fs = require("fs");
const env = [
  "DATABASE_URL", "DATABASE_URL_POOLED", "PRISMA_DATABASE_URL", "POSTGRES_URL",
  "REDIS_URL", "JWT_SECRET",
  "KV_URL", "KV_REST_API_URL", "KV_REST_API_TOKEN", "KV_REST_API_READ_ONLY_TOKEN",
  "EXPECTED_MIGRATION",
  "NEXT_PUBLIC_HOME_SERVICES_ENABLED", "HOME_SERVICES_ENABLED",
  "NEXT_PUBLIC_MORTGAGE_ENABLED",
  "NEXT_PUBLIC_SUPPORT_EMAIL", "NEXT_PUBLIC_SUPPORT_WHATSAPP",
  "SUPPORT_EMAIL", "SUPPORT_WHATSAPP", "NEXT_PUBLIC_APP_URL",
  "PAYSTACK_LIVE_ENABLED", "PAYSTACK_SECRET_KEY",
  "CRON_SECRET", "HEALTHCHECK_SECRET",
  "ULTRA_SKIP_BUILD_TYPECHECK"
];
const config = {
  ["$" + "schema"]: "https://turbo.build/schema.json",
  globalEnv: env,
  globalPassThroughEnv: ["NEXT_PUBLIC_HOME_SERVICES_ENABLED"],
  tasks: {
    build: { dependsOn: ["^build"], outputs: [".next/**", "dist/**", "!.next/cache/**"], env: env },
    dev: { cache: false, persistent: true },
    lint: { dependsOn: ["^lint"] },
    typecheck: { dependsOn: ["^typecheck"] },
    "db:generate": { cache: false },
    "db:migrate": { cache: false }
  }
};
fs.writeFileSync("turbo.json", JSON.stringify(config, null, 2));
console.log("written");
