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

