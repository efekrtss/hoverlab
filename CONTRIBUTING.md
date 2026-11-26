# Katkı rehberi

Teşekkürler! HoverLab'ı daha doğru ve kullanışlı yapmak için her katkı değerli.
Founder : Süleyman Efe Karataş 
Co-Founders : Yiğit Tengir / Talha Yiğit Arslan / Onur Alp Odacı
## Kataloğa parça eklemek

`src/js/modules/drone/catalog.js` içindeki `RAW` dizisine bir satır ekle:

```js
// [kategori, ad, tipik ağırlık (g), teknik değerler, ek arama kelimeleri]
['motor', '2207 fırçasız 2550KV', 33, {kv:2550, rm:0.05, i0:1.6, imax:50}, '5 inc 4s'],
```

Kategoriye göre teknik değerler:

| Kategori | Alanlar |
|---|---|
| `motor` | `kv` (rpm/V), `rm` (Ω), `i0` (A, boşta), `imax` (A, sürekli) |
| `prop` | `d` (çap, inç), `p` (hatve, inç), `b` (kanat sayısı) |
| `battery` | `chem` (`'lipo'`/`'liion'`), `cells`, `cap` (mAh), `crate` (C), `rint` (paket iç direnci, Ω) |
| `esc` | `esc` (A, motor başına sınır), tekli ESC için `pm:true` |
| `safety` | paraşüt için `chute` (açık alan, m²); diğerleri `null` |
| diğerleri | `null` |

Lütfen pull request açıklamasına değerin **kaynağını** (veri sayfası, kendi ölçümün, test tablosu) yaz. Tahmini değerleri tahmini olarak belirt.

## Çeviri

Arayüz metinleri Türkçe yazılır; İngilizce karşılıkları `src/js/i18n.js` içindeki `EN` sözlüğündedir. Yeni bir metin eklediğinde sözlüğe de ekle. Değişken içeren metinlerde `{}` kullanılır: `'İtki {} g':'Thrust {1} g'`. Parça adlarındaki Türkçe ifadeler `NAME_EN` listesiyle çevrilir.

## Kod değişiklikleri

1. Geliştirirken `src/index.html`'i tarayıcıda aç; değişiklikler yenileyince görünür.
2. Fizik modeline dokunduysan `npm test` çalıştır ve gerekiyorsa `tests/physics.test.mjs`'e test ekle.
3. Açık ve koyu temada, telefon genişliğinde (≈400 px) kontrol et.
4. Bitince `npm run build` çalıştır ve üretilen kök `index.html`'i de commit'e ekle. Dersler içeriğini (`src/js/modules/lessons/`) değiştirdiysen `npm run pdf` ile `assets/dersler/` altındaki PDF'leri de yeniden üret.
5. Renk ve gölgeleri `src/css/tokens.css` belirteçlerinden al (`--accent`, `--ink`, `--sh-out`, `--sh-in`…); sabit renk ya da gölge yazma.

## Dosya sırası

`src/js/` dosyaları `src/index.html`'in sonunda belirli bir sırayla yüklenir ve öncekilerin tanımlarını kullanır:
`core/ (core → registry → i18n) → modules/drone → modules/plane → workshop/ → diğer modüller → modules/lessons → app.js`.
Yeni dosya eklersen sırasına uygun yere bir `<script>` satırı koy; `scripts/build.mjs` alt klasörleri de gömer.

## Tasarım dili: neumorphism

Zemin, kart ve düğme aynı renktedir; derinliği yalnız iki gölge verir (sol-üst açık, sağ-alt koyu). Hepsi `src/css/tokens.css`'te:

- `--sh-out`, `--sh-out-sm`, `--sh-out-lg`: kabarık yüzey (kart, düğme, menü)
- `--sh-in`, `--sh-in-sm`: gömük yüzey (girdi, değer kuyusu, basılı/seçili düğme)
- `--sh-accent`, `--sh-press`: vurgu renkli düğme ve basılı hali

Kural: tek başına duran düğme kabarıktır, basılınca/seçiliyken gömülür; bir rayın içindeki seçenekler (sekme, segment) rayı gömük, seçili olanı kabarık gösterir. Metin, tablo ve grafik içleri düz ve yüksek kontrastlı kalır. Gölge yoğunluğu `--neu-d`, `--neu-b`, `--neu-hi`, `--neu-lo` ile tek yerden ayarlanır.

## Uygulama kabuğu ve pano

- **Sol çubuk** (`workshop/shell.js`, `css/components/shell.css`): koyu panel; sırası `SHELL_NAV`. Telefonda alta iner.
- **Bölüm sekmeleri** (`<nav class="subnav">`): yalnız açık modülün `data-page` bağlantıları görünür.
- **Pano parçaları** (`workshop/widgets.js`, `css/components/dashboard.css`): `.bento` 12 sütunlu ızgara ve `.span-3/4/5/7/8/12`, `.tile` / `.tile-ink`, `wgStat`, `wgBars`, `wgFeed`, `wgModCard`. Ana sayfa (`workshop/home.js`), Kaydedilenler ve İlerlemem bunlarla kurulur; yeni bir pano kutusu için önce bunlara bak.
- **Kişisel veriler** (`core/store.js`): `hlTrack`, yer imleri, ad. Yalnız localStorage; sunucu yok.
- **Sayfa değişimine abone olmak:** `wsOnPage(m => …)`.

## Kurulabilir uygulama (PWA) ve güncellemeler

- Site Chrome/Edge'de "Uygulamayı yükle" ile kurulabilir (sol çubukta indirme simgesi; tarayıcı izin verdiğinde görünür).
- **Güncelleme ilkesi:** sayfa internet varken her zaman ağdan gelir; önbellek yalnız internetsizken ya da sunucu hatasında kullanılır.
  Yani `npm run build` + gönderim yeterli; kullanıcı bir sonraki açılışta yeni sürümü görür (GitHub Pages ~10 dk önbellek tutar).
  Uygulama açıkken yeni sürüm yayınlanırsa köşede "Yeni sürüm hazır · Yenile" çıkar; sayfa kendiliğinden yenilenmez.
- Önbellek adı (`hoverlab-v<sürüm>-<özet>`) build'de üretilir ve `sw.js` ile `index.html`'e (HL_BUILD) aynı yazılır; test ikisinin eşleştiğini denetler.
- Ders PDF'leri (`assets/dersler/`) önbelleğe alınmaz. Önbelleğe girecek sabit dosyalar `src/pwa/sw.js`'teki `PRECACHE` listesinde.
- Simgeyi değiştirmek için `assets/app/icon.svg`'yi düzenle, PNG'leri yeniden üret (512 px, `sips -z 192 192` ve `sips -z 180 180`).
- İnternetsiz tek dosya (`dist/hoverlab-offline.html`) PWA içermez; `file://` üzerinde service worker çalışmaz.

## Modül adları

Her araç modülünün kalıcı bir adı ve türü vardır; ekranda "Ad · Tür" olarak görünür (`wsTitle(m)`):
Queen · Drone, Katyusha · Roket, Aurora · Uçak & VTOL, Selene · Planör, Tessa · Araba, Ada · Robot kol, Nova · Kontrol lab, Atlas · Teori.
Kayıtta `tr`/`en` adı, `kind:[tr, en]` türü taşır. Yeni araç modülüne de bu ailede (kadın adı) bir ad ver.

## TEKNOFEST şablonları

Yarışma şablonları ait oldukları modülde `tfRegister({...})` ile kaydedilir (`core/registry.js`'te alanlar açıklı):
roket ve model uydu `modules/rocket/teknofest.js`, döner kanat İHA `modules/drone/teknofest.js`, sabit kanat İHA
`modules/plane/teknofest.js`, kara aracı `modules/car.js` sonunda. TEKNOFEST sayfası (`modules/teknofest.js`) bunları kendiliğinden toplar.
Şartname değerlerinin varsayılanları ÖRNEKtir: gerçek kural değeri yazma, sayfa kullanıcıdan güncel şartnameyi girmesini ister.

## Katyusha (roket) fiziği

Hesap `modules/rocket/physics.js`'te, DOM'suz ve test edilir. Motor eklemek için `motors.js`'e thrustcurve.org verisiyle bir satır ekle
(eğri sertifikalı toplam itkiye otomatik ölçeklenir). Hesap değişirse `doc.js`'teki anlatımı da güncelle.

## Yeni modül eklemek

1. `src/js/modules/<ad>.js` yaz (ya da birden çok dosya için `src/js/modules/<ad>/` klasörü ve içinde `module.js`). Dosyanın başında modülü kaydet:
   ```js
   wsRegister({id:'rover', order:45, el:'pageRover', hash:['rover'], tr:'Gezgin', en:'Rover',
     icon:'<path d="…"/>',               // 48×48 SVG içeriği
     dtr:'…', den:'…', tags:[['…','…']],
     show(){ roverShow(); }, lang(){ roverLang(); }, frame(dt){ /* 3B varsa */ }});
   ```
   Alanların tamamı `src/js/core/registry.js`'in başında açıklanmıştır.
2. `src/index.html`'e `<div class="page" id="pageRover" hidden>…</div>` bölümünü ve `<script src="js/modules/rover.js"></script>` satırını ekle.
3. Stil gerekiyorsa `src/css/modules/rover.css` yaz ve `src/css/main.css`'e `@import "modules/rover.css";` ekle. Önce `components/` içindeki hazır sınıfları (`.card`, `.btn`, `.ms-kpi`, `.ws-sl`, `.ws3d`…) kullan.
4. Ana sayfada ve sol çubukta görünmesi için `src/js/workshop/workshop.js`'teki `WS_GROUPS`'ta bir gruba id'sini yaz (çubuktaki öbekler `workshop/shell.js`'teki `SHELL_NAV`). Modül içi bölümler için `src/index.html`'deki `<nav class="subnav">` içine `<a href="#bolum" data-page="rover">` bağlantıları ekle. Dinamik metinlerde `wsT('Türkçe','English')` kullan; sabit HTML metinlerinin İngilizcesini `i18n.js`'e ekle.

**Henüz hazır olmayan modül:** `wsRegister({id, soon:true, tr, en, icon, dtr, den, tags})` yeter (sayfa ve adres gerekmez); `WS_GROUPS`'ta `soon:true` olan bir gruba koy. Ana sayfada kilitli "Yakında" kartı olur. Örnek: `src/js/modules/rocket.js`.
5. `npm test` (modül listesi ile HTML'in uyumunu da denetler) ve `npm run build`.

## Fikir listesi

- İngilizce arayüz (çeviri altyapısı)
- Gerçek ölçüm verisiyle pervane katsayısı tablosu (UIUC)
- Açı + hız iç içe (kaskad) PID modu
- Tasarım karşılaştırma görünümü

## Uygunluk kuralları

Parça uyumu denetimleri `src/js/modules/drone/compat.js` içindedir. Yeni bir gövde ya da ESC eklerken `FRAME_INFO` (en büyük pervane, kol sayısı) ve `ESC_INFO` (hücre aralığı, fırçalı/fırçasız, kanal sayısı) tablolarına da satır ekle. Metinler `tl('Türkçe', 'English')` ile iki dilde yazılır.

