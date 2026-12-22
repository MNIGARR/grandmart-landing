# Megastore

Megastore supermarketi üçün landing və onlayn kataloq: həftəlik kampaniyalar, Ozio loyallıq kartı, B2B/korporativ formalar, **3D alış-veriş oyunu**, maskotlar (AR və kamera ilə), komikslər, xəbərlər və karyera.
Next.js (App Router) + TypeScript, backend yoxdur. Bütün mətnlər Azərbaycan dilindədir.

> `AGENTS.md`-də qeyd olunduğu kimi, bu layihədəki Next.js versiyasında köhnə API-lər dəyişə bilər. Kod yazmazdan əvvəl `node_modules/next/dist/docs/` qovluğundakı müvafiq bələdçini oxuyun.

## İşə salmaq

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (kateqoriya, məhsul və xəbər səhifələri statik hazırlanır)
npm start
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
```

Node.js 20.9+ tələb olunur.

Telefondan yoxlamaq üçün `next dev` yerli şəbəkədən (`10.*`, `192.168.*`) gələn sorğulara icazə verir (`next.config.ts`). AR və kamera brauzerdə yalnız **HTTPS** (və ya `localhost`) üzərində işləyir.

## Səhifələr

| Ünvan | Məzmun |
| --- | --- |
| `/` | Giriş videosu, hero, oyun təqdimatı, kataloq (rəf), kampaniyalar, maskotlar, Ozio kartı, B2B |
| `/oyun` | 3D alış-veriş oyunu (three.js) |
| `/endirimler` | Bütün endirimli məhsullar |
| `/kampaniyalar` | Kampaniyalar və şərtlər |
| `/k/[cat]` | Kateqoriya səhifəsi (səhifələmə, 12 məhsul), məs. `/k/home`, `/k/all` |
| `/k/[cat]/[sub]` | Alt kateqoriya, məs. `/k/home/temizlik-vasiteleri` |
| `/mehsul/[id]` | Məhsul səhifəsi |
| `/komikslar` | Komikslər (səhifə çevirmə effektli oxuyucu) |
| `/xeberler`, `/xeberler/[id]` | Xəbərlər |
| `/musteri-xidmetleri` | Əlaqə, xəritə, servis mərkəzi |
| `/icare` | İcarə müraciəti |
| `/partnyor` | Korporativ əməkdaşlıq: istiqamətlər və müraciət forması |
| `/karyera` | Karyera və vakansiyalar |

## Əsas imkanlar

- **Səbət:** rəfdən sürüşdürmə (drag & drop) ilə və ya düymə ilə; `CartBar` + `CartSheet`.
- **Alış-veriş oyunu** evdə başlayır. Personajı oyadın, telefondakı siyahıya baxın, geyim seçin və açarları götürün. Maşında naviqatoru açıb Megastore-u seçin. Mağazaya çatanda maşından düşüb içəri girin.
  - Ekrandakı düymələr və ya **E** ilə növbəti hərəkəti edin. **P** telefonu açıb bağlayır. Dolabda **1**, **2** və **3** ilə geyimi dəyişə bilərsiniz.
  - **W / ↑** qaz, **S / ↓** əyləc, **A / ←** və **D / →** sükan üçündür. Maşın döngələri izləyir və marketin önündə dayanır.
  - **Esc** ilə menyunu açın. Məşq, cari mərhələ və sərbəst gəzinti rejimləri var. Saxlanmış alışa birbaşa davam etmək mümkündür.
- **Maskotlar:** giriş videosu (`HeroIntro`), animasiyalı maskot (`Marti`), maskot-köməkçi (`SupportChat`).
- **Köməkçi:** mesajdan büdcə və istəyi çıxarıb kataloqdan 4-ə qədər məhsul təklif edir. Serversiz, `src/lib/assistant.ts` + `src/data/assistant.ts`.
- **AR ("Otağında gör"):** maskotun 3D modeli kamera ilə döşəməyə və ya masaya qoyulur (`<model-viewer>`, `public/vendor/`). Hazırda yalnız `public/models/megaflash.glb` var.
- **Kamera studiyası:** maskotla şəkil çəkmək (`CameraStudio`), kamera olmasa qalereyadan şəkil seçmək olar.
- **Qar effekti:** `Snow` canvas qatı, `SnowToggle` ilə söndürülür.
- **Komikslər:** `public/comics/<id>/` altındakı səhifələr, səhifə səsi `lib/pageSound.ts`.

## Qovluq quruluşu

```
src/
  app/                    marşrutlar (layout.tsx, page.tsx, k/[cat]/..., mehsul/[id], xeberler/[id], ...), globals.css
  components/
    layout/               Header, MegaMenu, NavLinks, ThemeToggle, SnowToggle, Footer
    home/                 ana səhifə bölmələri: Hero, GameTeaser, Catalog, Campaigns, WeeklyDeals, Mascots, MascotAR, LoyaltyCard, B2B
    mascot/               HeroIntro (giriş), Marti, MartiPlayer
    game/                 Game.tsx (HUD, mərhələlər) + scene.ts (three.js mağazası)
    listing/              ListingView, Pagination, PriceRange, ProductCard
    shop/                 CartBar, CartSheet, ProductDetail, DragToCart
    camera/               CameraButton, CameraStudio
    comics/               ComicsShelf, ComicReader, curl.ts (səhifə əyilməsi)
    support/              SupportChat (köməkçi)
    service/              ServiceCenter, MapEmbed, StoreLocator
    lease/ partner/ career/   icarə forması, partnyor, vakansiyalar
    providers/            ShopProvider (səbət), ToastProvider, UIProvider (açıq dialoqlar)
    ui/                   Dialog, Select, Icon, Logo, ProductImage, Section, Reveal, Req, Snow
  data/                   məzmun: brand, categories, products, campaigns, news, comics, mascots, camera,
                          assistant, game, careers, partners, lease, service, icons, logo-mark, text
  hooks/                  useActions, useCartActions, useClientValue, useReducedMotion
  lib/                    format, catalog, category-route, storage, persisted-store, fly, dragState, week,
                          assistant, mascot, intro, nav, pageSound, snow-store
  styles/                 komponent üzrə CSS (tokens → base → komponentlər → motion, mobile)
  types/                  ortaq tiplər
public/
  brand/ banners/ news/   loqo, bannerlər, xəbər şəkilləri
  products/               məhsul şəkilləri (<məhsul-id>.jpg), bax: CREDITS.md
  comics/ teaser/         komiks səhifələri, ana səhifə təqdimat şəkilləri
  models/                 AR üçün .glb modellər
  partner/                partnyor şəkilləri
  vendor/                 model-viewer (lokal nüsxə, lisenziya ilə)
```

## Əsas qərarlar

- **Vəziyyət:** səbət `localStorage`-də saxlanır (açarlar `lib/storage.ts`-dədir). `lib/persisted-store.ts` onu `useSyncExternalStore` ilə verir – server və ilk render boş vəziyyətlə uyğundur, hidrasiya xətası olmur.
- **Alış-veriş oyunu:** mərhələ siyahıları və rəflərin düzülüşü `src/data/game.ts` faylındadır; səbət siyahı ilə tam eyni olmasa növbəti mərhələ açılmır.
- **Sürüşdürmə (drag & drop):** `DragToCart` Pointer Events ilə işləyir (siçan: 6px, toxunuş: ~350ms basılı saxlama, Esc ləğv edir). Sürüşdürmədən sonrakı təsadüfi klik `lib/dragState.ts` ilə bloklanır.
- **Mövzu (tema):** `light-dark()` + `color-scheme`. İlkin tema `layout.tsx`-dəki kiçik inline skriptlə qoyulur (flaş olmasın deyə).
- **Statik səhifələr:** məhsul, kateqoriya və xəbər səhifələri `generateStaticParams` ilə build zamanı hazırlanır (`dynamicParams = false`), siyahıda olmayan ünvan 404 verir.
- **Əlçatanlıq:** native `<dialog>`, klaviatura naviqasiyası (mega menyu, dialoqlar, tablar), `prefers-reduced-motion` (animasiyalar və qar söndürülür; loqo dərhal görünür).
- **Dizayn qaydaları:** native `<select>` işlədilmir, yalnız `ui/Select`; Ozio brendi öz çəhrayı rəngində qalır, sayt paletinə çevrilmir.
- **Keş:** `brand`, `banners`, `products`, `news` qovluqları brauzerdə 1 gün keşlənir (`next.config.ts`).
- **CSS:** komponent üzrə fayllar `src/styles/`, `app/globals.css` onları düzgün sırada import edir. Rənglər `tokens.css`-dədir.

## Məzmunu dəyişmək

- **Məhsul əlavə etmək:** `src/data/products.ts` (sətir əlavə edin) və `public/products/<id>.jpg`.
- **Məhsul şəkilləri:** eyni adlı `public/products/<id>.jpg` faylını əvəz etmək kifayətdir. Şəkillər Wikimedia Commons-dandır – istifadədən əvvəl lisenziyaları yoxlayın (`public/products/CREDITS.md`).
- **Kampaniya:** `src/data/campaigns.ts`; **xəbərlər:** `src/data/news.ts`; **komikslər:** `src/data/comics.ts`.
- **Maskotlar və köməkçi:** `src/data/mascots.ts`, `src/data/assistant.ts`.
- **AR modeli əlavə etmək:** `.glb` faylını `public/models/`-ə qoyun (boy metrlə, ayaqlar 0 nöqtəsində) və `components/home/MascotAR.tsx`-dəki `AR_MODELS`-ə əlavə edin.
- **Mətnlər:** `src/data/text.ts` (menyu daxil); **brend/əlaqə:** `src/data/brand.ts`.
