# Утасны хайрцаг

Сургуулийн анги, сурагч, утас хураах/буцаах үйл явцыг удирдах Next.js + Supabase апп.

## Технологи

- Next.js 15 (React 19)
- TypeScript
- Supabase Auth, PostgreSQL, Row Level Security
- Node.js/npm

## Эхлэх

1. `npm install`
2. `.env.example`-ийг `.env.local` болгон хуулж Supabase URL/publishable key оруулах.
3. Supabase SQL Editor дээр `supabase/migrations/001_initial_schema.sql` ажиллуулах.
4. `npm run dev`

## Кодын бүтэц

- `app/` — Next.js хуудас, layout, global CSS
- `components/` — утасны хайрцгийн React UI
- `lib/supabase/` — Supabase browser client
- `types/` — өгөгдлийн төрөл
- `supabase/migrations/` — database schema ба RLS policy

## GitHub Pages

Push to `main` to build and deploy the static export. The site uses the repository base path `/smart-phone-case`.

For the first deployment, open **Settings → Pages** in the GitHub repository and set **Build and deployment → Source** to **GitHub Actions**. The workflow at `.github/workflows/deploy-pages.yml` then publishes the site automatically.

In Supabase Authentication URL Configuration, add `https://realzuvtnn.github.io/smart-phone-case/` to the allowed redirect URLs for magic-link sign-in.
