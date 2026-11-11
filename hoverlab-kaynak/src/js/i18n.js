/* HoverLab · i18n.js
 * Dil desteği (Türkçe / English). Kaynak dil Türkçedir; anahtarlar Türkçe metnin kendisidir.
 * - Sabit HTML: sayfa yüklenince ve dil değişince metin düğümleri ile placeholder/aria-label/title çevrilir.
 * - Dinamik metinler: kod, ekrana yazdığı yerde T() çağırır. "{}" içeren anahtarlar kalıptır (sayılar, adlar).
 * Yeni metin eklerken EN sözlüğüne bir satır ekle. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const BRAND = 'HoverLab';
let LANG = 'tr';

const EN = {
  // ---- gezinme ve üst bölüm
  'Ana gezinme':'Main navigation','Simülasyon':'Simulation','Tasarım':'Design','Görev':'Mission','Uçak':'Plane','Uçuş':'Flight','Hesaplayıcı':'Calculator','Bölüm':'Section','Uçak & VTOL':'Plane & VTOL',
  'Karşılaştırma':'Comparison','Rehber':'Guide','Modüller':'Modules','Atölye':'Workshop','HoverLab · Atölye':'HoverLab · Workshop',
  'Tahmini maliyet':'Estimated cost','Ayrıntı':'Details','Maliyet':'Cost','Nasıl hesaplıyor?':'How it works',
  'Ücretsiz · kurulum yok · tarayıcıda çalışır':'Free · no install · runs in your browser',
  "Bileşenleri ve motor–pervane–batarya değerlerini gir. İtki, akım, hover gazı ve uçuş süresi anında hesaplanır; drone sahnede aynı fizikle uçar.":
    'Pick your parts and enter motor, prop and battery values. Thrust, current, hover throttle and flight time are calculated instantly, and the drone flies in the scene with the same physics.',
  'Hazır şablonlar':'Presets','Uçuş simülasyonu':'Flight simulation','3B uçuş sahnesi. Sürükleyerek kamerayı döndür.':'3D flight scene. Drag to orbit the camera.',
  'Kuvvet şeması':'Force diagram','Görünüm':'View','Şema':'Diagram','Kamera':'Camera','Takip':'Chase','Gözlemci':'Observer',
  'İtki okları':'Thrust arrows','İtki oklarını göster':'Show thrust arrows','Hafif mod: gölgeleri kapatır, akıcılığı artırır':'Light mode: turns off shadows for smoother motion',
  'Hafif mod':'Light mode','Tam ekran':'Full screen','↑ ↓ gaz · W A S D eğim · sürükle: kamera · tekerlek: yakınlaş':'↑ ↓ throttle · W A S D tilt · drag: camera · wheel: zoom',
  'Gaz':'Throttle','Akım':'Current','Batarya':'Battery','Süre':'Time','Hover':'Hover','Simülasyon hızı':'Simulation speed','Sıfırla':'Reset',
  'Eğim kontrolü':'Tilt control','İleri eğ':'Tilt forward','Sola eğ':'Tilt left','Geri eğ':'Tilt back','Sağa eğ':'Tilt right',
  // ---- senaryolar
  'Arıza ve güvenlik senaryoları':'Failure and safety scenarios','Pervane':'Propeller','Pervane kır':'Break a prop','Güvenli iniş':'Safe landing',
  'Eve dön':'Return home','Sinyal kaybı':'Signal loss','Sinyal kaybında':'On signal loss','Yerinde in':'Land in place','Motorları kapat':'Cut motors',
  'Maks. eğim':'Max tilt','Uçuş kontrolcüsü eğilince gazı 1/cos θ kadar artırır':'The flight controller raises throttle by 1/cos θ when tilted',
  'Eğimde gaz telafisi':'Tilt throttle compensation','Düşük bataryada in':'Land on low battery','Arızada otomatik in':'Auto-land on failure',
  'Rastgele':'Random','(kırık)':'(broken)','Kırılacak pervane':'Prop to break',
  '{} motorlu tasarım: tek pervane kaybında kontrol kaybedilir.':'{1}-motor design: losing a single prop means losing control.',
  '{} motorlu tasarım: {} pervane kaybına kadar inebilir.':'{1}-motor design: can still land after losing up to {2} prop(s).',
  'Paraşüt: iniş ~{} m/s.':'Parachute: descent ~{1} m/s.',
  'ön':'front','ön-sağ':'front-right','sağ':'right','arka-sağ':'rear-right','arka':'rear','arka-sol':'rear-left','sol':'left','ön-sol':'front-left',
  // ---- sonuç şeridi
  'Özet':'Summary','Kalkış kütlesi':'Takeoff weight','Maks. itki':'Max thrust','İtki / ağırlık':'Thrust / weight','Hover gazı':'Hover throttle','Hover süresi':'Hover time',
  'motor başına {} g':'{1} g per motor','bileşen ekle':'add parts','{} g × {} motor':'{1} g × {2} motors','hover mümkün değil':'cannot hover',
  'Kalkamaz':'Cannot lift off','Riskli':'Risky','Sınırda':'Marginal','İyi':'Good','Güçlü':'Strong','Yarış sınıfı':'Racing class','dk':'min',
  // ---- tasarım kartı
  "Drone'unu oluştur":'Build your drone','Tasarımlarım':'My designs','Tasarımlarım ({})':'My designs ({1})','Tasarım adı':'Design name','Tasarım adı, ör. Mikro v2':'Design name, e.g. Micro v2',
  'Kaydet':'Save','Başkasıyla paylaş':'Share with others','Bağlantıyı kopyala':'Copy link','Metni kopyala':'Copy text','İçe aktar':'Import',
  'Yapılandırma metni':'Configuration text','Paylaşılan yapılandırma metnini buraya yapıştır':'Paste the shared configuration text here','Uygula':'Apply',
  'Tasarım bölümleri':'Design sections','Bileşenler':'Parts','Motor':'Motor','Güç':'Power','Ortam':'Environment','Motor sayısı':'Motor count',
  'Bileşen ara: 2306 motor, MPU-6050, 6S batarya…':'Search parts: 2306 motor, MPU-6050, 6S battery…','Kategori':'Category','Arama sonuçları':'Search results',
  'Bileşen':'Part','Gram':'Grams','Adet':'Qty','Toplam':'Total','+ Özel bileşen':'+ Custom part',
  'Ağırlıklar katalogdaki tipik değerlerdir; kendi tarttığın değeri yaz. Turuncu adet motor sayısını izler.':'Weights are typical catalog values; enter what your own part weighs. A highlighted quantity follows the motor count.',
  'Bileşen adı':'Part name','Ağırlık (g)':'Weight (g)','Sil':'Delete','{} satırını sil':'Delete row {1}','Motor sayısını izliyor. Tıkla: elle gir.':'Follows motor count. Click to enter manually.',
  'Henüz bileşen yok. Yukarıdaki aramadan motor, pervane, batarya ve diğer parçaları ekle.':'No parts yet. Use the search above to add motors, props, a battery and other parts.',
  'Yeni bileşen':'New part','“{}” eklendi. Ağırlığını gir.':'“{1}” added. Enter its weight.','“{}” eklendi':'“{1}” added','{} değiştirildi: {}':'{1} replaced: {2}',
  'motor değerleri güncellendi':'motor values updated','pervane ölçüsü güncellendi':'prop size updated','batarya değerleri güncellendi':'battery values updated','sürücü sınırı güncellendi':'driver limit updated',
  '“{}” adıyla özel bileşen ekle':'Add a custom part named “{1}”','Katalogda yoksa kendi ağırlığınla ekle':'Not in the catalog? Add it with your own weight','Ekle':'Add',
  'Bu kategoride sonuç yok.':'No results in this category.','{} sonuç':'{1} results','{} parça':'{1} parts','Tümü':'All',
  'KV':'KV','rpm/V':'rpm/V','Sürekli akım':'Continuous current','Çap':'Diameter','inç':'in','Hatve':'Pitch','Kanat':'Blades','Gelişmiş değerler':'Advanced values',
  'Sargı direnci':'Winding resistance','Boşta akım':'No-load current','İtki katsayısı Cₜ':'Thrust coefficient Cₜ','Güç katsayısı Cₚ':'Power coefficient Cₚ',
  'Cₜ ve Cₚ boş kalırsa hatve/çap oranından tahmin edilir. Pervane test verisi (UIUC, APC) varsa yaz; sonuç belirgin şekilde iyileşir.':'If Cₜ and Cₚ are left empty they are estimated from the pitch/diameter ratio. Enter propeller test data (UIUC, APC) if you have it; results improve noticeably.',
  'otomatik {}':'auto {1}','Hücre tipi':'Cell type','LiPo · 3,7 V':'LiPo · 3.7 V','Li-ion · 3,6 V':'Li-ion · 3.6 V','Hücre sayısı':'Cell count','Kapasite':'Capacity','mAh':'mAh',
  'Deşarj oranı':'Discharge rate','ESC / motor sürücü sınırı':'ESC / motor driver limit','Paket iç direnci':'Pack internal resistance','Elektronik tüketimi':'Electronics draw',
  'Kullanılabilir kapasite':'Usable capacity','Rakım':'Altitude','Sıcaklık':'Temperature','Sürükleme alanı CdA':'Drag area CdA',
  "Hava yoğunluğu {} kg/m³ (deniz seviyesinde 15 °C'de 1,225).":'Air density {1} kg/m³ (1.225 at sea level, 15 °C).',
  '{} parça · {} g':'{1} parts · {2} g',
  // ---- grafik, kontroller, tablo
  'Gaz – itki eğrisi':'Throttle – thrust curve','İtki / motor':'Thrust / motor','Akım / motor':'Current / motor','Hover ihtiyacı':'Hover need',
  'Gaz yüzdesine göre motor başına itki ve akım grafiği':'Per-motor thrust and current versus throttle','Hover %{}':'Hover {1}%','{} g':'{1} g',
  'Gaz %{}':'Throttle {1}%','İtki {} g':'Thrust {1} g','Akım {} A':'Current {1} A','{} rpm':'{1} rpm',
  'Akıllı tasarımcı':'Smart designer',"Hedefini söyle, katalogdan en uygun 3 drone'u kuralım":'Tell us your goal; we build the 3 best drones from the catalog','PDF rapor':'PDF report',
  'Karşılaştır':'Compare','+ Karşılaştır':'+ Compare',
  'Değer':'Value','İçeriğe geç':'Skip to content',
  'Uygunluk':'Compatibility','Uygunluk ve uçuş riski':'Compatibility & flight risk','Parça uyumu, eksik parçalar, uçuş öncesi liste':'Part matching, missing parts, pre-flight list',
  'Kontroller':'Checks','Çalışma noktaları':'Operating points','%50 gaz':'50% throttle','Tam gaz':'Full throttle','Devir':'RPM','Toplam itki':'Total thrust',
  'Batarya akımı':'Battery current','Batarya gerilimi':'Battery voltage','Verim':'Efficiency',
  'Henüz bileşen yok':'No parts yet','Bileşen ekledikçe kontroller burada belirir.':'Checks appear here as you add parts.',
  '{} kritik':'{1} critical','{} uyarı':'{1} warnings','Sorun yok':'All good',
  'Yerden kalkamaz':'Cannot lift off','Tam gaz itkisi {} g, kütle {} g. Daha büyük pervane, yüksek KV/gerilim ya da hafif parça gerekir.':'Full-throttle thrust is {1} g against a weight of {2} g. You need bigger props, higher KV/voltage or lighter parts.',
  'İtki payı çok düşük':'Thrust margin too low','İtki/ağırlık {}. Kalkar ama manevra ve rüzgâr için pay neredeyse yok; en az 2:1 hedefle.':'Thrust-to-weight {1}. It lifts off, but there is almost no margin for maneuvers or wind; aim for at least 2:1.',
  'İtki payı sınırda':'Thrust margin marginal','İtki/ağırlık {}. Sakin havada yeterli, sert manevrada zayıf.':'Thrust-to-weight {1}. Enough in calm air, weak in hard maneuvers.',
  'İtki payı yeterli':'Thrust margin OK','İtki/ağırlık {}.':'Thrust-to-weight {1}.',
  'Hover gazı yüksek':'High hover throttle',"%{}. %50'nin altı tercih edilir; motorlar sürekli zorlanır ve ısınır.":'{1}%. Below 50% is preferred; the motors are constantly strained and run hot.',
  'ESC / sürücü aşırı yükte':'ESC / driver overloaded','Tam gazda motor başına {} A, sınır {} A. Sürücü ısınır ya da yanar.':'{1} A per motor at full throttle, limit {2} A. The driver will overheat or burn.',
  'ESC / sürücü':'ESC / driver','Tam gazda {} A, sınırın %{} kadarı.':'{1} A at full throttle, {2}% of the limit.',
  'Motor akımı yüksek':'High motor current','Tam gaz akımı {} A, motorun sürekli değeri {} A. Uzun süreli tam gazda ısınır.':'Full-throttle current is {1} A, the motor is rated {2} A continuous. It heats up under sustained full throttle.',
  'Batarya zorlanıyor':'Battery overstressed','Tam gaz {} A, deşarj sınırı {} A. Gerilim çöker, batarya ısınır.':'{1} A at full throttle, discharge limit {2} A. Voltage sags and the battery heats up.',
  'Batarya deşarjı':'Battery discharge','Tam gaz {} A, sınırın %{} kadarı.':'{1} A at full throttle, {2}% of the limit.',
  'Eğilme payı dar':'Narrow tilt margin','Eğilme payı':'Tilt margin',
  'Tam gazda irtifa kaybetmeden en fazla {}° eğilebilir (cos θ = ağırlık / maks. itki). Daha fazla eğilince itkinin dikey bileşeni ağırlığı taşıyamaz.':'At full throttle it can tilt at most {1}° without losing altitude (cos θ = weight / max thrust). Beyond that, the vertical component of thrust cannot carry the weight.',
  'Arıza güvenliği: paraşüt':'Failure safety: parachute','Pervane arızası toleransı yok':'No prop-failure tolerance',
  "Tek pervane kaybında kontrol kaybedilir ama paraşüt iniş hızını ~{} m/s'ye düşürür.":'Losing one prop means losing control, but the parachute cuts the descent to ~{1} m/s.',
  '{} motorlu drone tek pervane kaybını dengeleyemez ve düşer. Heksa/okta yapı ya da paraşüt güvenliği artırır.':'A {1}-motor drone cannot compensate for a lost prop and falls. A hexa/octa layout or a parachute improves safety.',
  'Pervane arızası toleransı':'Prop-failure tolerance','Arıza toleransı zayıf':'Weak failure tolerance',
  '{} pervane kaybına kadar dengeler; 1 kayıpta kalan itki/ağırlık {}, güvenli iniş yapabilir.':'Compensates for up to {1} lost prop(s); with one lost, thrust-to-weight is {2}, enough for a safe landing.',
  'Teorik olarak {} pervane kaybını dengeler ama kalan itki/ağırlık {}; inişte zorlanır.':'In theory it compensates for {1} lost prop(s), but remaining thrust-to-weight is {2}; landing will be hard.',
  'Paraşüt küçük':'Parachute too small','İniş hızı ~{} m/s. 5 m/s altı için daha büyük paraşüt seç.':'Descent ~{1} m/s. Choose a bigger parachute to get below 5 m/s.',
  'Gerilim düşümü':'Voltage sag','Tam gazda {} V → {} V (%{}). İç direnç yüksek ya da akım fazla.':'At full throttle {1} V → {2} V ({3}%). Internal resistance is high or current is too large.',
  'Hover verimi düşük':'Low hover efficiency','{} g/W. Genelde 4–8 g/W beklenir; büyük ve yavaş dönen pervane verimi artırır.':'{1} g/W. 4–8 g/W is typical; bigger, slower props improve efficiency.',
  'Pervane ucu hızlı':'Prop tips too fast','Mach {}. 0,7 üstünde verim düşer, gürültü artar.':'Mach {1}. Above 0.7, efficiency drops and noise rises.',
  'IMU yok':'No IMU','Listede IMU/MPU görünmüyor. Ayrı modül kullanıyorsan ekle.':'No IMU/MPU in the list. Add it if you use a separate module.',
  // ---- PID laboratuvarı
  'PID ayar laboratuvarı':'PID tuning lab',"Drone'un tek eksende (roll) hedef açıya dönmesini, senin tasarımının kütlesi, kol uzunluğu ve motor itkisiyle simüle eder.":'Simulates the drone rotating to a target angle on one axis (roll), using your design’s mass, arm length and motor thrust.',
  'Kp · oransal':'Kp · proportional','Kp kaydırıcı':'Kp slider','Ki · integral':'Ki · integral','Ki kaydırıcı':'Ki slider','Kd · türev':'Kd · derivative','Kd kaydırıcı':'Kd slider',
  'Döngü frekansı':'Loop rate','Hedef açı':'Target angle','Çıkış birimi':'Output unit','PWM 0–255 (ESP32 fırçalı)':'PWM 0–255 (ESP32 brushed)','PWM 0–1023 (10 bit)':'PWM 0–1023 (10-bit)',
  'ESC 1000–2000 µs (fırçasız)':'ESC 1000–2000 µs (brushless)','Rüzgâr darbesi':'Wind gust','Sensör gürültüsü':'Sensor noise','Otomatik ayarla':'Auto-tune','Ayarlanıyor…':'Tuning…',
  'PID adım tepkisi: zamana göre açı ve motor komutu':'PID step response: angle and motor command over time','Arkadan görünüşte drone açısı':'Drone angle seen from behind',
  'Yükselme':'Rise time','Aşım':'Overshoot','Oturma':'Settling','Kalıcı hata':'Steady-state error','Darbe sapması':'Gust deviation',
  'Bu kazançlarla ESP32 + MPU-6050 başlangıç kodu':'ESP32 + MPU-6050 starter code with these gains','Kodu kopyala':'Copy code','Kopyalandı':'Copied','Kodu seçtim, kopyalayabilirsin':'Code selected, copy it now',
  'PID simülasyonu için önce bileşen ekle.':'Add parts first to run the PID simulation.',
  'Bu tasarım havada duramıyor (itki yetersiz); PID ayarı ancak hover mümkün olunca anlamlı.':'This design cannot hover (not enough thrust); PID tuning only makes sense once it can hover.',
  'Atalet {} kg·m²':'Inertia {1} kg·m²','kol {} cm':'arm {1} cm','motor tepkisi ~{} ms':'motor response ~{1} ms','hover gazı %{}':'hover throttle {1}%',
  'İyi ayar':'Well tuned','Kararsız':'Unstable','Salınım yapıyor':'Oscillating','Fazla aşım':'Too much overshoot','Yavaş tepki':'Slow response','Motorlar doyumda':'Motors saturated',
  "Drone devriliyor. Önce Kd'yi artır, sonra Kp'yi yarıya indir. Döngü frekansı düşükse yükselt.":'The drone flips over. Raise Kd first, then halve Kp. If the loop rate is low, increase it.',
  "Sürekli titreşim: Kp ya da Ki fazla, veya Kd yetersiz. Kp'yi %20–30 azalt, Kd'yi biraz artır.":'Constant oscillation: Kp or Ki too high, or Kd too low. Reduce Kp by 20–30% and raise Kd a little.',
  "Hedef açıyı geçip geri dönüyor. Kd'yi artır ya da Kp'yi biraz azalt.":'It overshoots the target and comes back. Raise Kd or lower Kp a little.',
  "Hedefe yavaş ulaşıyor. Kp'yi kademeli artır; aşım başlarsa Kd ile dengele.":'It reaches the target slowly. Raise Kp gradually; if it starts overshooting, balance it with Kd.',
  'Motorlar sık sık sınıra dayanıyor. Kazançları biraz azalt ya da itki payı daha yüksek bir tasarım seç.':'The motors often hit their limit. Lower the gains a little or choose a design with more thrust margin.',
  "Hedefin biraz altında kalıyor. Ki'yi artır.":'It settles slightly below the target. Raise Ki.',
  "Dengeli bir başlangıç. Gerçek drone'da bu değerlerin %50'siyle başla, pervanesiz test et, sonra adım adım yükselt.":'A balanced starting point. On the real drone, start at 50% of these values, test without props, then raise step by step.',
  'rüzgâr darbesi':'wind gust','Açı':'Angle','Motor komutu':'Motor command','sınır':'limit','Kararsız: drone devrildi':'Unstable: the drone flipped',
  'hedef {}°':'target {1}°','t={} s':'t={1} s','arkadan görünüm':'rear view','0,5× hız':'0.5× speed','{} s':'{1} s',
  'PID nedir?':'What is PID?',
  // ---- nasıl hesaplıyor
  'Nasıl hesaplıyor, nerede yanılır?':'How it calculates, and where it can be wrong',
  // ---- HUD, durumlar, mesajlar
  'Yerde':'On ground','Bileşen yok':'No parts','Batarya bitti':'Battery empty','Sert iniş':'Hard landing','İtki yetersiz':'Not enough thrust','Seyir':'Cruising',
  'Tırmanıyor':'Climbing','Alçalıyor':'Descending','Paraşütle iniyor':'Descending on parachute','Yumuşak iniş':'Soft landing','Çarpışma':'Crash','{} m/s':'{1} m/s',
  'Elle':'Manual','Otomatik iniş':'Auto-landing','Eve dönüyor':'Returning home','Motorlar kapalı':'Motors off','Kontrol kaybı':'Loss of control',
  'Kontrol sende.':'You have control.',
  'M{} pervanesi kırıldı. {}-motorlu drone bu kaybı dengeleyemez: kontrol kaybı.':'M{1} prop broke. A {2}-motor drone cannot compensate for this: loss of control.',
  'M{} da kırıldı: tolerans aşıldı, kontrol kaybı.':'M{1} broke too: tolerance exceeded, loss of control.',
  'M{} pervanesi kırık. Bu haliyle kalkış yapılamaz.':'M{1} prop is broken. It cannot take off like this.',
  'M{} pervanesi kırıldı. {} motor sayesinde kontrol korunuyor; kalan itki %{}.':'M{1} prop broke. With {2} motors control is kept; remaining thrust {3}%.',
  'Arıza nedeniyle otomatik güvenli iniş başladı.':'Automatic safe landing started due to the failure.','Drone yerde; sinyal kaybı etkisiz.':'The drone is on the ground; signal loss has no effect.',
  'Sinyal kaybı: motorlar kapatıldı (Betaflight varsayılanı).':'Signal loss: motors cut (Betaflight default).','Sinyal kaybı: eve dönülüyor.':'Signal loss: returning home.',
  'Sinyal kaybı: bulunduğu yere iniyor.':'Signal loss: landing in place.','Eve varıldı, iniş başlıyor.':'Home reached, landing.','Batarya kritik: otomatik iniş.':'Battery critical: auto-landing.',
  'Paraşüt açıldı, motorlar durduruldu.':'Parachute deployed, motors stopped.','Güvenli iniş: {} m/s.':'Safe landing: {1} m/s.','İniş sert oldu: {} m/s.':'Hard landing: {1} m/s.',
  'Yere çarptı: {} m/s. Gerçekte büyük olasılıkla hasar oluşurdu.':'Hit the ground at {1} m/s. In reality this would most likely cause damage.',
  'Yere indi: {} m/s.':'Touched down: {1} m/s.','Yere indi: {} m/s (paraşütle).':'Touched down: {1} m/s (on parachute).',
  'Güvenli iniş başladı: ~1,5 m/s, yere yakın yavaşlıyor.':'Safe landing started: ~1.5 m/s, slowing near the ground.',
  'Eve dönülüyor: önce güvenli irtifa, sonra kalkış noktası.':'Returning home: safe altitude first, then the takeoff point.',
  'Akıcılık için hafif moda geçildi. Şimşek düğmesiyle geri alabilirsin.':'Switched to light mode for smoother motion. Use the lightning button to undo.',
  'Hafif mod açık: gölgeler kapalı.':'Light mode on: shadows off.','Yüksek kalite açık.':'High quality on.','Paylaşılan tasarım açıldı.':'Shared design opened.',
  // ---- kuvvet şeması
  'Toplam itki {} g':'Total thrust {1} g','Dikey bileşen {} g  (= itki × cos θ)':'Vertical component {1} g  (= thrust × cos θ)','Yatay bileşen {} g  (= itki × sin θ)':'Horizontal component {1} g  (= thrust × sin θ)',
  'Ağırlık {} g':'Weight {1} g','Dikey bileşen ağırlığı taşıyor':'Vertical component carries the weight','Dikey bileşen ağırlıktan az: irtifa kaybeder':'Vertical component is less than the weight: it loses altitude',
  'Tam gazda irtifa kaybetmeden en fazla {}° eğilebilir':'At full throttle it can tilt at most {1}° without losing altitude','Tam gazda bile hiç eğilemez':'Cannot tilt at all, even at full throttle',
  // ---- kayıt ve paylaşım
  'Henüz kayıtlı tasarım yok. Yukarıya bir ad yazıp kaydet; farklı denemeleri burada karşılaştırırsın.':'No saved designs yet. Type a name above and save; you can compare different builds here.',
  'Aç':'Open','Emin misin?':'Sure?','itki/ağırlık {}':'thrust/weight {1}','hover %{}':'hover {1}%','hover yok':'no hover','Tasarım {}':'Design {1}',
  '“{}” güncellendi.':'“{1}” updated.','“{}” kaydedildi.':'“{1}” saved.','“{}” açıldı.':'“{1}” opened.','“{}” silindi.':'“{1}” deleted.','{} tasarımını sil':'Delete design {1}',
  'Bu tarayıcı kayıt yapmaya izin vermiyor. “Başkasıyla paylaş” bölümünden metni kopyalayıp saklayabilirsin.':'This browser does not allow saving. Copy the text from “Share with others” to keep it.',
  'Metni seçtim, kopyalayabilirsin':'Text selected, copy it now','Yapılandırma yüklendi':'Configuration loaded','Metin okunamadı. “Metni kopyala” ile alınmış tam metni yapıştır.':'Could not read the text. Paste the full text taken with “Copy text”.',
  'Bağlantı kopyalandı':'Link copied','Bağlantıyı seçtim, kopyalayabilirsin':'Link selected, copy it now',
  // ---- alt bilgi
  'sonuçları fiziksel modele dayalı tahminlerdir. Hesaplar tarayıcında yapılır, hiçbir veri sunucuya gönderilmez.':'results are estimates from a physical model. Everything runs in your browser; no data is sent to a server.',
  'Kaynak kodu':'Source code','Açık kaynak · MIT':'Open source · MIT','Açık kaynak':'Open source','İtki':'Thrust',
};

// Kategoriler, şablonlar ve katalog adları
Object.assign(EN, {
  'Gövde':'Frame','Kontrolcü':'Controller','Sensör':'Sensor','Video':'Video','Alıcı':'Receiver','Güvenlik':'Safety','Diğer':'Other',
  '5" FPV':'5" FPV','6S · freestyle':'6S · freestyle','7" uzun menzil':'7" long range','6S Li-ion':'6S Li-ion','F450':'F450','3S · 10" pervane':'3S · 10" props',
  'Mikro fırçalı':'Micro brushed','1S · 8520':'1S · 8520','Heksa taşıyıcı':'Hexa carrier','4S · 6 motor':'4S · 6 motors','Okta ağır yük':'Octa heavy lift','6S · 8 motor':'6S · 8 motors',
  'Sıfırdan':'From scratch','kendin oluştur':'build your own',
  '{} KV':'{1} KV','{} A':'{1} A','{}×{} inç':'{1}×{2} in','{} kanat':'{1} blades','{}S':'{1}S','{} mAh':'{1} mAh','{}C':'{1}C','{} A sınır':'{1} A limit',
  '{} m²':'{1} m²','iniş ~{} m/s (1 kg için)':'descent ~{1} m/s (per 1 kg)',
});

// Test standı kalibrasyonu (standcal.js; dinamik metinler orada tl() ile)
Object.assign(EN, {
  'Test standı kalibrasyonu':'Thrust stand calibration','Ölçüm':'Measured',
  'Motorunu test standında ölçtüysen değerleri yapıştır. HoverLab pervane katsayılarını ölçümüne uydurur; hover gazı ve uçuş süresi tahmin yerine senin donanımınla hesaplanır.':
    'If you measured your motor on a thrust stand, paste the readings. HoverLab fits the prop coefficients to your data, so hover throttle and flight time are calculated from your hardware instead of an estimate.',
  'Ölçümler: gaz, itki, akım (isteğe bağlı)':'Readings: throttle, thrust, current (optional)',
  'gaz %; itki (g); akım (A)\n25; 180; 1,1\n50; 520; 4,6\n75; 960; 10,2\n100; 1380; 17,5':'throttle %, thrust (g), current (A)\n25, 180, 1.1\n50, 520, 4.6\n75, 960, 10.2\n100, 1380, 17.5',
  'İtki birimi':'Thrust unit','Dosyadan yükle':'Load file','Örnek veri':'Sample data','Temizle':'Clear','Kalibrasyonu uygula':'Apply calibration','Tahmine dön':'Back to estimate',
  'Ölçümü tasarımdaki bataryayla (aynı hücre sayısı) ve tek motorla yap; akım, motor/ESC girişinden okunan akımdır. Gaz yüzde, 0–1 oran ya da ESC sinyali (1000–2000 µs) olabilir. Veriler yalnız bu tarayıcıda tutulur.':
    'Measure with the battery from your design (same cell count) and a single motor; current is the motor/ESC input current. Throttle can be a percentage, a 0–1 fraction or an ESC signal (1000–2000 µs). Your data stays in this browser.',
});

// Parça adlarında geçen Türkçe ifadeler (uzundan kısaya uygulanır)
const NAME_EN = [
  ["4'ü 1 arada",'4-in-1'],['uzun menzil','long range'],['ağır yük','heavy lift'],['fırçasız','brushless'],['fırçalı','brushed'],['katlanır','folding'],
  ['uçuş kontrolcüsü','flight controller'],['motor sürücü','motor driver'],['sürücü modülü','driver module'],['IMU modülü','IMU module'],['pusula modülü','compass module'],
  ['mesafe sensörü','distance sensor'],['Optik akış sensörü','Optical flow sensor'],['akım sensörü','current sensor'],['ultrasonik mesafe','ultrasonic rangefinder'],
  ['barometre','barometer'],['Çıplak aksiyon kamerası','Naked action camera'],['Aksiyon kamerası (kasalı)','Action camera (cased)'],['HD kayıt kamerası','HD recording camera'],
  ['Termal kamera modülü','Thermal camera module'],['Dijital video hava ünitesi','Digital video air unit'],['hava ünitesi','air unit'],['kamera','camera'],['anten','antenna'],
  ['gimbal + kamera','gimbal + camera'],['eksen','axis'],['alıcı','receiver'],['Telemetri radyosu','Telemetry radio'],['modülü','module'],['modem','modem'],
  ['Acil durum paraşütü','Emergency parachute'],['mikro','micro'],['Kayıp drone bulucu (bağımsız pilli buzzer)','Lost-drone finder (self-powered buzzer)'],['GPS takip cihazı','GPS tracker'],
  ['İniş takımı (karbon, çift kızak)','Landing gear (carbon, twin skid)'],['İniş takımı','Landing gear'],['Güç modülü (akım + gerilim)','Power module (current + voltage)'],
  ['Yük bırakma sistemi (servo + kanca)','Payload drop (servo + hook)'],['Spot ışığı','Spotlight'],['konnektör','connector'],['Batarya kayışı','Battery strap'],
  ['Pervane koruması','Prop guard'],['Faydalı yük','Payload'],['Kablo, vida, kayış','Wires, screws, straps'],['LED şerit','LED strip'],
  ['Mikro fırçalı drone gövdesi (8520 uyumlu)','Micro brushed drone frame (8520 compatible)'],['tiny whoop gövdesi','tiny whoop frame'],['3D baskı gövde','3D-printed frame'],
  ['cinewhoop gövdesi (ductlu)','cinewhoop frame (ducted)'],['freestyle karbon gövde','freestyle carbon frame'],['karbon gövde','carbon frame'],['kuadkopter gövdesi','quadcopter frame'],
  ['Heksakopter gövdesi','Hexacopter frame'],['gövde (iniş takımlı)','frame (with landing gear)'],['kuad gövde','quad frame'],['Okta X8 gövde','Octa X8 frame'],['Heksa','Hexa'],['gövdesi','frame'],['gövde','frame'],
  ['toothpick gövde','toothpick frame'],['karbon','carbon'],[' kanat','-blade'],['kanat','blade'],['tekli','single'],['yığını','stack'],['taşıyıcı kart dahil','with carrier board'],
  ['FC + ESC + alıcı','FC + ESC + RX'],['AIO whoop kartı','AIO whoop board'],['Batarya','Battery'],['Pervane','Prop'],['Motor','Motor'],['kızak','skid'],['ductlu','ducted'],
  ['Kablo, konnektör, bant','Wires, connectors, tape'],['MOSFET sürücü','MOSFET driver'],['IMU / MPU modülü','IMU / MPU module'],['Uçuş kontrolcüsü','Flight controller'],
  ['Gövde','Frame'],['Yeni bileşen','New part'],['inç','in'],
  ['yarış gövdesi','racing frame'],['Ahşap / kontrplak eğitim gövdesi','Wood / plywood training frame'],['Alüminyum profil gövde (DIY)','Aluminium profile frame (DIY)'],
  ['whoop kartı','whoop board'],['(modül + soğutucu)','(module + heatsink)'],['füzyonlu','with sensor fusion'],['optik akış sensörü','optical flow sensor'],
  ['kamera eğme servosu','camera tilt servo'],['çift anten','dual antenna'],['ESP32 dahili, ek ağırlık yok','built into the ESP32, no extra weight'],['tarım sınıfı','agricultural class'],
  ['Pervane koruma halkası (tam çevre)','Full prop guard ring'],['Batarya alarmı (düşük gerilim buzzer)','Battery alarm (low-voltage buzzer)'],['Güç dağıtım kartı','Power distribution board'],
  ['LC filtre / kapasitör','LC filter / capacitor'],['Titreşim sönümleyici (IMU için)','Vibration damper (for IMU)'],
  ['3D baskı TPU parçalar (anten tutucu, kamera yuvası)','3D-printed TPU parts (antenna mount, camera mount)'],['Pervane vidaları ve somunları','Prop screws and nuts'],
  ['Çift taraflı bant ve cırt','Double-sided tape and velcro'],['Uzaktan kimlik (Remote ID) modülü','Remote ID module'],['pinsiz','no headers'],['tekli, SMD','single, SMD'],
  ['(tekli)','(single)'],['verimli','efficient'],['agresif','aggressive'],['7,4 V uyumlu','7.4 V compatible'],['direksiz','no mast'],['direkli','with mast'],['VTX dahil','VTX included'],
  ['eğitim','training'],['Güç modülü','Power module'],['akım + gerilim','current + voltage'],
];
NAME_EN.push(['çıplak modül','bare module'],['nem dahil','with humidity'],['pusula','compass'],['bölge','zones'],['su geçirmez','waterproof'],['Hava hızı sensörü','Airspeed sensor'],
  ['Hall etkili devir sensörü','Hall-effect RPM sensor'],['sıcaklık sensörü','temperature sensor'],['termal sensör','thermal sensor'],['görüntü işleme','machine vision'],['aksiyon kamerası','action camera'],
  ['kamerasız','no camera'],['Yakınlaştırmalı kamera (10× optik)','Zoom camera (10× optical)'],['Haritalama kamerası','Mapping camera'],['Çok bantlı tarım kamerası','Multispectral farm camera'],
  ['Uydu modemi','Satellite modem'],['metal dişli','metal gear'],['Su geçirmez kaplama (konformal)','Conformal waterproof coating'],['Karbon kol borusu (yedek)','Carbon arm tube (spare)'],
  ['İlaçlama tankı (5 L, boş)','Spray tank (5 L, empty)'],['İlaçlama pompası + nozullar','Spray pump + nozzles'],['Kargo kutusu','Cargo box'],['Vinç (yük indirme)','Winch (payload lowering)'],
  ['Navigasyon LED seti','Navigation LED set'],['Anten uzatma kablosu','Antenna extension cable'],['Soğutucu fan','Cooling fan'],['Kapasitör (470 µF, düşük ESR)','Capacitor (470 µF, low ESR)'],
  ['Motor durdurma anahtarı (kill switch)','Motor kill switch'],['Köpük tampon','Foam bumper'],['Çarpışma önleme radarı','Collision-avoidance radar'],['standart','standard'],['Telemetri radyosu','Telemetry radio']);
NAME_EN.sort((a,b)=>b[0].length-a[0].length);

const PATS = [];
for (const k of Object.keys(EN)) if (k.includes('{}')) {
  const re = new RegExp('^' + k.split('{}').map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('(.+?)') + '$', 's');
  PATS.push([re, EN[k]]);
}
PATS.sort((a,b)=>b[0].source.length-a[0].source.length);

function trName(s){ let o=s; for (const [a,b] of NAME_EN) if (o.includes(a)) o=o.split(a).join(b); return o; }
function T(s){
  if (LANG==='tr' || s==null) return s;
  s=String(s); const lead=s.match(/^\s*/)[0], trail=s.match(/\s*$/)[0], k=s.trim();
  if (!k) return s;
  if (EN[k]!=null) return lead+EN[k]+trail;
  if (k.includes(' · ')) return lead+k.split(' · ').map(p=>T(p)).join(' · ')+trail;
  for (const [re,out] of PATS){ const m=k.match(re); if (m) return lead+out.replace(/\{(\d)\}/g,(_,i)=>T(m[+i]))+trail; }
  return lead+trName(k)+trail;
}
const locale = () => LANG==='en' ? 'en-US' : 'tr-TR';

/* ---- sabit HTML çevirisi ---- */
const ORIG_TEXT = new WeakMap(), ORIG_HTML = new WeakMap(); let i18nBooted=false;
function i18nStatic(root=document.body){
  root.querySelectorAll('[data-en-html]').forEach(el=>{ if(!ORIG_HTML.has(el)) ORIG_HTML.set(el, el.innerHTML); el.innerHTML = LANG==='en' ? el.dataset.enHtml : ORIG_HTML.get(el); });
  const skip = n => n.parentElement && n.parentElement.closest('script,style,[data-i18n-skip],[data-en-html],svg,code,pre');
  const w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n=> /\S/.test(n.nodeValue)&&!skip(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT});
  // Yalnızca Türkçe iken ilk kez görülen düğümlerin aslı saklanır; İngilizce iken yeni görülen düğümler zaten T() ile üretilmiştir.
  for (let n; (n=w.nextNode());){ if(!ORIG_TEXT.has(n)){ if(LANG!=='tr' && i18nBooted) continue; ORIG_TEXT.set(n, n.nodeValue); } const o=ORIG_TEXT.get(n); n.nodeValue = LANG==='en' ? T(o) : o; }
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>{
    if (el.closest('[data-i18n-skip]')) return;
    for (const a of ['placeholder','aria-label','title']){ if(!el.hasAttribute(a)) continue; const key='i18n'+a.replace('-','');
      if (el.dataset[key]==null){ if(LANG!=='tr' && i18nBooted) continue; el.dataset[key]=el.getAttribute(a); } el.setAttribute(a, LANG==='en' ? T(el.dataset[key]) : el.dataset[key]); }
  });
  document.querySelectorAll('[data-lang]').forEach(el=>{ el.hidden = el.dataset.lang!==LANG; });
  document.documentElement.lang = LANG; i18nBooted=true;
  document.title = BRAND;
}
function initLang(){
  let saved=null; try{ saved=localStorage.getItem('hoverlab-lang'); }catch(e){}
  LANG = saved || ((navigator.language||'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en');
}
initLang();
const tt = s => T(s);  // kısa ad: bazı fonksiyonlarda T yerel değişken adı olarak kullanılıyor
