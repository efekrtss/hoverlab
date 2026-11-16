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
src/index.html          Geliştirme sayfası: kaynakları ayrı ayrı yükler
src/css/style.css       Tüm stiller (açık/koyu tema belirteçleri en üstte)
src/js/core.js          Ortak yardımcılar
src/js/workshop.js      Atölye: modül kaydı, sayfa geçişi, ortak grafik ve kaydırıcı  ← yeni modül eklemek için burası
src/js/control.js       Kontrol laboratuvarı: PID, LQR, MPC, bulanık, kayan kip, Bode, Kalman
src/js/car.js           Arduino / ESP32 araba hesaplayıcı, akıllı tasarımcı ve kod üretici
src/js/glider.js        Planör hesaplayıcı (kutupsal eğri, termik)
src/js/arm.js           Robot kol hesaplayıcı (eklem torku, ters kinematik)
src/js/theory.js        Teorik öğrenme içeriği  ← konu eklemek için burası
src/js/lessons.js       Dersler: konu kartları ve etkileşimli araçlar  ← ders eklemek için burası
src/js/view3d.js        Modüllerin ortak 3B görüntüleyicisi
src/js/catalog.js       Bileşen kataloğu ve hazır şablonlar  ← parça eklemek için burası
src/js/physics.js       Motor–pervane–batarya modeli (DOM kullanmaz, test edilir)
src/js/ui.js            Tasarım arayüzü, arama, sonuçlar, grafik
src/js/flight.js        Uçuş dinamiği
src/js/scene3d.js       3B sahne ve 2B kuvvet şeması
src/js/pid.js           PID laboratuvarı ve ESP32 kod üretici
src/js/standcal.js      Test standı kalibrasyonu (ölçümden Cₜ / Cₚ uydurma)
src/js/mission.js       Görev planlayıcı (ileri uçuş, rüzgâr, batarya tüketimi)
src/js/plane.js         Uçak ve VTOL hesaplayıcı (kanat, sürükleme kutupsalı, ileri hızda pervane)
src/js/plane3d.js       Uçak & VTOL sayfası: 3B model, uçuş fiziği ve sayfa geçişi
src/js/istanbul.js      3B İstanbul sahnesi
src/js/app.js           Döngü, kayıt, paylaşım, başlatma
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
