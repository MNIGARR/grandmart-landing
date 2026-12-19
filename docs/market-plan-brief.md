# Böyük market planı: Gemini üçün tapşırıq

Məqsəd: 3D alış-veriş oyunu üçün real böyük supermarketə uyğun **mağaza planı (xəritə)** və **görünüş konseptləri** hazırlamaq.
Bu şəkillər sonra oyunun koduna çevriləcək, ona görə dəqiqlik və ardıcıllıq vacibdir.

## Qaydalar
- Brend: **Megastore** (qırmızı/ağ/sarı palitra). Başqa şirkətin adını, loqosunu və dizaynını istifadə etmə.
- Bütün şəkillər eyni mağazanın hissələri kimi görünməlidir: eyni döşəmə, eyni tavan, eyni rəf üslubu, eyni rəng palitrası.
- Üslub: realistik, parlaq və təmiz supermarket (LED işıqlar, ağ-boz plitə döşəmə, ağ/açıq boz rəflər, qırmızı bölmə lövhələri).
- Mətnlər Azərbaycan dilində olsun (bölmə adları aşağıdakı kimi).

## 1. Əsas çertyoj: yuxarıdan baxış planı (ən vacib)
Tələblər:
- Strogi **yuxarıdan baxış (top-down, orthographic)**, perspektivsiz.
- Ölçü şəbəkəsi: hər kvadrat **2 m × 2 m**. Qıraqlarda sütun hərfləri (A, B, C...) və sətir nömrələri (1, 2, 3...) olsun.
- Mağazanın ümumi ölçüsü: **40 m × 28 m** (təxminən 1100 kv.m). Giriş uzun tərəflərdən birində.
- Hər bölmə fərqli rəngli zona ilə, adı ilə qeyd olunsun.
- Rəf cərgələri (qondollar) düz xətlərlə, aralarında ən azı 2,5 m dəhliz.
- Giriş/çıxış, kassalar, əsas dəhliz oxu və xidmət zonası (qapı) göstərilsin.
- Meyvə-tərəvəz giriş yaxınlığında olsun (real marketdə adətən belədir).
- Kassa zonası çıxışa yaxın: **6 kassa** yan-yana, hər birinin yanında növbə yeri.

Bölmələr (təklif olunan sıra):
1. Meyvə-tərəvəz (girişdən sonra sol)
2. Çörək və qənnadı
3. Süd və süd məhsulları (soyuducu divar)
4. Ət, quş və balıq (soyuducu)
5. Dondurulmuş məhsullar
6. Konservlər, makaron, ədviyyat, yağ
7. Çay, qəhvə, şirniyyat
8. İçkilər (su, şirə, qazlı içkilər)
9. Təmizlik və məişət
10. Şəxsi gigiyena və kosmetika
11. Aksiya zonası (mərkəzdə palletlər)
12. Kassalar

Çıxış formatı: tək yüksək keyfiyyətli şəkil + altda cədvəl (bölmə adı, koordinat aralığı, təxmini ölçü).

## 2. Kamera nöqtələrindən görünüş konseptləri (hər biri ayrı şəkil)
Hamısı gözün hündürlüyündən (1,6 m), geniş kadr:

1. **Giriş:** avtomatik şüşə qapılar, xalça, böyük vitrin pəncərələrindən küçə görünüşü, giriş yanında səbət və arabalar.
2. **Meyvə-tərəvəz bölməsi:** maili taxta vitrinlərdə yığılmış meyvə və tərəvəz (banan, alma, pomidor, xiyar, portağal, kələm), qiymət lövhələri (kq üçün), yuxarıdan işıqlandırma. Çox detallı, yığılmış məhsul hissi.
3. **Quru ərzaq dəhlizi:** hər iki tərəfdə hündür rəflər, sıx düzülmüş müxtəlif qablar, rəf kənarında qiymət etiketləri, yuxarıda asılı bölmə lövhəsi.
4. **İçkilər dəhlizi:** şüşə və qutular, sıra-sıra düzülmüş, qiymət etiketləri.
5. **Soyuducu divar:** süd məhsulları, şüşə qapılı və ya açıq soyuducu rəflər.
6. **Kassa zonası:** 6 kassa, hərəkətli lent, skaner, kassir (uniformada, real insan proporsiyalı), yekun ekranı, kart terminalı, kağız paket, növbə.
7. **Mərkəzi aksiya zonası:** palletlərdə yığılmış məhsullar, böyük aksiya lövhələri.
8. **Tavan və işıqlandırma:** LED panellər, kondisioner cihazları, asılı bölmə lövhələri, kameralar.
9. **Səbət:** qırmızı tutacaqlı məftil alış-veriş arabası, içində məhsullar.
10. **Alıcılar və işçilər:** 3-4 müxtəlif alıcı və rəf yığan işçi (uniformada), real insan proporsiyaları.

## 3. Əlavə: oyun interfeysi konsepti (istəyə görə)
- Mini xəritə (sol yuxarı), cari bölmənin adı, xal sayğacı, məhsul kartı (ad, kq üçün qiymət), çəki seçimi (+0,5 kq düymələri), kassada skan siyahısı və yekun, qəbz.

## Çıxış üçün qaydalar
- Hər şəkli ayrı fayl kimi, aydın adla saxla (`plan-topdown.png`, `giris.png`, `meyve-terevez.png` və s.).
- Şəkillərdə mətn varsa Azərbaycan dilində olsun.
- Plan şəklində heç bir rəf və ya bölmə üst-üstə düşməsin.
- Əgər qərar verməli olduğun yer varsa (ölçü, bölmə sırası), plana və ya cədvələ yaz, sonradan dəyişmək üçün qeyd et.

## Sonrakı addım (Gemini üçün deyil)
Şəkillər hazır olanda Claude ilə birlikdə bunlar çıxarılacaq: koordinat cədvəli, `SHELF_FACES` və `layout.ts` dəyişikliklərinin siyahısı, performans büdcəsi (draw call, tekstura), mərhələ-mərhələ icra planı.
