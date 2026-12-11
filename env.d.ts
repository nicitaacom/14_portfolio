declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NEXT_PUBLIC_SUPABASE_URL: string
      NEXT_PUBLIC_SUPABASE_ANON_KEY: string
      SUPABASE_SERVICE_ROLE_KEY: string

      UPSTASH_REDIS_REST_URL: string
      UPSTASH_REDIS_REST_TOKEN: string

      TELEGRAM_BOT_TOKEN: string
      TELEGRAM_CHAT_ID: string

      RESEND_SECRET: string
      NEXT_PUBLIC_SUPPORT_NOTIFICATION_EMAIL: string
      CRON_SECRET: string

      DEVICE_ID_ENCRYPTION_KEY: string

      ADMIN_USER_ID_ARR: string
      ADMIN_PASSWORD: string

      GOOGLE_DIALS_CLIENT_ID: string
      GOOGLE_DIALS_CLIENT_SECRET: string

      JOB_QUESTIONS_ENCRYPTION_KEY: string

      // GET /api/stats/outreach - the bearer token he generates himself (openssl rand -hex 32). Unset = the route answers 401
      OUTREACH_STATS_API_TOKEN: string
    }
  }
}

export {}
