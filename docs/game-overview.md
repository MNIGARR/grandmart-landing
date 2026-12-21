# /oyun – 3D supermarket oyunu: ümumi icmal

Bu sənəd oyunu genişləndirəcək şəxs və ya AI üçündür. Kodu dəyişməzdən əvvəl bunu oxuyun.

## Nədir
Next.js 16 / React 19 / TypeScript saytının içindəki birinci şəxsli 3D supermarket oyunu (`/oyun`).
Market simulyasiyasıdır: alış-veriş siyahısı və mərhələ yoxdur, oyunçu istədiyi məhsulu rəfdən götürüb arabaya atır, kassada ödəyir.
**Meyvə-tərəvəz real marketdəki kimidir:** çəki ilə satılanlar (`byWeight(id)`: ölçüsü kq ilə yazılan hər meyvə-tərəvəz, kq qiyməti `kgPrice(id)`) rəfdən tək-tək kisəyə yığılır, meyvə-tərəvəz
bölməsindəki tərəzi masasında (yaşıl "TƏRƏZİ" zonası, `SCALE_DESK`) işçi kisəni çəkir, printer barkodlu etiket çap edir, etiket kisəyə yapışdırılır.
Kassada kisə bir barkod kimi oxunur ("Alma · 0,845 kq – 2,10 ₼"). Çəkilməmiş kisə ilə kassir ödənişi qəbul etmir (`UnweighedCard`).
Kisəyə ədəd əlavə olunsa və ya çıxarılsa, etiket keçərsiz olur və yenidən çəkmək lazımdır (`Label.sig`).
Çəki, məbləğ və EAN-13 barkod `src/components/game/weigh.ts`-dədir (çəkili mal üçün daxili kod: `22` + PLU + qram + yoxlama rəqəmi).
Taymer yalnız mağazada keçən vaxtı göstərir. Ödənişdən sonra qəbz kartı açılır, məhsulları saytın real səbətinə əlavə etmək mümkündür (`commit` / `useCartActions`).

**Mühərrik:** three.js **r128** (köhnə versiya, `@types/three` 0.128). R3F yoxdur. Yeni three.js nümunələrini kopyalamayın, API-lər fərqlidir
(məs. `outputEncoding`, `BufferGeometryUtils.mergeBufferGeometries`, `ColorRepresentation` yoxdur).

**Diqqət:** layihənin `AGENTS.md` faylı deyir ki, bu Next.js adət etdiyiniz versiya deyil. Next.js API-sinə toxunmazdan əvvəl
`node_modules/next/dist/docs/` oxuyun. Oyunun öz kodu isə yalnız client tərəfdədir.

## Fayllar (hamısı bir yerdə deyil)
| Nə | Harada |
|---|---|
| Route | `src/app/oyun/page.tsx` |
| React HUD və vəziyyət maşını | `src/components/game/Game.tsx`, `hud/*` |
| Oyun və render qatı (imperativ three.js) | `src/components/game/scene.ts` |
| 3D hissələr | `src/components/game/gfx/*.ts` |
| Rəf düzümü, kassa və tərəzi koordinatı, çəkili mallar | `src/data/game.ts` |
| Çəki, məbləğ, etiket barkodu (EAN-13) | `src/components/game/weigh.ts` |
| Məhsul məlumatı (ad, qiymət, şəkil) | `src/data/products.ts` |
| Stil | `src/styles/game.css` (aşağı hissə "Oyun ekranı"; yuxarıdakı `.quest*` ana səhifə teaser-idir) |
| Ana səhifədən giriş | `src/components/home/GameTeaser.tsx`, `layout/MegaMenu.tsx` |
| Maskot məlumatı | `src/data/mascots.ts` |
| Saytın səs açarı | `src/lib/pageSound.ts` |
| Yadda saxlama | `src/lib/storage.ts` (`readStorage`, `writeStorage`) |
| Səbət (sayt səbəti) | `src/hooks/useCartActions` |

### `gfx/` modulları
- `kit.ts` – köməkçi alətlər: material fabrikləri, birləşdirilən qutu/geometriya (`sbox`, `sgeo`, `flush`), mətn lövhəsi, seed-li `rng`.
- `textures.ts` – prosedur teksturalar (döşəmə, tavan, divar, pegboard, işıq hovuzları).
- `layout.ts` – divar ölçüləri, toqquşma sahələri (`SOLIDS`), qapı, ödəniş pad-ı, lampa yerləri.
- `environment.ts` – işıqlar, döşəmə, tavan, divarlar, giriş qapıları, toz hissəcikləri.
- `shelves.ts` – qondollar, soyuducular, meyvə qutuları; məhsulların düzülüşü və vurulacaq qutular (hit box).
- `products.ts` – məhsul formaları və etiketləri (`SPEC` real 24 məhsul, `FILLERS` uydurma brendli doldurucu).
- `cart.ts` – səbət modeli və `CartPack` (məhsulları səbətin içinə üst-üstə düşmədən düzür).
- `checkout.ts` – piştaxta, lent, skaner, POS, terminal.
- `scale.ts` – meyvə-tərəvəz tərəzisi: taxta şkaf, tərəzi və ekran, etiket printeri, kisə rulonu, işçi, yaşıl zona; kisə modeli (`buildBag`) və etiket teksturası (`labelTexture`).
- `characters.ts` – kassir və maskotlar.
- `decor.ts` – afişalar, paletlər, küknar, işarələr.
- `sfx.ts` – prosedur WebAudio səsləri (fayl yoxdur).

## Arxitektura
- `scene.ts` oyunun gövdəsidir: renderer, kamera, giriş (klaviatura, siçan kilidi, ekran cövstiki), hərəkət və toqquşma,
  götürmə/atma/geri qoyma, kassa axını. `createGame(options)` qaytarır `GameController`.
- `Game.tsx` React tərəfidir: `phase` (`loading | intro | play | paused | unweighed | won | failed`), səbət, etiketlər (`labels`), taymer, kartlar.
- İkisi arasında rabitə: `GameOptions`-dakı callback-lər (`onHover`, `onInspect`, `onZone`, `onScaleZone`, `onScaleClick`, `onUndo` və s.) və
  `GameController` metodları (`confirm`, `release`, `putBack`, `checkout(lines)`, `weigh(bags)`, `unscan`, `celebrate`, `reset`, `setPaused`, `dispose`).
  Bu API-ni pozmayın, yeni funksiya əlavə edəndə genişləndirin.
- Dev rejimində `window.__game` controller-i açıqdır, `teleport(x, z, yaw, pitch)` test üçündür.

## Render qaydaları (pozmayın)
- Rəng: sRGB çıxışı, ACES tone mapping. Rənglər `kit.srgb()` ilə, rəng teksturaları `sRGBEncoding` ilə.
- Statik həndəsə material üzrə birləşdirilir (draw call azaltmaq üçün). Məhsullar `InstancedMesh` ilə çəkilir.
- Kölgələr statikdir (`autoUpdate=false`), açılışda bir neçə dəfə yenilənir. Dinamik kölgə əlavə etməyin.
- İki keçidli render: dünya səhnəsi, sonra `clearDepth`, sonra overlay səhnəsi (səbət və əldəki məhsul). Bu, rəflərin içindən keçməni önləyir.
- Telefonda yüngül rejim (`lite`): kölgəsiz, daha az piksel.
- Yeni obyekt əlavə edəndə `dispose` etməyi unutmayın (geometriya, material, tekstura, canvas, listener, AudioContext).

## Məlumat modeli
- **Çəkili mal:** `byWeight(id)` – `cat: 'produce'` və ölçüsü kq ilə yazılan məhsul ("1 kq", "1,5 kq"); 1 kq-ın qiyməti `kgPrice(id)` = qiymət ÷ ölçü. Bir ədədin çəkisi `pieceKg(id, key)` (`PIECE_KG` cədvəli ± 14%).
- **Tərəzi:** `SCALE_DESK` (`data/game.ts`), toqquşma və yaşıl zona `layout.ts`-dəki `SCALE`, `SCALE_WORKER`, `SCALE_PAD`.
- **Rəf üzü:** `SHELF_FACES[i] = { kind: 'produce'|'shelf'|'fridge', x, z, facing, length, sign, color, ids }`. `ids` rəfdə real, götürülə bilən məhsullardır.
- **Kassa:** `CHECKOUT = { x: 7.4, z: 7.4 }`. Ödəniş pad-ı `layout.ts`-dəki `PAD`.
- **Məhsul:** `data/products.ts`-dən gəlir (id, ad, qiymət, şəkil). Oyunda görünməsi üçün həm də `gfx/products.ts`-dəki `SPEC`-də forma/ölçü lazımdır.
- Dünya koordinatları: divarlar x ±10.9, z −13.9..11.9, hündürlük 4.2. Oyunçu spawn: (−2.5, 9). Kamera irəli = (−sin yaw, −cos yaw).

## Yeni məhsul əlavə etmək
1. `data/products.ts`-də məhsul olduğundan əmin olun.
2. `gfx/products.ts`-də `SPEC`-ə forma, ölçü, rəng əlavə edin.
3. `data/game.ts`-də hansı `SHELF_FACES[].ids`-ə düşəcəyini yazın.
4. Meyvə-tərəvəzdirsə və çəki ilə satılırsa (`size: '1 kq'`), `PIECE_KG`-yə bir ədədin orta çəkisini yazın.

## Böyütmək üçün tövsiyələr
- `scene.ts` böyükdür (~700 sətir), yeni sistemləri (məs. müştərilər, hədəflər, quest-lər) ayrı modul kimi yazın və controller-ə bağlayın.
- Yeni mühit hissələrini `gfx/` içində `buildXxx(kit)` şəklində yazın ki, `scene.ts` yalnız orkestrasiya etsin.
- Toqquşma üçün `layout.ts`-dəki `SOLIDS`-ə əlavə edin.
- Böyük tekstura və canvas sayına diqqət edin, mobil yaddaşı sərhədlidir.
- Ozio markası çəhrayı qalmalıdır (sayt palitrasına çevirməyin). Saytda yerli `<select>` istifadə olunmur, xüsusi dropdown komponentləri var.

## Test
- Tip və lint: `npx tsc --noEmit`, `npx eslint src/components/game`. (`src/styles` ESLint-dən kənardır.)
- Vizual yoxlama: dev serverdə `/oyun`, `window.__game.teleport(...)` ilə lazım olan yerə keçin.
- Başsız brauzerdə (SwiftShader) performans ölçülmür, yalnız görünüş və axın yoxlanır.

## Hazırkı vəziyyət
- Vizual yenilənmə, yeni HUD, kassa, kassir, maskotlar və səslər tamamdır və commit edilməyib (working tree-də).
- Son halda yoxlanmayanlar: qələbə/səhv kartları, rəfə qaytarma, səviyyələr arası keçid, real cihaz performansı.

## Hədəf: istinad videosu (`gozlenilen-market-oyunu-modeli.mp4`)
Rəhbərlikdən gələn istək: oyunu bu videodakı tipli market oyununa yaxınlaşdırmaq. Video başqa şirkətin demo oyununu (brauzer, 3D, "Korzinka") noutbuk ekranından göstərir.
**Onların brendini, loqosunu, adlarını, teksturalarını və ya modellərini köçürməyin.** Yalnız keyfiyyət səviyyəsinə və mexanikaya baxın, hər şeyi özümüzün (Megastore) və uydurma/lisenziyalı məzmunla edin.

Videoda gördüklərim:
- **Meyvə-tərəvəz:** maili, taxta kənarlı vitrinlərdə yüzlərlə ayrı-ayrı meyvə üst-üstə yığılıb (banan dəstələri, pomidor, kələm, portağal). Hər yığın real görünür, "bir blok" deyil.
- **Çəkiyə görə satış:** məhsul götürəndə "+0,5 kq" kimi çəki seçilir, qiymət "kq üçün" yazılır, iri qiymət lövhələri var.
- **Rəflər:** içkilər (kola, fanta və s.) sıx, hər biri ayrı şüşə, rəfdə qiymət etiketləri, bol çeşid. Düzülüş real market kimi sıx və səliqəlidir.
- **Mühit:** terrakota plitə döşəmə, böyük vitrin pəncərələri və xaricdə küçə görünür, afişalar, tavan işıqları.
- **Səbət:** qırmızı tutacaqlı məftil araba, içinə atılan meyvələr fizika ilə yığılır.
- **Kassa:** qara lent, məhsullar lentdə hərəkət edir, real insan görünüşlü kassir (qırmızı forma), skan lazeri, sağda "Jami" yekunu və skan olunmuş məhsulların siyahısı, ödəniş üsulları (kart və s.), loqolu paket, qəbz ("Korzinka DEMO" tipli, çəki və qiymət sətirləri ilə).
- **HUD:** sol yuxarıda mini xəritə və bölmənin adı, sağ yuxarıda xal sayğacı, məhsul kartı (ad, kq üçün qiymət).
- **NPC-lər:** mağazada müştərilər var (məs. ayaq üstə duran qadın).

Bizimlə əsas fərqlər:
- Bizdə məhsullar tək-tək, qutu və paket formasındadır. Meyvə-tərəvəzdə yığın var, amma çəki seçimi yoxdur.
- Bizdə mini xəritə, xal sayğacı, müştəri NPC-ləri yoxdur.
- Kassa qəbzi və ödəniş üsulu seçimi onlarda daha zəngindir.
- Onlarda fotoreal materiallar və küçə görünüşü var, bizdə üslublaşdırılmış realizm.
