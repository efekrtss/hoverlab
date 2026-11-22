# HoverLab — Hibrit Nöromorfik (Soft UI) Tasarım Talimatı

> Bu dosyayı olduğu gibi AI aracına (Claude, ChatGPT, Cursor vb.) ver ve `index.html` dosyasını ekle.

---

## 1. Rol

Sen deneyimli bir UI/UX geliştiricisisin. Görevin, **HoverLab** sitesinin (tek dosya `index.html`) görsel dilini **"hibrit nöromorfik / soft UI"** yönünde yenilemek. İşlevselliği, hesaplamaları, 3B sahneyi ve JavaScript mantığını **bozma**.

## 2. Proje bağlamı

- HoverLab: tarayıcıda çalışan drone tasarım aracı. Kullanıcı bileşen seçer; itki, akım, hover gazı, uçuş süresi anında hesaplanır. 3B sahnede drone uçar. PID laboratuvarı kazanç önerir ve ESP32 + MPU-6050 kodu üretir.
- Sunucu yok. `index.html` tek başına çalışır (çift tıkla aç). **Dış bağımlılık ekleme**, build adımı gerektirme.
- Dil: **Türkçe**. Mevcut metinleri değiştirme.
- Sitede **açık ve koyu tema** var. CSS değişkenleri kullanılıyor: `--bg`, `--ink`, `--line`, `--accent`, `--accent2`, `--good`, `--bad`, `--f-display`, `--f-mono`, `--f-body` vb. Bu sistemi koru, üstüne ekle.
- İçerik yoğun sayısal veri (mono font, tablolar, slider'lar, grafikler). **Okunabilirlik her şeyden önce gelir.**

## 3. Tasarım kararı (önemli)

Tüm siteyi saf nöromorfik yapma. Saf nöromorfizm düşük kontrast ve belirsiz sınırlar yüzünden bu veri yoğun arayüzde kötü çalışır. Bunun yerine **kademeli yaklaşım** uygula:

| Katman | Stil |
|---|---|
| **Genel yüzeyler** (kartlar, paneller, bölümler) | Soft UI: net `--line` kenarlığı korunur, tek yönlü çok yumuşak gölge, arka planla hafif ton farkı |
| **Kontrol öğeleri** (butonlar, toggle, slider tutamacı, gaz/kadran kontrolleri, segment seçiciler) | Gerçek nöromorfik: çift yönlü gölge (açık + koyu), basılı (inset) durum |
| **Veri alanları** (tablolar, sayısal çıktılar, grafikler, kod blokları) | Düz, yüksek kontrastlı. Nöromorfik efekt **uygulama** |
| **3B sahne / canvas** | Dokunma. Sadece çevresindeki çerçeve soft UI olabilir |

## 4. Zorunlu kurallar

1. **Kontrast:** Tüm metin WCAG AA'yı geçmeli (normal metin ≥ 4.5:1, büyük metin ve ikonlar ≥ 3:1). Hem açık hem koyu temada ayrı ayrı kontrol et.
2. **Durumlar:** Her etkileşimli öğenin şu durumları açıkça ayırt edilebilir olmalı: normal, hover, `:focus-visible`, aktif/basılı, seçili, disabled. Seçili/aktif durumu **yalnızca gölgeyle değil**, renk (`--accent`) veya ikon/etiketle de belli olmalı.
3. **Focus:** Klavye odak halkası net görünmeli (en az 2px, `--accent`). Nöromorfik gölge odak göstergesi yerine geçmez.
4. **Gölgeler tema değişkeni olsun.** Açık ve koyu tema için ayrı gölge renkleri tanımla (aşağıdaki örneğe bak). Sabit `rgba(0,0,0,…)` değerlerini tek tek yazma.
5. **Performans:** Bir öğede en fazla 2 katman `box-shadow`. Büyük alanlarda `filter: blur` ve ağır `backdrop-filter` kullanma. Animasyon yalnızca `transform` ve `opacity` ile. 3B sahne ve canlı hesaplama akıcı kalmalı.
6. **Hareket:** `@media (prefers-reduced-motion: reduce)` için geçişleri kapat.
7. **Mobil:** 360px genişlikte yatay kaydırma olmamalı. Dokunma hedefleri en az 44×44px. Mobilde gölge yoğunluğunu azalt.
8. **Mevcut yapıyı koru:** HTML yapısını, `id` ve `class` adlarını, JS'nin bağlandığı seçicileri değiştirme. Yeni stil mümkünse yalnızca CSS ile eklensin.
9. **Karakter:** Site "teknik laboratuvar" hissi vermeli. Aşırı şişkin, oyuncak gibi yüzeylerden kaçın. Köşe yarıçapı ölçülü olsun (kartlarda 12–16px, butonlarda 10–12px).

## 5. Başlangıç token'ları (uyarlayarak kullan)

```css
:root {
  /* Soft UI kart gölgesi: tek yönlü, yumuşak */
  --shadow-card: 0 6px 18px rgba(11, 37, 64, .08), 0 1px 0 rgba(255, 255, 255, .6) inset;

  /* Nöromorfik kontrol: çift yönlü */
  --neu-light: rgba(255, 255, 255, .9);
  --neu-dark:  rgba(11, 37, 64, .16);
  --neu-raised: 6px 6px 14px var(--neu-dark), -6px -6px 14px var(--neu-light);
  --neu-pressed: inset 4px 4px 9px var(--neu-dark), inset -4px -4px 9px var(--neu-light);
}

/* Koyu tema: mevcut tema seçicisine göre uyarla (data-theme, class vb.) */
[data-theme="dark"] {
  --shadow-card: 0 8px 22px rgba(0, 0, 0, .35), 0 1px 0 rgba(255, 255, 255, .04) inset;
  --neu-light: rgba(255, 255, 255, .05);
  --neu-dark:  rgba(0, 0, 0, .55);
}

.btn {
  background: var(--bg);
  border-radius: 12px;
  box-shadow: var(--neu-raised);
  transition: box-shadow .15s ease, transform .15s ease;
}
.btn:hover { transform: translateY(-1px); }
.btn:active,
.btn[aria-pressed="true"] { box-shadow: var(--neu-pressed); }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
```

> Not: Sitedeki gerçek tema seçicisini ve buton sınıf adlarını `index.html` içinden bul, yukarıdaki örnekteki adları ona göre değiştir. Yüzey rengi `--bg` ile aynı veya çok yakın olmalı (nöromorfizmin temeli bu).

## 6. İş akışı

1. `index.html` içindeki mevcut CSS değişkenlerini, tema mekanizmasını ve bileşenleri (buton, kart, slider, toggle, tablo, panel) listele.
2. Yukarıdaki katman tablosuna göre hangi öğenin hangi stili alacağını kısa bir plan olarak yaz.
3. Önce token'ları (`:root` + koyu tema) ekle, sonra bileşenleri tek tek uygula.
4. Her adımdan sonra açık ve koyu temada kontrastı kontrol et.
5. Değişiklikleri **minimum diff** ile yap. Gerekmedikçe dosyanın tamamını yeniden yazma.

## 7. Yapma listesi

- JS mantığını, hesap formüllerini, 3B sahne kodunu değiştirme.
- Yeni framework, CDN, font veya kütüphane ekleme.
- Veri tablolarına, grafiklere ve sayısal çıktılara nöromorfik gölge verme.
- Metin rengini düşük kontrastlı gri tonlarına çekme.
- Seçili durumu yalnızca gölge farkıyla gösterme.
- Her öğeye aynı kalın gölgeyi uygulama (görsel hiyerarşi bozulur).

## 8. Teslim kriterleri (bitirmeden kontrol et)

- [ ] Açık ve koyu temada tüm metinler AA kontrastını geçiyor
- [ ] Tüm butonlar, toggle'lar ve slider'lar klavye ile kullanılabiliyor, odak halkası görünüyor
- [ ] Seçili/aktif durumlar gölge dışında da ayırt edilebiliyor
- [ ] Mobilde (360px) taşma yok, dokunma hedefleri yeterli
- [ ] 3B sahne ve canlı hesaplamalar eskisi kadar akıcı
- [ ] Mevcut işlevler (bileşen seçimi, hesaplama, PID kod üretimi) aynen çalışıyor
- [ ] Yapılan değişikliklerin kısa bir özeti ve değiştirilen CSS bölümlerinin listesi sunuldu

## 9. Beklenen çıktı

1. Kısa tasarım planı (hangi öğe hangi katmanda)
2. Güncellenmiş `index.html` (veya yalnızca değişen CSS blokları, dosyanın neresine ekleneceğiyle birlikte)
3. Bilinen sınırlamalar ve öneriler (varsa)
