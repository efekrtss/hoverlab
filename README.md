# HoverLab

**Drone'unu tasarla, uçur, ölç, PID'ini ayarla.**

**Canlı site:** https://efekrtss.github.io/hoverlab/

HoverLab, tarayıcıda çalışan bir drone tasarım aracıdır. Bileşenleri seçersin; itki, akım, hover gazı ve uçuş süresi anında hesaplanır. Drone aynı fizikle 3B sahnede uçar. PID laboratuvarı tasarımına göre kazanç önerir ve ESP32 + MPU-6050 başlangıç kodu üretir.

Sunucu ya da veritabanı yoktur. Kök klasördeki `index.html` tek başına çalışan hazır sayfadır: çift tıklayıp açman yeterli.

## Özellikler

- **Drone'unu oluştur:** 500'den fazla parçalık katalogda arama (motor, pervane, batarya, ESC/sürücü, kontrolcü, sensör, video, alıcı). Motor, pervane ya da batarya eklenince teknik değerler kendiliğinden dolar; ağırlıkları kendi ölçtüğün değerle değiştirebilirsin.
- **Uygunluk ve uçuş riski:** yan panelde risk puanı, eksik parça listesi ve parça uyumu denetimleri (gövde–pervane, motor–batarya, ESC–motor tipi, batarya–ESC gerilimi, kanal sayısı, yığın ölçüsü, GPS…) ile uçuş öncesi kontrol listesi.
- **Akıllı tasarımcı:** hedefini seç (boyut, kullanım, uçuş süresi, yük); katalogdan en uygun 3 drone'u fizik modeliyle kurar ve tek tıkla yükler.
- **Karşılaştırma:** en fazla 3 tasarımı yan yana koy; en iyi değerler işaretlenir, itki eğrileri üst üste çizilir.
- **Görev planlayıcı:** kalkış, seyir, hover, yük bırakma ve iniş adımlarıyla görevini kur; rüzgâr dahil batarya tüketimini, kalan kapasiteyi ve görevin tamamlanıp tamamlanmadığını gör. En verimli seyir hızını ve menzili önerir.
- **Atölye:** site modül kartlarıyla açılır; üst menüden Drone, Uçak & VTOL, Kontrol laboratuvarı, Araba, Planör, Robot kol ve Teorik öğrenme arasında geçilir.
- **Kontrol laboratuvarı:** PID, LQR, MPC, bulanık mantık ve kayan kipli kontrolü aynı sistemde (drone yatış ekseni, robot araba, dengede duran robot, irtifa) karşılaştır; Bode grafiğinde faz ve kazanç payını gör; Kalman / tamamlayıcı filtreyi dene ve MPU-6050 kodunu al.
- **Arduino / ESP32 araba:** motor, sürücü, batarya ve tekerlek seç; hız, tırmanma, çekiş ve çalışma süresi hesaplanır, sürücü ve batarya sınırları denetlenir, akıllı tasarımcı 3 araba önerir, Arduino kodu üretilir.
- **Planör:** süzülme oranı, en az alçalma, kutupsal eğri, havada kalış ve termikte tırmanma.
- **Robot kol:** eklem torkları, servo güvenlik payı, erişim alanı ve ters kinematik; hedefi sürükle, kodu al.
- **Dersler:** Calculus 1-2, Fizik 1-2, diferansiyel denklemler, lineer cebir ve MATLAB / Simulink yardımcısı; çözümlü örnekler ve etkileşimli araçlar.
- **3B simülasyon her modülde:** drone ve uçağın yanında araba (rampa sürüşü), planör (süzülüş ve termik) ve robot kol (3B duruş).
- **Teorik öğrenme:** her modülün arkasındaki fizik, kısa adımlar ve formüllerle.
- **Uçak ve VTOL:** sabit kanatlı uçak ya da dikey kalkışlı quadplane tasarla; stall hızı, seyir ve maksimum hız, süzülme oranı, uçuş süresi, menzil ve VTOL görevi hesaplanır. "Nasıl çalışır?" paneli fiziği ve hesap adımlarını formüllerle anlatır.
- **Ayrı Uçak & VTOL sayfası:** üst menüden geçilir; uçağın ya da VTOL'ün kendi 3B uçuş animasyonu var: kalkış koşusu, stall, yatışla dönüş, dikey kalkış ve uçak moduna geçiş.
- **İstanbul sahnesi:** drone ve uçaklar Boğaz kıyısında uçar: köprü, camiler, vapurlar, martılar.
- **Rapor:** tasarımı PDF rapor ya da CSV parça listesi olarak indir (fiyatlar ve görev planı dahil); okul ve yarışma raporlarına doğrudan eklenir.
- **Hesaplar:** itki/ağırlık oranı, hover gazı, hover uçuş süresi, gaz–itki–akım eğrisi, ESC ve batarya yük kontrolleri, gerilim düşümü, pervane ucu hızı.
- **3B uçuş sahnesi:** gaz ve eğim kontrolü, takip ve gözlemci kamerası, itki okları, zayıf cihazlar için hafif mod. Model listendeki parçalara göre değişir (kamera, GPS, anten, batarya boyu).
- **Arıza ve güvenlik senaryoları:** pervane kırma, güvenli iniş, eve dönüş, sinyal kaybı (yerinde in / eve dön / motorları kapat), düşük bataryada otomatik iniş ve paraşüt. Sonuç drone tipine göre değişir: kuad tek pervane kaybında düşer, heksa 1, okta 2 kaybı tolere eder.
- **İki dil:** Türkçe ve İngilizce arayüz; sağ üstteki düğmeyle değişir, tarayıcı diline göre otomatik seçilir. Çeviriler `src/js/i18n.js` içinde.
- **PID ayar laboratuvarı:** tek eksen (roll) simülasyonu; ağırlık merkezi kayması, rüzgâr darbesi, sensör gürültüsü ve gecikmesi dahil. Otomatik ayar, ESP32 kod üretici ve PID'i tarihçesinden ayar adımlarına kadar anlatan açılır panel ("PID nedir?").
- **Kaydet ve paylaş:** tasarımlar tarayıcıda saklanır; bağlantı ya da metin olarak paylaşılır. Hiçbir veri sunucuya gitmez.

## Hızlı başlangıç

```bash
git clone https://github.com/efekrtss/hoverlab.git
cd hoverlab
# index.html'i tarayıcıda aç. Hepsi bu.
# Geliştirirken src/index.html'i aç: kaynak dosyaları doğrudan yükler.
```

Testleri çalıştırmak ve tek dosyalık sürüm üretmek için Node.js 18+ gerekir (ek paket yok):

```bash
npm test          # fizik modeli testleri
npm run build     # src/ → index.html (yayın sayfası) ve dist/hoverlab-offline.html (internetsiz)
npm run pdf       # Dersler → assets/dersler/<ders>-<tr|en>.pdf (Chrome gerekir; ders içeriği değişince çalıştır)
```

## Yayına alma

**GitHub Pages:** Depoyu GitHub'a yükle, *Settings → Pages → Deploy from a branch → `main` / `(root)`* seç. Kök `index.html` hazır olduğu için derleme gerekmez. `.github/workflows/ci.yml` her gönderimde testleri çalıştırır ve `index.html`'in güncel olduğunu kontrol eder.

**Netlify / Cloudflare Pages:** Klasörü olduğu gibi sürükle-bırak; derleme komutu gerekmez.

Kendi kopyanı yayınlıyorsan `src/js/app.js` başındaki `SITE_URL` ve `REPO_URL` değerlerini doldurup `npm run build` çalıştır: paylaşım bağlantıları doğru adrese gider, alt bilgide kaynak kodu bağlantısı görünür.

## Klasör yapısı

```
index.html              Yayın sayfası (üretilir; doğrudan düzenleme)
sw.js, manifest.webmanifest  Kurulabilir uygulama (PWA) dosyaları (üretilir; kaynak src/pwa/)
src/pwa/                sw.js (service worker şablonu), manifest.webmanifest
assets/app/             Uygulama simgeleri (icon.svg kaynak; 512/192/180 px PNG)
src/index.html          Geliştirme sayfası: kaynakları ayrı ayrı yükler
src/css/main.css        Stil giriş dosyası: aşağıdaki katmanları sırayla @import eder
src/css/tokens.css      Renk, neumorphism gölgeleri, köşe ve yazı belirteçleri (açık + koyu)  ← tasarımı değiştirmek için burası
src/css/base.css        Sıfırlama, gövde, vurgu, erişilebilirlik
src/css/layout.css      Sayfa iskeleti ve başlıklar
src/css/components/     Ortak parçalar: düğme, form, kart/kuyu, çekmece, sol çubuk (shell), pano (dashboard), alt bilgi, açılış ekranı
src/css/modules/        Modüle özgü stiller (home, drone, mission, pid, plane, control, theory, lessons, saved, progress)
src/js/core/            brand.js (marka), theme.js (açık/koyu tercih), core.js (yardımcılar), registry.js (modül kaydı),
                        store.js (tarayıcıdaki kişisel veriler: etkinlik, yer imleri, ad), i18n.js (dil)
src/js/workshop/        pwa.js (service worker kaydı, "Yükle" düğmesi, "Yeni sürüm hazır" uyarısı), workshop.js (yönlendirici, modül grupları WS_GROUPS, ortak grafik/kaydırıcı), view3d.js (ortak 3B görüntüleyici),
                        shell.js (sol çubuk + bölüm sekmeleri), widgets.js (pano parçaları), home.js (ana sayfa panosu)
src/js/modules/rocket/  Katyusha · Roket: module.js (kayıt), motors.js (sertifikalı motorlar, thrustcurve.org), catalog.js (malzeme,
                        paraşüt, parça, hazır tasarım), physics.js (atmosfer, CG, Barrowman CP, sürükleme, uçuş, su roketi, kademe, iniş),
                        ui.js, view3d.js (3B atış), doc.js (hesap paneli), teknofest.js (roket ve model uydu şablonları)
src/js/modules/circuit/ Kirscha · Devre: module.js (kayıt), solver.js (MNA, Newton, BDF2, AC tarama), parts.js (parça ve alet kütüphanesi),
                        kits.js (hazır modüller), board.js (breadboard çizimi ve sürükle-bırak), ui.js (paneller, osiloskop, Bode), doc.js (hesap paneli)
src/js/modules/teknofest.js  TEKNOFEST hazırlık sayfası: modüllerin kaydettiği şablonları toplar
src/js/workshop/drawer.js    ortak yan panel (wsDrawer)
src/js/modules/drone/   module.js (kayıt), catalog, physics, ui, compat, designer, report, standcal, compare,
                        flight, scene3d, istanbul, pid, mission
src/js/modules/plane/   module.js (kayıt), plane.js (hesaplayıcı), plane3d.js (3B uçuş)
src/js/modules/         control.js, car.js, glider.js, arm.js, theory.js  (tek dosyalık modüller; kayıt dosyanın başında)
                        saved.js (Kaydedilenler), progress.js (İlerlemem)
src/js/modules/lessons/ curriculum.js (bölümler), topics.js (konu anlatımı), lessons.js (dersler sayfası)
src/js/app.js           Döngü, kayıt, paylaşım, başlatma (en son yüklenir)
vendor/                 three.js r128 (MIT)
assets/                 Simge
tests/                  node --test ile çalışan fizik testleri
scripts/build.mjs       src/ → index.html ve dist/hoverlab-offline.html
```

Kaynaklar sırayla yüklenen klasik `<script>` dosyalarıdır; `src/index.html` da derleyici olmadan, `file://` üzerinden açılır. Bir şey değiştirdiğinde `npm run build` ile kök `index.html`'i yeniden üret; GitHub iş akışı bunun unutulmadığını kontrol eder.

## Model nasıl hesaplıyor?

- **Motor:** DC motor eşdeğer devresi, `I = (V − ω/Kv) / Rm`, tork `Q = (I − I₀) / Kv`. Motor torku pervanenin istediği torka eşitlenene kadar devir aranır.
- **Pervane:** `T = Cₜ·ρ·n²·D⁴`, `P = Cₚ·ρ·n³·D⁵`. Katsayılar girilmezse hatve/çap oranı ve kanat sayısından tahmin edilir.
- **Batarya:** açık devre gerilimi eksi iç direnç düşümü; gaz oranı ortalama motor gerilimini belirler.
- **Hava:** rakım ve sıcaklıktan yoğunluk (ISA).
- **PID:** tasarımın ataleti, kol uzunluğu, motor tepki süresi ve gerçek itki eğrisiyle tek eksen benzetimi.

## Sınırlar

Bu bir tahmin aracıdır, ölçüm cihazı değildir.

- Pervane katsayısı girilmezse itki ±%20 sapabilir. En doğru sonuç için UIUC veya üretici pervane verisini gir.
- Sonuçlar statik itkidir. Görev planlayıcı ileri uçuşu sürükleme ile hesaplar ama ileri uçuştaki ek kaldırmayı (öteleme kaldırması) yok sayar; seyir tüketimi biraz kötümser çıkar.
- Fiyatlar tipik internet fiyatlarından yuvarlanmış tahminlerdir (USD; kargo, vergi, gümrük hariç).
- Katalogdaki ağırlıklar ve motor değerleri tipik değerlerdir, belirli bir ürünün ölçümü değildir.
- PID modeli tek eksenli ve basitleştirilmiştir. Üretilen kod bir başlangıç noktasıdır: ilk testleri kazançların yarısıyla ve **pervanesiz** yap.

## Katkı

Katkılar memnuniyetle karşılanır. En kolay başlangıç kataloğa doğrulanmış parça eklemektir. Ayrıntılar: [CONTRIBUTING.md](CONTRIBUTING.md).

## Lisans

Tüm hakları saklıdır; ayrıntı için [LICENSE](LICENSE). Bu depo gizlidir (private). three.js kendi MIT lisansıyla `vendor/` altında kullanılır.

---

### English summary

HoverLab is an in-browser drone design tool: pick components from a searchable catalog, get thrust-to-weight, hover throttle, current and flight time instantly, fly the build in a 3D scene, and tune a single-axis PID loop that generates ESP32 + MPU-6050 starter code. No server or build step; open `index.html`. The interface is available in Turkish and English (toggle at the top right); more translations are welcome.
