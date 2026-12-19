# Böyük market: koordinat spesifikasiyası (40 m × 35 m)

Mənbə: `docs/market/plan-topdown.jpg` (Gemini planı, 40 × 28 m) və sonrakı qərarlar. Plan 40 × 35 m-ə genişləndirilib (əlavə 7 m).
**Rəqəmlər şəkildən piksel ölçüsü ilə çıxarılıb, sonra qərarlara görə yenidən hesablanıb; dəqiqlik təxminən ±0,5 m-dir.** Şəkil yalnız ümumi baxışdır, **bu sənədin koordinatları əsasdır** (bəzi bölmələr planda fərqli yerdədir).

## 1. Koordinat sistemi
Mərkəz mağazanın ortasıdır (`0, 0`). Qərb `−x`, şərq `+x`, şimal `−z`, cənub `+z` (giriş divarı cənubdadır, mövcud kodla eyni istiqamət).

- Daxili ölçü: **x −20 … +20, z −17,5 … +17,5**, hündürlük **4,2 m**.
- Sahə **1400 kv.m**. Mövcud oyun (x ±10,9, z −13,9 … 11,9) təxminən 562 kv.m-dir, yəni təxminən **2,5 dəfə böyük**.
- Gəzmə sürəti 4,4 m/s: girişdən ən uzaq künc (təxminən 45 m) təxminən 10 saniyə.

## 2. Giriş və başlanğıc
- Qapı cənub divarında: **x 9 … 12,7** (mərkəz **10,85**), `z = 17,5`, hündürlük 2,75 m. Şüşə sürüşən qapılar, yaxınlaşanda açılır.
- Qapı iki zolaqdır: **şərq yarısı GİRİŞ (yaşıl), qərb yarısı ÇIXIŞ (qırmızı)**, ortada sabit dirək; içəridə z 12,8 … 15,4 arası polad məhəccər zolaqları ayırır (`DIVIDER`), yerdə yaşıl/qırmızı oxlar. Üç kassa (x 0,5; 2,75; 5,0) nömrəlidir, üstündə asma "KASSALAR" lövhəsi var.
- Oyunçu başlanğıcı: **giriş zolağının ortası (11,78; 15,5), şimala baxır (`yaw = 0`)** (məhəccər qapının ortasında olduğu üçün 10,85-dən köçürüldü). `reset` də eyni yerə qaytarır.

## 3. Bölmələr (oyun koordinatları, metr)
| # | Bölmə | x aralığı | z aralığı | Qeyd |
|---|---|---|---|---|
| 1 | Süd və süd məhsulları | −20 … −10 | −17,5 … −7,5 | qərb divarı və şimal küncü, soyuducu divar, mərkəzdə 2 soyuducu adası |
| 2 | Ət, quş və balıq | −10 … 6 | −17,5 … −13,8 | soyuducu piştaxta, şimal divar boyu |
| 3 | Xidmət (arxa) qapısı | −7,8 … −6,2 | z = −17,5 divarı | işçi qapısı |
| 4 | Anbar və texniki otaq | 12 … 20 | −17,5 … −11,8 | bağlıdır, oyunçu girə bilməz |
| 5 | Dondurulmuş məhsullar (2 ada) | −6,8 … 3,4 | −11,3 … −8,7 | qalınlıq 2,6 m |
| 6 | Çörək və qənnadı | −20 … −11,1 | −7,5 … 2 | qərb divar boyu |
| 7 | Meyvə-tərəvəz, **A bloku** | −20 … −11,1 | 2 … 17,5 | qərb divar, cənub-qərb künc, maili vitrinlər |
| 7b | Meyvə-tərəvəz, **B bloku** | −11,1 … −2 | 12,5 … 17,5 | cənub divar boyu, kassa tərəfə uzanır |
| 8 | **Bakaleya və ədviyyat** (yeni 4-cü ada) | −8,6 … 3,4 | mərkəz −5,5 (−6,2 … −4,8) | düyü, un, şəkər, yarma, yağ, ədviyyat |
| 9 | Konserv və makaron | −8,6 … 3,4 | mərkəz −1,6 (−2,3 … −0,9) | uzun ada |
| 10 | Çay, qəhvə, şirniyyat | −8,6 … 3,4 | mərkəz 2,3 (1,6 … 3,0) | uzun ada |
| 11 | İçkilər | −8,6 … 3,4 | mərkəz 6,2 (5,5 … 6,9) | uzun ada |
| 12 | Aksiya zonası | 6,5 … 10,5 | −3 … 8 | paletlər |
| 13 | Təmizlik və məişət | 13 … 20 | −11,8 … −0,5 | şərq divar rəfi və 1 ada |
| 14 | Şəxsi gigiyena və kosmetika | 13 … 20 | −0,5 … 11,7 | şərq divar rəfi və 1 ada |
| 15 | Kassalar (3 kassa) | −1,2 … 6,8 | 12,8 … 16,6 (növbə sahəsi 10,9 … 12,8) | 2 kassirli (dekor), 1 özünəxidmət (oynanan) |
| 16 | Giriş / çıxış (lobbi) | qapı x 9 … 12,7 | z = 17,5 | giriş qarşısındakı açıq sahə |
| 17 | Müştəri xidmətləri | 13 … 19 | 11,7 … 14,5 | piştaxta |
| 18 | Səbət və arabalar | 13,5 … 20 və 5 … 7 | 14,5 … 17,5 | qapının hər iki tərəfində |

Şimal küncündə x 6 … 12, z −17,5 … −11,8 arası boş dəhliz kimi qalır (arabalar, paletlər üçün).

### Dəhliz qaydası: hər yerdə 2,5 m (təsdiq olunub)
Rəf adasının qalınlığı 1,4 m (uc qapaqları ilə təxminən 1,6 m). **Şimaldan cənuba (z oxu):**

| z aralığı | Nə |
|---|---|
| −17,5 … −13,8 | Ət, quş və balıq |
| −13,8 … −11,3 | dəhliz 2,5 m |
| −11,3 … −8,7 | Dondurulmuş adaları |
| −8,7 … −6,2 | dəhliz 2,5 m |
| −6,2 … −4,8 | **Bakaleya adası** (mərkəz −5,5) |
| −4,8 … −2,3 | dəhliz 2,5 m |
| −2,3 … −0,9 | Konserv və makaron adası (mərkəz −1,6) |
| −0,9 … 1,6 | dəhliz 2,5 m |
| 1,6 … 3,0 | Çay-qəhvə-şirniyyat adası (mərkəz 2,3) |
| 3,0 … 5,5 | dəhliz 2,5 m |
| 5,5 … 6,9 | İçkilər adası (mərkəz 6,2) |
| 6,9 … 12,8 | geniş əsas dəhliz (5,9 m), kassa növbəsi də burada |
| 12,8 … 17,5 | Kassalar və Meyvə-tərəvəz B bloku |

**Şərq-qərb istiqamətində:**
- Qərb bölmələri (Çörək, Meyvə-tərəvəz A, x ≤ −11,1) ilə adalar (x = −8,6) arasında **2,5 m**.
- Adaların şərq ucu (x = 3,4, uc qapaqları ilə 4,0) ilə Aksiya zonası (x = 6,5) arasında **2,5 m**.
- Aksiya (x = 10,5) ilə şərq bölmələri (x = 13) arasında **2,5 m**.
- Adaların uzunluğu 12 m-dir (mövcud qondolların uzunluğu ilə eyni).
- Şərq bölmələrinin (Təmizlik, Gigiyena) eni 7 m: divar rəfi (0,6) + dəhliz (2,5) + bir ada (1,4) + dəhliz (2,5).

## 4. Kassalar (3 kassa: 2 kassirli, 1 özünəxidmət)
- x mərkəzləri: **0,5; 2,75; 5,0** (aralıq 2,25 m), z ≈ **12,8 … 16,6**, cənubda çıxışa yaxın 0,9 m boşluq. Alıcılar şimaldan (əsas dəhlizdən) gəlir, çıxış cənubdadır (girişə doğru).
- **x = 0,5 və x = 2,75: kassirli adi kassalar** (piştaxta, lent, skaner, kassir). Burada kassir və növbə NPC-ləri dekor kimi işləyir, oyunçu bu kassalardan istifadə etmir.
- **x = 5,0: özünəxidmət kassası (oynanan kassa).** Kassir yoxdur. Oyunçu öz məhsullarını özü skan edir və özü ödəyir. Qurğunun tərkibi: skaner, paketləmə (bagging) sahəsi, toxunma ekranı (məhsul siyahısı və yekun), ödəniş terminalı (kart/NFC), qəbz printeri, yuxarıda "Özünəxidmət" lövhəsi və işıq siqnalı.
- Ödəniş sahəsi (sarı zona) özünəxidmət kassasının qarşısında (şimal tərəfdə): **x təxminən 4,3 … 5,9, z 10,9 … 12,4**, oyunçu cənuba baxır.
- **Özünəxidmət axını (təklif):** oyunçu pad-a gəlir, "Skan etməyə başla" edir; arabadakı məhsullar bir-bir skanerə aparılır (əvvəlcə avtomatik animasiya, istəyə görə sonra əl ilə: məhsulu seç və skanerə yönəlt); ekran siyahını və yekunu göstərir; oyunçu ödəniş üsulunu seçir (kart/nağd); qəbz çıxır (qəbz mexanikası); "Yeni alış-veriş" və ya mağazada qalmaq. Səhv hallar: skan olunmamış məhsul, geri qoymaq.
- **Mövcud köhnə kassa** (kassirli, lentli) müvəqqəti olaraq 1-ci işdə x = 2,75, z 12,8 … 16,6 nöqtəsində qalır ki, oyun işləsin. Özünəxidmət kassası ayrı mərhələdir (8-ci bölmə). Mövcud kodda kassa piştaxtası x oxu boyu uzanır (`CHECKOUT = { x: 7.4, z: 7.4 }`, `TILL_X`, `PAD`); yeni quruluşda z oxu boyu uzanacaq, ona görə kassa modeli (`gfx/checkout.ts`) fırlanmalı və skan animasiyasının koordinatları birlikdə uyğunlaşdırılmalıdır.

## 5. Mövcud məhsulların bölmələrə bölüşdürülməsi (təklif)
| Bölmə | Real məhsul id-ləri |
|---|---|
| Süd | `qaymaq-qatiq`, `akadia-feta` |
| Ət, quş | `shirvan-file`, `shirvan-quarters` |
| Meyvə-tərəvəz | `apple`, `banana`, `tomato`, `orange` |
| Konserv/makaron | `ankara-spaghetti`, `barilla-fettuccine` |
| Çay, qəhvə, şirniyyat | `final-tea`, `nescafe-classic-jar`, `zira-fig`, `merci` |
| İçkilər | `borjomi`, `natura-pomegranate` |
| Təmizlik | `fairy`, `chaika`, `aura-towel`, `sun-dispenser` |
| Şəxsi gigiyena | `gliss-liquid-silk`, `rexona-invisible`, `pure-sense-soap`, `garnier-color` |
| Bakaleya, çörək, dondurulmuş, aksiya | hələlik dekor/filler; sonra saytın kataloqundan (`cat: 'grocery'`, `'bakery'`, `'frozen'` və s.) məhsullar əlavə olunacaq |

Mövcud 4 mərhələnin siyahıları bu məhsullarla qalır, gameplay pozulmur.

## 6. Kodda dəyişəcək yerlər
- `gfx/layout.ts`: `INNER = { x0: -20, x1: 20, z0: -17.5, z1: 17.5, h: 4.2 }`; `BOUNDS` (`INNER`-dən oyunçu üçün təhlükəsiz məsafə ilə); `DOOR = { x0: 9, x1: 12.7, h: 2.75 }`; `SOLIDS` (yalnız mövcud fiziki obyektlər; anbar bağlı sahə kimi); `LAMP_X`, `LAMP_Z`, `LAMP_LEN`; `TILL_X`, `PAD`.
- `src/data/game.ts`: `CHECKOUT`, `SHELF_FACES`. **Qeyd:** `facing` yalnız `'+x' | '-x' | '+z'` dəstəkləyir. Adalar x boyu uzandığı üçün `'-z'` də lazımdır (ya da rəf geometriyasının oxlara görə fırlanması).
- `gfx/environment.ts`: döşəmə, tavan, divarlar, giriş qapıları, kənar fon, toz hissəcikləri, işıq sıraları.
- `gfx/shelves.ts`: adaların və divar rəflərinin düzülüşü, yeni `facing`.
- `gfx/checkout.ts`: 3 kassa (2 kassirli dekor, 1 özünəxidmət oynanan), piştaxtanın z oxuna fırlanması; özünəxidmət qurğusunun yeni modeli (skaner, bagging sahəsi, ekran, terminal, printer).
- `gfx/decor.ts`: posterlər, lövhələr, paletlər, küknar yeri.
- `gfx/characters.ts`: maskot yeri və (sonra) müştəri NPC-ləri.
- `scene.ts`: spawn `(10,85; 15,5)` və `reset`, yeni sərhədlər, pad yeri, qapı yaxınlıq animasiyası.
- Köhnə ölçülərin sərt yazıldığı digər yerlər (məs. `10.9`, `13.9`, `11.9`, kölgə kamerasının sərhədləri, döşəmə və tavan tekstura ölçüləri) tapılıb yenilənməlidir.

## 7. Performans: ən vacib risk
- Sahə 2,5 dəfə böyükdür, rəf sayı təxminən 3 dəfə artacaq.
- **Hazırda statik həndəsə material üzrə bütün mağaza boyu birləşdirilir** (`kit.flush`). Kamera arxasında qalan hissələr çəkilməkdən qurtulmur (frustum culling işləmir). Böyük mağazada hər bölmə üçün ayrı birləşdirmə (chunk) lazımdır.
- **Kölgə:** indi bir istiqamətli işıq və statik kölgə xəritəsi (3072 × 3072) var. 40×35 m sahə üçün eyni xəritənin keyfiyyəti düşür. Ölçülərək tənzimlənməlidir: kölgə dinamik edilməməlidir; ya bölmələr üzrə kölgə, ya da döşəmə AO decallarına daha çox güvənmək.
- **Tekstura yaddaşı:** hər yeni məhsul və doldurucu etiketi canvas tekstura yaradır. Telefonda (`lite` rejimi) azaltmaq lazımdır.
- Məhsul `InstancedMesh`-ləri bölmə üzrə bölünməlidir.
- Real cihazda FPS ölçmək məcburidir (başsız brauzer ölçmür).

## 8. İcra sırası

### Oyun istiqamətinin dəyişməsi
Oyun **mərhələsiz və siyahısız simulyasiyaya** çevrilir: oyunçu real market kimi sərbəst gəzir, istədiyi məhsulu götürür, kassada ödəyir. Ən vacib olan **real market hissidir: bölmələr, rəflər, çoxlu real məhsul və müştəri NPC-ləri.**
- `GAME_LEVELS`, alış-veriş siyahısı, mərhələ keçidi və "dəqiq siyahı" yoxlaması gələcək simulyasiya rejimində lazım olmayacaq. **Bu işdə onlara toxunma, silmə**; indiki kod müvəqqəti işləməyə davam edir. Simulyasiya rejiminə keçid ayrı mərhələdir (3-cü mərhələ, aşağıda).
- Bu işin qəbul meyarı artıq "4 mərhələni başdan sona oynamaq" deyil. Yeni meyar: **hər rəfdəki real məhsul götürülə bilir, arabaya düşür, kassada skan olunur** (kassa tək kassa olaraq müvəqqəti qalır).
- Məhsul seçimi: siyahı olmadığı üçün rəflər **saytın kataloqundan (`data/products.ts`, təxminən 300 məhsul) real məhsullarla** doldurulmalıdır (kateqoriyaya görə), yalnız dekor/fillerlə yox. Hər məhsulun forması (`SPEC`), şəkli və qiyməti olmalıdır. Tekstura yaddaşına diqqət: şəkilləri tənbəl (lazy) yüklə, `lite` rejimdə sayı azalt.

### Birinci iş: 1-ci və 2-ci mərhələ birlikdə (təsdiq olunub)
1. **Qabıq:** 40 × 35 m divarlar, döşəmə, tavan, giriş qapısı, spawn, toqquşma, anbar bağlı sahə, işıq sıraları, kölgə kamerası.
2. **Rəflər və bölmələr:** 9 bölmə (adalar, divar rəfləri, soyuducular, meyvə-tərəvəz), `SHELF_FACES`, `'-z'` dəstəyi, bölmələr üzrə birləşdirmə (chunk), kataloqdan real məhsullarla doldurma.
3. **Müvəqqəti kassa:** köhnə tək kassa yeni yerə (x = 2,75, z 12,8 … 16,6) köçürülür, götür → arabaya at → skan axını işləməlidir.
- **Ara yoxlama:** qabıq bitəndə `npx tsc --noEmit`, `npx eslint src/components/game`, gəzmə və spawn/reset yoxlaması; rəflərdən sonra yenidən.

### Sonrakı mərhələlər (ayrı-ayrı, hər birindən sonra dayan)
3. **Simulyasiya rejiminə keçid:** siyahı və mərhələlər çıxarılır; sərbəst alış-veriş, kassada ödəniş, qəbz, "Yeni alış-veriş". Taymer/ulduz/xal nəyə çevrilir, bu mərhələdə qərar verilir.
4. **Müştəri NPC-ləri** (prioritet yüksəkdir, çünki "real market" hissi buradan gəlir): rəflər arasında gəzən, səbət gəzdirən, kassada növbə duran müştərilər; rəf yığan işçi. Performans və toqquşmadan yayınma əvvəlcədən planlanmalıdır.
5. **3 kassalı dizayn və özünəxidmət kassası:** 2 kassirli kassa (dekor, NPC müştərilərlə), 1 özünəxidmət kassası (oynanan): skan, ödəniş (kart/nağd), qəbz. Bu mərhələ 3-cü mərhələ (simulyasiya rejimi, qəbz) ilə sıx bağlıdır, birlikdə planlaşdırılmalıdır.
6. **Meyvə-tərəvəz və vizual sıxlıq:** yığılmış meyvələr, maili vitrinlər, çəki ilə satış.
7. **Digər mexanikalar:** mini xəritə, xal (bax 3-cü mərhələ), qəbzin tam versiyası.
Hər addımdan sonra `tsc`, `eslint` və vizual yoxlama.

## 9. Qərarlar (hamısı təsdiq olunub)
- Sahə: **40 × 35 m** (əlavə 7 m: 3,9 m yeni 4-cü ada, 3,1 m kassalar qarşısında geniş dəhliz).
- Plan və ölçülər (±0,5 m) uyğundur.
- Kassa sayı: 3. **İkisi kassirli (dekor), biri özünəxidmət kassasıdır (oynanan): oyunçu məhsulları özü skan edib özü ödəyir.**
- Dəhliz eni: **2,5 m** hər yerdə.
- Divar hündürlüyü: **4,2 m**.
- Yeni mexanikalar: çəki, mini xəritə, xal, NPC, qəbz.
- Xal: ulduzlara **əlavə** olunur (ulduzlar saxlanılır, vaxt və dəqiqlik əsasında xal hesablanır).
- Meyvə-tərəvəz girişə yaxındır (L formalı bölmə).
- Çörək, dondurulmuş və bakaleya üçün məhsullar saytın kataloqundan götürülə bilər.
- **1-ci və 2-ci mərhələ birlikdə icra olunur.**
- **Oyun mərhələsiz simulyasiyaya çevrilir (siyahı və mərhələlər yoxdur); əsas prioritet real market hissidir: bölmələr, rəflər, çoxlu real məhsul, NPC-lər.**

## 10. Referans şəkillər (`docs/market/`)
Şəkillərdən yalnız kompozisiya, sıxlıq, rəng və obyekt növləri götürülür. **Yazılar, loqolar, qiymətlər və kassa nömrələri səhvdir, istifadə olunmur.** Loqo üçün yalnız `public/brand/megastore-logo.png`.

| Fayl | Nəyə görə |
|---|---|
| `plan-topdown.jpg` | ümumi baxış (40×28 planı; koordinatlar bu sənəddədir) |
| `ref-giris.jpg` | giriş zonasının və arabaların düzülüşü |
| `ref-meyve-terevez.jpg` | maili taxta vitrinlər, yığılmış məhsul, tərəzi |
| `ref-quru-dehliz.jpg` | rəfin sıxlığı, qiymət zolaqları, asılmış lövhə |
| `ref-kassa.jpg` | kassa piştaxtası, lent, nömrə dirəkləri (şəkildə 6 kassa var, bizdə 3 olacaq) |
| `ref-hud.jpg` | HUD konsepti: mini xəritə, siyahı, çəki paneli (büdcə yoxdur) |
