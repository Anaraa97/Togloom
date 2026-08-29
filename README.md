# AI Mission Challenge (Togloom)

Цэвэрлэж, зөв bundle-лсон monorepo бүтэц:

```
Togloom/
├── frontend/   — React + Vite + TS + Tailwind + Zustand UI scaffold
├── backend/    — Supabase (Postgres + Edge Functions), Mafia engine
└── README.md   — энэ файл
```

## Юу засагдсан бэ (extraction/packaging bug-үүд)

Хоёр zip нь аль аль нь код-ийн хувьд сайн байсан ч, экспортлохдоо
бүтэц нь эвдэрсэн байсан:

- **`index.html`** дотор 2 ширхэг `<!DOCTYPE html>` залгагдаад орсон
  байсан (эвдэрсэн файл) → нэг цэвэр файл болгосон.
- **`sic/`** гэдэг хавтас (`src`-ийн typo) доtorh `BottomNav.tsx`,
  `Avatar.tsx` тусад нь хоцорч байсан → `src/components/`-д нэгтгэсэн.
- **`src/screens/src/screens/`** гэж давхарлагдсан хавтаснаас
  `AIMissionScreen.tsx`, `ResultsScreen.tsx`, `VotingScreen.tsx`
  олдохгүй байсан → `src/screens/`-д зөв түвшинд шилжүүлсэн.
- **`postcss.config.js`**, **`tsconfig.node.json`**, **`src/vite-env.d.ts`**
  дутуу байсан (Tailwind/Vite ажиллахад заавал хэрэгтэй) → нэмсэн.
- **`VoiceControls` component** — `LobbyScreen.tsx` болон
  `MafiaGameScreen.tsx` эдгээрийг import хийж байсан ч файл нь zip дотор
  огт байгаагүй (build бүрэн хийхэд саад болно) → жижиг, одоо байгаа
  дизайны системд тохирсон хувилбарыг бичиж нэмсэн.
- **`supabase.ts`**-д байхгүй `@types/database` file-ийг import хийж
  байсан (Supabase-ийн generate хийгээгүй types) → тэр import-ыг
  зайлуулж, `supabase gen types` ашиглах заавар comment болгож үлдээсэн.

Эдгээрийг засаагүй бол `npm run dev`/`npm run build` шууд ажиллахгүй
байх байсан.

## Одоогийн байдал — хамгийн чухал ойлголт

**Frontend болон backend хоорондоо холбогдоогүй байна.** Хоёулаа
тусдаа боловсруулагдсан:

| | Frontend (`services/supabase.ts`) | Backend (бодит schema) |
|---|---|---|
| Хүснэгт | `game_groups`, `players` | `public_lobbies`, `game_players`, `game_roles`, `game_sessions`, `game_events` |
| Лоббигийн код | `code` талбар | `join_code` талбар |
| Тоглогчийн эрх (role) | `Player.role` талбарт шууд ирдэг гэж таамагласан | Аюулгүй байдлын шалтгаанаар `game_roles`-д тусад нь хадгалагдаж, зөвхөн тухайн тоглогч л уншиж чадна — ерөнхий `Player` объектод байхгүй |
| API дуудлага | `aiService.ts`-д `/ai/generate-mission` гэх мэт зохион бүтээсэн endpoint-үүд | Бодит Edge Function-үүд: `create_lobby`, `start_game`, `submit_action`, `process_timeouts` |

Ингэж болсон шалтгаан нь — backend нь **зөвхөн Mafia тоглоомонд
зориулсан, аюулгүй байдлын 3 үе шаттай аудит хийгдсэн бат бэх систем**
(optimistic locking, idempotency, role secrecy, RLS) байхад, frontend
нь UI mockup маягаар тусад нь бүтээгдсэн бөгөөд бодит backend схемтэй
хараахан нийцүүлээгүй байна.

## Цааш нь хөгжүүлэх санаа (шаардлагын дарааллаар)

1. **Frontend ↔ Backend холболт (хамгийн чухал, эхлээд хийх зүйл)**
   - `services/supabase.ts`, `aiService.ts`-г бодит Edge Function-уудыг
     дуудахаар (`create_lobby`, `start_game`, `submit_action`) бичиж
     дахин зохион байгуулах.
   - `types/index.ts`-ийн `GameGroup`, `Player` типүүдийг backend-ийн
     бодит schema-тай (`public_lobbies`, `game_players`) тааруулах;
     `role` талбарыг клиент талд шууд байлгахгүй (аюулгүй байдлын
     зорилготой тул) — зөвхөн "миний өөрийн эрх" мэдээллийг тусад нь
     татах.
   - `join_lobby` Edge Function байхгүй байгааг backend README дээр
     дурдсан байгаа — public/join-code-оор бусад тоглогч нэгдэх функц
     нэмэх шаардлагатай.
2. **Realtime холболт** — Lobby болон Mafia дэлгэц дээр `game_events`,
   `game_sessions`-д Postgres Changes/Presence ашиглан бодит цагийн
   мэдээлэл авах (одоогоор screen-үүд local state/mock дата ашиглаж
   байгаа байх магадлалтай — үүнийг шалгах хэрэгтэй).
3. **Voice chat (LiveKit)** — `voiceService.ts` нь одоогоор placeholder.
   LiveKit sdk холбож бодит микрофон/speaker удирдлага хийх.
4. **AI Game Master** — backend дээр AI narrative/mission generation
   Edge Function хараахан алга (backend README-ийн "8. Deliberately not
   here yet" хэсэгт дурдсан). Anthropic/OpenAI API-тай холбосон шинэ
   Edge Function нэмэх шаардлагатай.
5. **Бусад тоглоомууд** (Werewolf, Charades, Truth or Dare, гэх мэт) —
   `GameDefinition` interface-ийг дагаж `games/` дор шинэ модуль
   бичихэд бэлэн архитектур backend дээр байгаа тул харьцангуй хурдан
   нэмэгдэх боломжтой.
6. **Auth screen** — Supabase Auth-тай бодитоор холбож, session-ийг
   `authStore.ts`-д тогтвортой байлгах (одоогоор UI бэлэн, гэхдээ
   бодит auth дуудлага баталгаажаагүй).
7. **`npm install` болон бодит build шалгалт** — энэ орчинд надад
   интернэт хандалт байхгүй тул `npm install`/`npm run dev`-г бодитоор
   ажиллуулж шалгаагүй. Codespace дээрээ эхлээд үүнийг хийж баталгаажуул.
8. **Backend талд**: README-д дурдсанчинь integration тест
   (`tests/integration/rls.integration.test.ts`) болон
   `apply_game_outcome`/`start_game_session`-ийн transaction rollback
   шалгалтыг бодит Supabase project дээр ажиллуулаагүй байгаа тул
   deploy хийхийн өмнө заавал ажиллуулах.

## Ашиглах заавар (Codespace дээр)

```bash
# 1. Frontend
cd frontend
cp .env.example .env.local     # Supabase URL/anon key-гээ бичих
npm install
npm run dev

# 2. Backend (Supabase CLI шаардлагатай)
cd ../backend
supabase db push
supabase functions deploy create_lobby
supabase functions deploy start_game
supabase functions deploy submit_action
supabase functions deploy process_timeouts
```

Дэлгэрэнгүй backend заавар: `backend/README.md`.
