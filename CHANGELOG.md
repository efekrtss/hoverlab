# Değişiklik günlüğü

## 2.30.0 — Kirscha · Devre modülü
- **Kirscha · Devre** açıldı (Laboratuvar grubunda): breadboard'da devre kur, kablola, güç ver, ölç
  - 830 delikli breadboard: a–e / f–j sütun şeritleri, dört ray; deliğin üstüne gelince bağlı delikler yanar
  - Parçalar: direnç (renk bantlı), potansiyometre, seramik ve elektrolitik kondansatör, bobin, sigorta, akım kaynağı, diyot (1N4148/1N4007/1N5819),
    zener, LED (6 renk), NPN/PNP (2N2222A, 2N3904, BC547B, TIP31C, 2N2907A, 2N3906, BC557B, TIP32C), N/P MOSFET (2N7000, IRLZ44N, IRF540N, BS250, IRF9540N),
    op-amp (µA741, TL081, OP07; çift: LM358, TL072, NE5532, MCP6002), LM393 karşılaştırıcı, 555, 74HC lojik kapılar (00/08/32/86/04/14),
    regülatör (7805/7809/7812/LM1117-3.3), ampul, buzzer, DC motor, 7 parçalı gösterge, basmalı düğme, sürgülü anahtar, LDR, NTC
  - Bütün değerler kullanıcının: SI önekiyle yazılır (4,7k · 100n · 4k7), modeller seçilebilir, β ve eşik gerilimi değiştirilebilir
  - Masa aletleri: DC güç kaynağı (CV/CC), simetrik ± kaynak, pil (7 tür), sinyal üreteci (sinüs/kare/üçgen/testere), multimetre (V⎓, V~, A⎓, A~, Ω),
    iki kanallı tetikli osiloskop (yavaş zaman tabanında yuvarlanan ekran; tepe-tepe, ortalama, etkin değer, frekans)
  - Çözücü: düğüm gerilimi yöntemi (MNA), Newton-Raphson, BDF2 zaman adımı; op-amp kazanç, GBW, yükselme hızı ve ray sınırıyla
  - Denetim: aşırı güç, LED aşırı akımı, ters elektrolitik, gerilim sınırı, beslemesiz entegre, boşta CMOS girişi, kısa devre, akım sınırı
  - 21 hazır modül: RC/RLC/2 katlı pasif filtreler, gerilim bölücü, Sallen-Key alçak/yüksek geçiren, aktif alçak geçiren, çok geri beslemeli band geçiren,
    evirici/evirmeyen yükselteç, integratör, yarım dalga ve köprü doğrultucu, zener, 7805, transistörle LED, ortak emetörlü yükselteç, 555 LED, RC dolma, NAND.
    Ölçü aletleri bağlı gelir; formül tahtadaki güncel değerlerle hesaplanır
  - Frekans cevabı (Bode): genlik ve faz, −3 dB frekansı, bant genişliği
  - Geri al / yinele, dışa / içe aktarma (JSON), kısayollar; "Hesap nasıl yapılıyor?" yan paneli
- 11 yeni test (SI okuma, bölücü, RC, LED, CC, ohmmetre, op-amp kazancı, RC kesim, 555 frekansı, bütün hazır modüller, parça tanımları)

## 2.29.0 — Katyusha · Roket modülü, kalıcı modül adları, TEKNOFEST hazırlık
- **Katyusha · Roket** açıldı (eski "yakında" kartlarının yerine): katı yakıtlı, su roketi ve iki kademeli roket tek modülde
  - 22 sertifikalı motor (A'dan M sınıfına; thrustcurve.org verisi, eğriler sertifikalı toplam itkiye ölçekli)
  - Burun (5 şekil), gövde, kanatçık, malzeme ve et kalınlığından kütle; Barrowman ile basınç merkezi; kalkışta ve yanma sonunda kararlılık payı
  - Bileşen bazlı sürükleme (sürtünme, taban, kanatçık kenarı, transonik dalga) ya da elle Cd; ISA atmosferi, rüzgâr profili
  - 2B RK4 uçuş: rampa çıkış hızı, apoje, Mach, ivme, en uygun motor gecikmesi; motor gecikmesi / apojede / çift ayrılma; iniş hızı ve sürüklenme
  - Su roketi: su ve hava evresi (adyabatik, kısılmalı nozul akışı); kademeli: ayrılma, ateşleme gecikmesi, roket denklemiyle Δv
  - Yan kesit (CG / CP işaretli), 3B atış (alev, paraşütler, iz), grafikler, olay çizelgesi, denetimler ve risk puanı
  - Akıllı tasarımcı: hedef irtifaya en uygun 3 motor; iniş ve model uydu hesabı (iki aşamalı iniş, gereken paraşüt çapı)
  - "Hesap nasıl yapılıyor?" yan paneli: her formül, varsayım ve sınır
- **Kalıcı modül adları:** Queen · Drone, Katyusha · Roket, Aurora · Uçak & VTOL, Selene · Planör, Tessa · Araba, Ada · Robot kol, Nova · Kontrol lab, Atlas · Teori
- **TEKNOFEST hazırlık sayfası:** roket (lise, orta irtifa, yüksek irtifa), İHA (döner, sabit kanat), model uydu, kara aracı.
  Şablonlar kendi modüllerinde kayıtlı; şartname değerleri düzenlenebilir (varsayılanlar örnektir), tasarım anında denetlenir. Resmi araç değildir
- Ortak yan panel (`workshop/drawer.js`); 10 yeni test (motor verisi, Barrowman, enerji korunumu, paraşüt dengesi, su roketi, kademe, model uydu, şablonlar)

## 2.28.0 — kurulabilir uygulama (PWA), sade ana sayfa
- **Kurulabilir uygulama:** Chrome/Edge'de "Uygulamayı yükle" (sol çubukta). Kendi penceresi ve simgesiyle açılır, internetsiz de çalışır
- **Güncellemeler kendiliğinden gelir:** sayfa internet varken her zaman ağdan yüklenir; önbellek yalnız internetsizken kullanılır.
  Uygulama açıkken yeni sürüm yayınlanırsa "Yeni sürüm hazır · Yenile" uyarısı. Önbellek adı build'de sürüm + içerik özetinden üretilir,
  eski önbellekler silinir. Ders PDF'leri önbelleğe alınmaz
- **Ana sayfa sadeleşti:** modül kartları kompakt (simge, ad, etiketler), sayılar ve grafik yalnız İlerlemem'de, dersler kutusu yalnız arama
- "Ücretsiz · kurulum yok · tarayıcıda çalışır" gibi tanıtım yazıları kaldırıldı

## 2.27.0 — pano (dashboard) düzeni: sol çubuk, bento ana sayfa, Kaydedilenler ve İlerlemem
- **Üst menü kalktı, solda koyu simge çubuğu geldi.** Ana sayfa, simülasyon modülleri, laboratuvar, dersler, Kaydedilenler, İlerlemem; altta tema
  (açık/koyu, artık elle seçilebilir) ve dil. Simgenin üzerine gelince adı çıkar. Telefonda çubuk alta iner
- Modül içi bölümler (Simülasyon, Tasarım, Görev, PID…) sayfanın üstünde yapışkan sekme şeridi oldu
- **Ana sayfa bento pano:** karşılama kartı ve "kaldığın yerden devam"; önce simülasyon modülleri, sonra **Roket** grubu
  (model roket, su roketi, kademeli roket; "Yakında", açılamaz), laboratuvar; sayılar ve haftalık çubuk grafik; dersler en altta arama kutusuyla
- **Kaydedilenler:** drone tasarımları ve kaydedilen dersler tek sayfada, sağda koleksiyonlar. Ders sayfalarına "Kaydet" düğmesi
- **İlerlemem:** açılan ders, bakılan cevap, kayıtlı tasarım, aktif gün; haftalık grafik, en çok kullanılan modüller, son etkinlik; isteğe bağlı ad
  (selamlamada kullanılır). Hepsi yalnız tarayıcıda (localStorage)
- Kod: `core/store.js`, `core/theme.js`, `workshop/shell.js`, `widgets.js`, `home.js`, `modules/rocket.js`, `saved.js`, `progress.js`;
  `wsRegister({soon:true})` ile "yakında" modüller; `wsOnPage()` sayfa kancası. Renkler değişmedi (krem / kırmızı / petrol yeşili)

## 2.26.0 — neumorphism tasarım dili ve modüler kod yapısı
- **Yeni görünüm: neumorphism (yumuşak arayüz).** Zemin, kart ve düğmeler marka kremi (#F4EFE7) üzerinde aynı renkte; derinliği
  açık/koyu gölge çifti veriyor. Kartlar, düğmeler, menü ve kartlar kabarık; girdiler, değer kutuları, sekme rayları ve seçili düğmeler gömük.
  Metin, tablo ve grafik içleri düz ve yüksek kontrastlı (dengeli kullanım). Koyu temada aynı dil koyu zeminde (#1F2125)
- Alt bilgi ve açılış ekranı artık zemine uyuyor; logo kabarık bir diskin içinde. Ana sayfa karşılamasındaki işaret de diskte
- **CSS modüler:** tek `style.css` (üst üste binmiş 4 tema bloğu) yerine `src/css/main.css` → `tokens`, `base`, `layout`,
  `components/*`, `modules/*`. Tüm renk ve gölgeler `tokens.css`'te belirteç; `build.mjs` @import'ları tek stil bloğuna gömüyor
- **JS modüler:** `src/js/core/`, `src/js/workshop/`, `src/js/modules/<modül>/` klasörleri. Modüller kendilerini `wsRegister()` ile
  (`core/registry.js`) kendi dosyalarında kaydediyor; `workshop.js`'teki elle tutulan MODULES / WS_ICONS listesi kalktı.
  Yeni modül eklemenin adımları CONTRIBUTING.md'de

## 2.25.0 — konu konu anlatım, şekil, sorular ve konu PDF'leri (1. aşama: 15 ayrıntılı ders)
- **96 konunun her birine** ek anlatım paragrafı ve cevaplı 3 soru (kolay, orta, uygulama); toplam 288 yeni soru. Sorular ve çözümler
  HoverLab tarafından yazıldı. Veri `src/js/topics.js` (LS_TOPIC, LS_FIGS)
- **63 şekil** matplotlib ile çizildi (`scripts/figures.py`, `npm run figures` → `assets/dersler/fig/`): teğet ve Riemann toplamları, Taylor
  polinomları, yörüngeler, alan çizgileri, RC dolması, rezonans eğrileri, özvektörler, en küçük kareler, normal dağılım ve merkezi limit,
  kiriş ve kafes diyagramları, gerilme–şekil değiştirme, standart atmosfer, kaldırma eğrisi, kök yer eğrisi, Bode, Runge olgusu, Euler kararlılığı…
  Etiketler sembol ve sayı; iki dil aynı şekli kullanır
- **Konu PDF'leri:** her konu için Türkçe ve İngilizce ayrı PDF (anlatım, formül, şekil, çözümlü örnek, sorular, ayrı sayfada cevaplar):
  `assets/dersler/konu/<ders>-<no>-<tr|en>.pdf`, 192 dosya. Ders notu PDF'leri de ek anlatım ve şekillerle yeniden üretildi
- Sitede her konu kartının altında "Konu anlatımı · şekil · 3 soru" açılır bölümü ve konu PDF'i bağlantısı

## 2.24.0 — ana sayfa bölüm odaklı; yapay zekâ ve yeni bölümler
- **Ana sayfa bölüm seçimiyle başlıyor:** 32 bölüm 6 alanda (Bilgisayar ve Yapay Zekâ; Elektrik, Elektronik ve Kontrol; Makine, Havacılık ve Ulaşım;
  İnşaat ve Yer Bilimleri; Kimya, Malzeme ve Biyo; Endüstri, Fizik ve Matematik). Bir bölüme tıklayınca dersleri sınıf sınıf açılıyor
- **Atölye araçları bölümlere bağlandı:** her bölüm sayfasında "Atölyede dene" (ör. Kontrol ve Otomasyon → kontrol laboratuvarı, drone, robot kol, araba);
  ana sayfadaki araç kartlarında da ilgili bölümler yazıyor. Araçlar "Tasarım ve simülasyon" ve "Laboratuvar" başlıkları altında
- **10 yeni bölüm:** Yapay Zekâ, Veri Bilimi ve Analitiği, Siber Güvenlik, Bilişim Sistemleri, Kontrol ve Otomasyon, Elektronik ve Haberleşme,
  Biyomühendislik, İmalat, Fizik ve Matematik Mühendisliği; 43 yeni ders (derin öğrenme, doğal dil işleme, bilgisayarlı görü, pekiştirmeli öğrenme,
  üretken yapay zekâ ve büyük dil modelleri, MLOps, kriptografi, modern ve doğrusal olmayan kontrol, kuantum mekaniği …). Toplam 224 ders
- "Dersler" modülünün adı "Bölümler ve dersler" oldu; 64 bölüm rehberi PDF'i

## 2.23.0 — Dersler: bütün mühendislik bölümleri ve ders arama
- **22 mühendislik bölümü, 181 ders:** önce bölüm seçiliyor, sonra dersler 1-4. sınıf olarak listeleniyor. Yeni `src/js/curriculum.js`
  (LS_BRIEF: 166 kısa ders, LS_DEPTS: bölümler). Ders listeleri yerleşik lisans programları referans alınarak derlendi
- **Arama:** üstteki kutudan ders ya da bölüm aranıyor; Türkçe harf yazmadan da buluyor (ör. "isil" → Isıl İşlem), konuların içinde de arıyor
- **Kısa ders sayfası:** tanıtım, ana konular ve "bu dersi alan bölümler". On beş ayrıntılı ders araçları, alıştırmaları ve PDF'leriyle aynı
- **Bölüm ders rehberi PDF'leri:** her bölüm için dört yıllık ders listesi, tanıtımları ve konularıyla (`assets/dersler/bolum-<id>-<tr|en>.pdf`)
- Kurum adları sayfadan ve PDF'lerden kaldırıldı; referans yalnızca içerik hazırlanırken kullanılıyor

## 2.22.0 — yeni logo: kanatlı işaret
- "H" monogramı yerine kanatlı işaret: sol kanat kırmızı, sağ kanat petrol yeşili, arka kenarları tüy tüy; ortada mürekkep renkli gövde
  (koyu temada ve koyu alt bilgide krem). Renkler ve tema aynı
- Açılış ekranında kanatlar üç kez çırpılır; her aşağı vuruşta işaret hafifçe yükselir. Ana sayfadaki büyük işaret iki kez çırpıp
  süzülmeye geçer; menüdeki logonun üzerine gelince bir kez çırpar. "Hareketi azalt" ayarında hepsi durağan
- Favicon ve PDF ders notlarının kapakları yeni işaretle yenilendi
- PDF ders notlarında ODTÜ eşlemesi gösterilmiyor; yalnızca MIT karşılığı (varsa) yazıyor. Sitedeki ders başlığında iki eşleme de duruyor

## 2.21.0 — yeni logo: havada duran "H"
- Kesişen daireler başka bir üniversite logosuna benzediği için kaldırıldı. Yeni işaret "H" monogramı: sol çubuk kırmızı, sağ çubuk
  petrol yeşili, orta çizgi (mürekkep) iki çubuğa da değmeden ortanın üstünde havada asılı; altında soluk gölgesi
- Renkler ve tema aynı. Açılış ekranında çubuklar aşağıdan yükselir, orta çizgi yukarıdan inip yerinde süzülür; ana sayfadaki büyük
  işaret de aynı hareketle gelir ve orta çizgi hafifçe süzülmeye devam eder ("hareketi azalt" ayarında durağan)
- Favicon ve PDF ders notlarının kapakları yeni işaretle yenilendi

## 2.20.0 — yeni marka: kesişen daireler
- **Logo:** kesişen kırmızı (#B83337) ve petrol yeşili (#377873) daireler, kesişimde mürekkep (#17181C). Kelime markası sıkı, kalın grotesk:
  "Hover" kırmızı, "Lab" yeşil. Favicon da yenilendi
- **Renkler tek yerden:** `SITE_BRAND.colors` (src/js/brand.js) sitenin bütün vurgu renklerini, açılış ekranını ve PDF'leri belirliyor
- **Tema:** krem zemin (#F4EFE7) ve mürekkep yazı; birincil vurgu kırmızı, ikincil petrol yeşili; bölüm çizgileri kırmızı-yeşil ayrık.
  Üst menü zemin renginde, alt bilgi mürekkep renginde. Koyu tema aynı paletin açık tonlarıyla
- **Açılış ekranı:** daireler iki yandan kayarak kesişir, kesişim koyulaşır, ardından kelime markası ve slogan gelir
- **Ana sayfa:** sağda büyük marka daireleri (girişte aynı hareketle gelir)
- **PDF ders notları** yeni kapak ve renklerle yeniden üretildi; yazdırılabilir drone raporu da marka renklerine geçti

## 2.19.0 — Dersler: ODTÜ ve MIT müfredatı, PDF ders notları
- **Müfredat referansı:** ders listesi ODTÜ Makine Mühendisliği ve MIT Havacılık ve Uzay Mühendisliği (Course 16) programları referans alınarak
  genişletildi; her dersin başında iki programdaki karşılık gelen ders kodu yazıyor (ör. Statik: ODTÜ ME 205 · MIT 16.001)
- **8 yeni ders (toplam 15):** Olasılık ve İstatistik, Statik, Dinamik, Mukavemet, Termodinamik, Akışkanlar Mekaniği ve Aerodinamik,
  Kontrol Sistemleri, Sayısal Yöntemler. Dersler "Temel bilimler" ve "Mühendislik dersleri" diye iki gruba ayrıldı
- **Yeni etkileşimli araçlar:** basit kiriş tepkileri ve moment diyagramı, Euler / RK4 kararlılık karşılaştırması, ölçüm gürültüsü ve ortalama alma
- **Alıştırmalar:** her derste 3-4 soru, cevaplar "Cevabı göster" ile açılıyor
- **İndirilebilir PDF ders notları:** her ders için Türkçe ve İngilizce A4 PDF (kapak, müfredat tablosu, içindekiler, konu kartları, alıştırmalar,
  ayrı sayfada cevaplar), `assets/dersler/` altında. `npm run pdf` (scripts/lesson-pdfs.mjs) ders verisinden ve marka ayarından üretir
- Notların bu üniversitelerce hazırlanmadığı ve onaylanmadığı hem sayfada hem PDF'lerde belirtiliyor

## 2.18.0 — yeni yazı tipleri
- Başlıklar **Saira Semi Condensed** (dar, sert hatlı, havacılık havası), gövde **IBM Plex Sans**, sayılar ve kod **IBM Plex Mono**.
  Sora, Source Sans 3, JetBrains Mono ve Instrument Serif kaldırıldı; grafiklerdeki tuval yazıları da yeni ailelere geçti

## 2.17.0 — kurumsal tema ve açılış ekranı
- **Açılış ekranı:** girişte lacivert zeminde logo çizilerek belirir, ad ve slogan gelir, ince bir çizgi dolar, sonra ekran yukarı kayar.
  Oturum başına bir kez; tıklayınca ya da Esc/Enter ile geçilir; "hareketi azalt" ayarında kısa ve sade
- **Marka tek yerden:** ad, iki renkli yazılışı, slogan ve logo `src/js/brand.js` içindeki `SITE_BRAND` nesnesinde. Menü, açılış ekranı,
  alt bilgi ve sekme başlığı buradan dolar; logo SVG ya da resim dosyası olabilir
- **Kurumsal tema:** koyu lacivert üst menü (büyük harfli bağlantılar, etkin sekmede alt çizgi), ana sayfada tam genişlik koyu karşılama
  bölümü ve iki eylem düğmesi, büyük harfli bölüm/kart/sayfa başlıkları, keskin köşeler, tam genişlik lacivert alt bilgi

## 2.16.0 — tasarım sadeleştirmesi
- **Ana sayfa:** modüller iki gruba ayrıldı ("Araçlar", "Laboratuvar ve öğrenme"). Kartlardaki çip yığınları tek satırlık özete indi;
  "yeni" rozeti yalnız en son eklenen modülde. Modül menüsü de aynı gruplarla
- **Her modül sayfasının başında konum yolu** ("Atölye › Robot kol"); araba, planör ve robot kol sayfaları artık başlıkla açılıyor.
  Modülün ana adresi açılınca sayfa en baştan başlıyor
- **Daha az gürültü:** büyük harfli minik etiketler normal yazıya döndü; italik ve altı çizili vurgular kaldırıldı (önemli söz yalnız renkle
  ayrılıyor); kart başlıklarındaki süs noktaları ve modül sayfalarındaki tanıtım rozetleri kalktı; sonuç kutularındaki alt yazılar eş aralıklı
  yazıdan gövde yazısına geçti
- **Daha çok boşluk ve daha okunaklı yazı:** gövde yazısı 16 px, yardımcı metinler 13,5 px; kart içi boşluklar, bölüm aralıkları ve giriş
  alanları büyüdü; gölgeler yumuşadı

## 2.15.0 — dersler, 3B simülasyonlar, daha büyük kataloglar
- **Dersler** (`#dersler`, TR/EN): Calculus 1, Calculus 2, Fizik 1 (mekanik), Fizik 2 (elektrik ve manyetizma), Diferansiyel Denklemler,
  Lineer Cebir ve MATLAB / Simulink yardımcısı. 48 konu kartı: kısa anlatım, formül ve çözümlü örnek. Her derste etkileşimli araç: türev ve
  integral gezgini, Taylor serisi, eğik atış, RC devresi, kütle–yay–sönüm, 2×2 matris (determinant, özdeğer, ters)
  - MATLAB yardımcısı, Kontrol laboratuvarında seçili sistem ve PID kazançlarından çalışır bir MATLAB / Octave betiği üretir
- **3B simülasyon** araba, planör ve robot kol modüllerine eklendi (ortak görüntüleyici: `src/js/view3d.js`)
  - Araba: düz yol ve seçilen eğimde rampa; hızlanma, tırmanma, rampada kalma ya da patinaj hesaplayıcıyla aynı kuvvet modelinden
  - Planör: bırakma yüksekliğinden süzülüş, "Termikte dön" ile yatışlı daire ve tırmanma, hız ×1 / ×8 / ×30
  - Robot kol: taban dönüşlü 3B duruş, eklem renkleri güvenlik payını gösterir, al–bırak gösterisi
- **Yeni modüllerde eksikler tamamlandı:** robot kol ve planöre akıllı tasarımcı (kol: en hafif servo takımı; planör: en iyi profil ve kiriş),
  risk puanı çubuğu ve ilgili teori konusuna bağlantı; robot kola besleme gerilimi denetimi (servo yanar / düşük gerilim)
- **Kataloglar büyüdü:** drone parçaları 299 → 528 (87 motor, 74 pervane, 80 batarya, 40 ESC / sürücü, 39 gövde, 50 kontrolcü, 52 sensör…);
  araba 23 motor, 13 sürücü, 23 batarya, 10 kart, 6 hazır tasarım; robot kol 17 servo / step motor, 4 hazır tasarım; uçak ve planörde 16 kanat profili
- Araba hesapları kapalı çözüme geçti (aynı sonuç, çok daha hızlı): akıllı tasarımcı 55 bin birleşimi bir saniyenin altında tarar

## 2.14.0 — araba, planör, robot kol, teorik öğrenme ve hesap düzeltmeleri
- **Arduino / ESP32 araba** (`#araba`, TR/EN): motor, sürücü (L298N, L293D, TB6612FNG, DRV8833, BTS7960), batarya, kart ve tekerlek seçimi.
  En yüksek hız, hızlanma, en dik eğim (tork ya da çekiş sınırlı), çekme kuvveti, çalışma süresi, menzil; kalkış hız–zaman grafiği. Denetimler: sürücü
  akımı, batarya çökmesiyle kartın yeniden başlaması, 9 V pil, aşırı gerilim, patinaj. Risk puanı, akıllı tasarımcı (en hızlı / en iyi tırmanan /
  en uzun süre / en çok yük) ve seçilen sürücüye göre Arduino kodu
- **Planör** (`#planor`): süzülme oranı, en az alçalma, stall, kutupsal eğri, havada kalış, rüzgârda süzülme mesafesi, termikte dönüş ve tırmanma;
  düşük Reynolds sayısı düzeltmesi
- **Robot kol** (`#robotkol`): omuz, dirsek ve bilek torkları, servo güvenlik payı, güvenli yük, erişim alanı, ters kinematik. Çizimde hedef
  sürüklenir; ters kinematikli Arduino kodu üretilir
- **Teorik öğrenme** (`#teori`): altı konu (drone, uçak ve VTOL, kontrol, robot araba, planör, robot kol); her adımda kısa anlatım, formül ve
  "Modülde dene" bağlantısı
- **Hesap düzeltmeleri**
  - Batarya hücre gerilimi eğrisi %10 dolulukta sıçrıyordu (LiPo 0,06 V, Li-ion 0,10 V/hücre): iki parça artık aynı noktada birleşiyor
  - Uçuş sahnesi: heksa/okta pervane arızasında akım, itkiyle aynı oranda düşüyor (karşı motor da kısıldığı için); eğimde gaz telafisi artık
    ek akım çekiyor (önceden ek itki bedavaydı)
  - Görev planlayıcı: tırmanış hover'dan fazla, alçalış az güç harcıyor (momentum teorisi); önceden ikisi de hover gücüyle hesaplanıyordu
  - Kontrol laboratuvarı: ölçüm gecikmesi benzetimde 10 ms'ye yuvarlanıyordu, Bode ise tam değeri kullanıyordu; ikisi artık aynı 2 ms çözünürlükte.
    "Kararsız" etiketi yavaş ama sönümlü tepkilere ve kalıcı sapmaya da veriliyordu; artık yalnız sönmeyen salınım ve kontrolden çıkan çıkışa veriliyor
  - Kalman kodu: MPU-6050 baytları tanımsız sırayla okunabiliyordu (`Wire.read() << 8 | Wire.read()`); sıra kesinleştirildi
- Atölye ana başlığındaki vurgu düz yazıya çevrildi (alt çizgi ve italik kaldırıldı)

## 2.13.0 — atölye ve kontrol laboratuvarı
- **Atölye ana sayfası** (`#atolye`): site artık modül kartlarıyla açılır (Drone, Uçak & VTOL, Kontrol laboratuvarı; yakında: Arduino / ESP32 araba,
  planör, robot kol). Üst menüdeki "Drone | Uçak & VTOL" düğmesi modül menüsüne dönüştü; logo atölyeye götürür. Paylaşılan tasarım bağlantıları
  (`#d-…`) ve bölüm adresleri (`#tasarim`, `#ucus`…) eskisi gibi doğrudan ilgili modülü açar
- **Modül altyapısı** (`src/js/workshop.js`): modül kaydı (`MODULES`), sayfa geçişi ve modüllerin ortak araçları: imleçle değer okunan çizgi grafik,
  kaydırıcı, kontrol listesi ve risk puanı. Yeni modül = bir kayıt + bir sayfa bölümü
- **Kontrol laboratuvarı** (`#kontrol`, TR/EN): PID, LQR, MPC, bulanık mantık ve kayan kipli kontrol aynı sistemde yarışır. Dört sistem: drone yatış
  ekseni, robot araba hızı, dengede duran robot (kararsız), drone irtifası. Senaryo: bozucu, sensör gürültüsü, kumanda sınırı, ölçüm gecikmesi.
  Yükselme, aşım, oturma, bozucu sapması, toparlanma, toplam hata ve kumanda hareketi yan yana; her sütunun en iyisi işaretlenir
  - LQR ve MPC integral durumlu, ayrık Riccati çözümüyle; MPC kumanda sınırlarını bilen sonlu ufuklu eniyileme çözer (sınıra takılmadıkça LQR ile aynıdır)
- **Bode grafiği** (`#bode`): PID + sistem açık çevriminin kazanç ve faz eğrileri; faz payı, kazanç payı, geçiş frekansı, gecikme payı ve öneri
- **Kalman ve tamamlayıcı filtre** (`#kalman`): jiroskop kayması ve ivmeölçer gürültüsüyle açı kestirimi; RMS hatalar yan yana; seçilen ayarlarla
  Arduino / ESP32 + MPU-6050 kodu
- **"Hangi algoritma, ne zaman?"** tablosu: beş algoritmanın çalışma biçimi ve hangi kartta çalışacağı
- Atölye ve kontrol sayfalarında 3B uçuş sahnesi bekletilir (pil ve işlemci harcamaz)
- Yeni testler: matris üsteli, beş denetleyicinin dört sistemde kararlılığı, MPC–LQR eşdeğerliği, Bode gecikme payının benzetimle tutarlılığı,
  Kalman'ın kayma kestirimi, modül adreslerinin bütünlüğü

## 2.12.0 — yeni görünüm, telefon gezinmesi, maliyet kaldırıldı
- **Yeni tema: açık gök mavisi.** Koyu gök mavisi ana vurgu (beyaz yazıyla 5,9:1, WCAG AA), çivit ikincil renk; koyu tema da yenilendi; simge maviye döndü
- **Yeni yazı tipleri:** başlıklarda Sora, gövdede çok okunaklı Source Sans 3, sayılarda JetBrains Mono. Önemli ifadeler
  *Instrument Serif italik* ile vurgulanır (ana başlık, tanıtım metni, kalibrasyon). Grafik ve 3B etiketler de yeni fontlarla
- **Telefon:** üst menü telefonda ekranın altına iner (başparmakla ulaşılır, kaydırılabilir); görünen bölüm menüde vurgulanır.
  Parça satırları telefonda iki satıra bölünür (ad tam görünür); dokunma alanları büyütüldü; iOS'ta alana dokununca yakınlaşma önlendi
- **Tahmini maliyet tamamen kaldırıldı:** özet kutusu, maliyet paneli, akıllı tasarımcıdaki bütçe, karşılaştırma, PDF rapor ve CSV'deki
  fiyat sütunları silindi. Ağırlıklar olduğu gibi duruyor

## 2.11.0 — test standı kalibrasyonu
- **Test standı kalibrasyonu** (TR/EN, Tasarım bölümünde grafiğin altında): kendi motorunun stand ölçümlerini (gaz, itki, isteğe bağlı akım)
  yapıştır ya da CSV/TXT dosyasından yükle. HoverLab Cₚ'yi akıma, Cₜ'yi itkiye uydurur; önceki ve sonraki sapmayı, tam gaz itkisini,
  hover gazını ve uçuş süresini yan yana gösterir. "Kalibrasyonu uygula" ile katsayılar tasarıma yazılır (kaydedilir ve paylaşılır)
- Ayraç olarak `;`, sekme, boşluk ya da virgül; ondalık virgül; gaz için yüzde, 0–1 oran ya da ESC sinyali (1000–2000 µs); itki g, kgf ya da N
- Ölçüm noktaları gaz–itki grafiğinde gösterilir (itki daire, akım kare)
- Uyum kötüyse yönlendirme: birim, pervane ölçüsü, hücre sayısı, KV / Rm / I₀ kontrolü
- Yeni testler: ayrıştırma ve bilinen katsayıların yapay ölçümden geri bulunması

## 2.10.0 — ayrı Uçak & VTOL sayfası ve uçuş animasyonu
- **Ayrı sayfa:** üst menüde "Drone | Uçak & VTOL" geçişi. Uçak ve VTOL artık drone'dan ayrı, kendi başlığı, menü bağlantıları ve panelleriyle
  (adres: `#ucus`). Drone sayfasındaki karşılaştırma ve uygunluk düğmeleri bu sayfada görünmez
- **Uçak ve VTOL uçuş animasyonu** (TR/EN): tasarımdan üretilen 3B model (kanat açıklığı, kiriş, kuyruk, iniş takımı; uçan kanat; VTOL'de kollar,
  kaldırma motorları ve itici pervane) İstanbul sahnesinde uçar. Fizik hesaplayıcıyla aynı: kalkış koşusu ve stall hızının 1,15 katında havalanma,
  tırmanma açısı ve yatışla kumanda, stall uyarısı, yatışla dönüş (ω = g·tan φ / V), batarya tüketimi, iniş değerlendirmesi (yumuşak / sert / kaza,
  suya iniş, tepeye çarpma). Elle atış, otomatik "seyir hızı" gazı, takip ve gözlemci kamerası, tam ekran
- **VTOL:** dikey kalkış ve iniş (irtifa tutan kaldırma motorları, yere yaklaşınca yavaşlama), hızlandıkça kanadın yükü devralması,
  "Uçak moduna geç" / "Hover moduna geç" geçişleri
- **Yalnız İstanbul:** çayır sahnesi kaldırıldı; drone da her zaman İstanbul'da uçar
- Dar ekranlarda üst menü sığacak şekilde sıkılaştırıldı
- Yeni testler: uçak kalkışı, tırmanma ve stall; VTOL dikey kalkış, geçiş, uçak modunda düşen akım ve yumuşak iniş

## 2.9.0 — uçak, VTOL, İstanbul ve yeni tema
- **Uçak ve VTOL** (TR/EN, yeni bölüm): sabit kanatlı uçak ya da quadplane VTOL tasarla. Kanat (açıklık, kiriş, profil), kütle,
  itki sistemi (katalogdan motor, pervane, batarya) ve VTOL için kaldırma motorları. Stall hızı, en uzun süre ve en uzun menzil hızları,
  maksimum hız, tırmanma, süzülme oranı (L/D), uçuş süresi, menzil, kanat yüklemesi, elle atış / pist kalkışı; hıza göre gereken ve mevcut itki grafiği.
  VTOL'de hover gazı ve akımı, dikey kalkış → geçiş → seyir → iniş görevi, drone gibi uçmakla karşılaştırma ve kaldırma düzeneğinin uçuş süresine bedeli.
  Hazır tasarımlar: eğitim uçağı, FPV uçan kanat, motorlu planör, uzun menzil İHA, VTOL
- **"Uçak ve VTOL nasıl uçar?" paneli** (TR/EN): dört kuvvet çizimi, taşıma ve stall, sürükleme kutupsalı, süzülme, iki önemli hız,
  pervanenin ileri hızda itkisi, kalkış, VTOL tipleri ve geçiş; HoverLab'in adım adım nasıl hesapladığı ve sınırları
- **İstanbul sahnesi:** 3B uçuşta "Çayır / İstanbul" seçimi. Boğaz kıyısında park ve rıhtım, asma köprü, karşı kıyıda tepeler ve evler,
  kubbeli camiler, taş kule, adacıkta kule, vapurlar ve martılar (stilize, gerçek ölçekte; internet ya da harita verisi gerekmez). Seçim hatırlanır
- **Yeni tema: turkuaz ve beyaz.** Logo, simge, paylaşım görseli (og.png) ve PDF rapor dahil; açık temada renkler WCAG AA kontrastında, koyu tema da yenilendi
- Yeni testler: uçak hazır tasarımları, stall ve L/D formülleri, girdi temizleme, VTOL hover/seyir/görev

## 2.8.0 — görev planlayıcı ve maliyet
- **Görev planlayıcı** (TR/EN, yeni bölüm): kalkış/tırmanış, seyir, hover, yük bırakma ve alçalış/iniş adımlarıyla görev kur;
  her adımın süresi, gazı, akımı, eğimi ve harcadığı mAh hesaplanır, batarya eğrisi kullanılabilir sınırla birlikte çizilir.
  İleri uçuş ve rüzgâr modeli (T = √(W² + D²); karşı, arka ve yan rüzgâr), batarya boşaldıkça düşen gerilim, 45° eğim sınırı.
  Hazır görevler (kısa tur, teslimat, gözetleme, haritalama), en verimli seyir hızı ve menzil önerisi; görev tarayıcıda saklanır
- **Maliyet ve bütçe** (TR/EN): katalogdaki ~300 parçanın tamamına tahmini fiyat (USD; motor, pervane, batarya ve ESC teknik değerden formülle).
  Özet şeridinde "Tahmini maliyet" kutusu, "Maliyet" paneli: kategori dağılımı, parça fiyat tablosu, kendi fiyatını yazma (tasarımla kaydedilir),
  USD / EUR / TRY ve kur, bütçe hedefi
- Akıllı tasarımcıda "En çok bütçe" sınırı, öneri kartlarında maliyet ve "En ucuz" etiketi
- Karşılaştırmada "Tahmini maliyet" satırı ve "uçuş dakikası başına en ucuz" yorumu
- PDF raporda fiyat sütunu, toplam maliyet ve görev planı; CSV'de birim ve toplam fiyat sütunları
- Yeni testler: fiyat kapsamı, maliyet toplamı, görev fiziği (hover süresiyle tutarlılık, rüzgâr, yük bırakma, başarısızlık durumları), bütçeli tasarımcı

## 2.7.0 — kalite turu
- **Erişilebilirlik (WCAG AA):** açık temada kırmızı, yeşil, turuncu ve turkuaz tonları okunabilirlik eşiğine (4,5:1) göre koyulaştırıldı;
  sayfaya ana bölge (`main`), "İçeriğe geç" bağlantısı, panellerde doğru diyalog yapısı ve odak tuzağı (Tab panelden çıkmaz, kapanınca odak düğmeye döner),
  kaydırılabilir tablo ve kod alanlarına klavye erişimi, boş tablo başlıklarına ekran okuyucu metni eklendi. axe-core denetimi açık ve koyu temada, masaüstü ve 320 px'te ihlalsiz
- **Paylaşım önizlemesi:** `og.png` kapak görseli, kanonik adres, og:url / og:image / Twitter kartı; tema rengi yeni renklerle uyumlu
- Akıllı tasarımcı: "çok ağır" nedeniyle sonuç çıkmadığında açıklama gösterilmiyordu (düzeltildi)
- JavaScript kapalıysa uyarı
- Denetlendi: tüm sekme, şablon, panel ve senaryolarda konsol hatası yok; 320–1280 px arası taşma yok; İngilizce modda çevrilmemiş metin yok;
  tarayıcı deposu kapalıyken, 3B kütüphanesi yüklenemezken, geçersiz girişlerde ve zararlı içe aktarma metninde site çalışmaya devam ediyor

## 2.6.0
- **Tasarım karşılaştırma** (TR/EN): en fazla 3 tasarımı yan yana koyar (ağırlık, itki, itki/ağırlık, hover gazı, uçuş süresi, verim, akım, risk puanı, ana parçalar);
  her satırda en iyi değer işaretlenir, itki eğrileri ve ağırlık çizgileri tek grafikte üst üste çizilir, kısa bir yorum yazılır
- Karşılaştırmaya ekleme: parça listesinin altındaki "+ Karşılaştır", "Tasarımlarım" listesindeki "Karşılaştır", Akıllı tasarımcıda "Karşılaştırmaya ekle" ve "Bu 3 öneriyi karşılaştır"
- Liste dolunca ekranın altında "Karşılaştır (n)" düğmesi çıkar; liste tarayıcıda saklanır
- Kontroller listesi ayrı bir fonksiyona taşındı (karşılaştırma ekranı aynı kuralları kullanıyor)

## 2.5.0
- **Akıllı tasarımcı** (TR/EN): boyut, kullanım amacı (yarış, genel, uzun uçuş, yük taşıma), motor sayısı, en az uçuş süresi, ek yük ve batarya türüne göre
  katalogdaki gövde–motor–pervane–batarya–ESC kombinasyonlarını fizik modeliyle tarar; uyumluluk denetiminden geçen en iyi 3 tasarımı önerir ve tek tıkla yükler.
  Gerçekçilik sınırları: gövde sınıfına göre en büyük kalkış ağırlığı, batarya payı ≤ %50, motor akımı, pervane ucu hızı, batarya C değeri
- **Dışa aktarma:** yazdırılabilir tasarım raporu (PDF olarak kaydedilir: parça listesi, teknik değerler, çalışma noktaları, eğri grafiği, kontroller, uygunluk)
  ve CSV parça listesi (Excel için Türkçede noktalı virgül, İngilizcede virgül ayraçlı)
- Arama sırasında 3B sahne duraklatılır (daha hızlı sonuç)

## 2.4.1
- Depo gizli (private) yapıldı; lisans "Tüm hakları saklıdır" olarak değişti. Sitedeki "açık kaynak" ifadeleri ve kaynak kodu bağlantısı kaldırıldı
- Uygunluk yan sekmesi yalnızca çok geniş ekranlarda (≥1440 px) görünür; içerikle çakışmıyor

## 2.4.0
- **Uygunluk paneli** (yan panel, TR/EN): uçuş riski puanı, "Uçuşa hazır mı?" listesi (gövde, motor, pervane, ESC, kontrolcü, IMU, kumanda bağlantısı, batarya) ve parça uyumu denetimleri:
  gövde ↔ pervane ölçüsü ve kol sayısı, motor ↔ batarya gerilimi, motor ↔ pervane yükü, ESC ↔ motor tipi (fırçalı/fırçasız), batarya ↔ ESC gerilim aralığı,
  ESC kanal sayısı ve akım sınıfı, kontrolcü ↔ ESC yığın ölçüsü, otopilot ↔ GPS, Bluetooth menzili, batarya ağırlık payı, 250 g sınıfı
- Uçuş öncesi kontrol listesi
- Aramada gövdeler en büyük pervane ölçüsü ve kol sayısıyla listeleniyor
- Heksa taşıyıcı şablonu 680 mm gövdeye geçti (550 mm gövdeye 12" pervane sığmıyordu)
- Kontroller listesindeki durum simgeleri yeniden renkli
- Dil düğmesinde bayraklar; sekme başlığı yalnızca "HoverLab"

## 2.3.0
- Yeni ad: **HoverLab** (eski adı İtkiLab)
- İngilizce arayüz: dil düğmesi, tarayıcı diline göre otomatik seçim, İngilizce sayı biçimi, İngilizce ESP32 kod yorumları
- Katalog ~170 → ~300 parça (whoop'tan 12S tarım dronlarına)
- "PID nedir?" paneli: tarihçe (Watt, Maxwell, Minorsky, Ziegler–Nichols), P/I/D'nin anlamı, drone için önemi, canlı P / PD / PID karşılaştırması, ayar adımları ve sık hatalar

## 2.2.1
- Ayarlanabilir maksimum eğim açısı (5–45°) ve isteğe bağlı eğimde gaz telafisi (1/cos θ)
- Kuvvet şeması drone'u gerçek açısıyla çiziyor (önceden 0,8 katı çiziliyordu); itkinin dikey/yatay bileşenleri, θ açısı ve ağırlıkla karşılaştırma gösteriliyor
- Kontroller listesine "eğilme payı": tam gazda irtifa kaybetmeden çıkılabilecek en büyük açı

## 2.2.0
- Yeni görünüm: kırmızı vurgulu tema, Baloo 2 + Nunito yazı tipleri, yuvarlak hatlar, maskot
- Arıza ve güvenlik senaryoları: pervane kırma, güvenli iniş, eve dönüş, sinyal kaybı, düşük batarya inişi, paraşüt; iniş hızı değerlendirmesi
- Drone tipine göre arıza toleransı (kuad 0, heksa 1, okta 2) ve Kontroller listesinde tolerans/paraşüt denetimi
- Katalog 85 → 170 parça; yeni kategori: Güvenlik
- Yeni şablonlar: Heksa taşıyıcı, Okta ağır yük
- 3B: iniş takımı, gimbal, paraşüt, kırık pervane parçaları, takla
- GitHub Pages'te yayın: https://efekrtss.github.io/hoverlab/

## 2.1.1
- Kök `index.html` artık tek başına çalışıyor (zip içinden ya da önizlemede açılınca bozuk görünme sorunu giderildi); kaynaklar `src/` altına taşındı

## 2.1.0
- PID ayar laboratuvarı: tek eksen simülasyonu, otomatik ayar, ESP32 + MPU-6050 kod üretici
- Kayıtlı tasarımlar ve paylaşım bağlantısı
- Hafif mod (zayıf cihazlarda kendiliğinden)
- Grafikte fareyle değer okuma, sekmelerde klavye ile gezinme
- İçe aktarılan ve paylaşılan verilerin doğrulanması
- Açık kaynak yapı: ayrı dosyalar, testler, GitHub Pages iş akışı, tek dosya derleyici

## 2.0.0
- Bileşen kataloğu ve arama
- Yeniden tasarlanan arayüz ve 3B sahne (gölgeler, burgulu pervaneler, sahne objeleri)

## 1.0.0
- İlk sürüm: itki hesaplayıcı ve dikey uçuş simülasyonu
