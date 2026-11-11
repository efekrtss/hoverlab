// Fizik modelinin sağlamlık testleri: node --test tests/
// Tarayıcıdaki gibi core.js + catalog.js + physics.js aynı bağlamda çalıştırılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function load() {
  const ctx = vm.createContext({ console, navigator: { language: 'tr' }, setTimeout });
  for (const f of ['core', 'i18n', 'catalog', 'physics', 'compat', 'standcal', 'designer', 'flight', 'mission', 'plane', 'istanbul', 'plane3d', 'workshop', 'control', 'car', 'glider', 'arm', 'theory', 'lessons']) {
    vm.runInContext(readFileSync(new URL(`../src/js/${f}.js`, import.meta.url), 'utf8'), ctx, { filename: `${f}.js` });
  }
  vm.runInContext('var S = null;', ctx);
  const run = (code) => vm.runInContext(code, ctx);
  const use = (preset) => run(`S = JSON.parse(JSON.stringify({motorCount:PRESETS.${preset}.motorCount, components:PRESETS.${preset}.components,
      motor:PRESETS.${preset}.motor, prop:{...PRESETS.${preset}.prop, ct:'', cp:''}, bat:PRESETS.${preset}.bat, env:PRESETS.${preset}.env})); derive();`);
  return { run, use };
}
const g = (N) => N / 9.80665 * 1000;

test('hava yoğunluğu: deniz seviyesi 15 °C ≈ 1,225 kg/m³', () => {
  const { run } = load();
  assert.ok(Math.abs(run('airDensity(0, 15)') - 1.225) < 0.002);
  assert.ok(run('airDensity(2000, 15)') < run('airDensity(0, 15)'));
});

test('itki gazla birlikte monoton artar', () => {
  const { run, use } = load();
  for (const p of ['fpv5', 'f450', 'lr7', 'micro']) {
    use(p);
    let prev = -1;
    for (let d = 0; d <= 1.0001; d += 0.05) {
      const t = run(`operate(${d}).Tm`);
      assert.ok(t >= prev - 1e-9, `${p}: gaz ${d.toFixed(2)} itkisi düştü`);
      prev = t;
    }
  }
});

test('F450 + 2212 920KV + 1045 + 3S: tam gaz motor başına 650–1000 g (yaygın test tablolarında ~800 g)', () => {
  const { run, use } = load(); use('f450');
  const t = g(run('operate(1).Tm'));
  assert.ok(t > 650 && t < 1000, `hesaplanan ${t.toFixed(0)} g`);
});

test('5" FPV 2306 1750KV 6S: tam gaz motor başına 1200–2100 g', () => {
  const { run, use } = load(); use('fpv5');
  const t = g(run('operate(1).Tm'));
  assert.ok(t > 1200 && t < 2100, `hesaplanan ${t.toFixed(0)} g`);
});

test('hover: toplam itki ağırlığa eşit, gaz 0–1 arasında', () => {
  const { run, use } = load();
  for (const p of ['fpv5', 'f450', 'lr7', 'micro']) {
    use(p);
    const h = run('hoverAt(C.Voc)');
    assert.ok(h && h.d > 0 && h.d < 1, `${p}: hover bulunamadı`);
    const W = run('C.massKg') * 9.80665;
    assert.ok(Math.abs(h.Ttot - W) / W < 0.01, `${p}: hover itkisi ağırlıktan sapıyor`);
  }
});

test('mikro 8520 tasarımı: itki/ağırlık 1,2–1,9 arası (fırçalı 1S için gerçekçi aralık)', () => {
  const { run, use } = load(); use('micro');
  const tw = run('operate(1).Ttot') / (run('C.massKg') * 9.80665);
  assert.ok(tw > 1.2 && tw < 1.9, `hesaplanan ${tw.toFixed(2)}`);
});

test('boş tasarım: kütle 0, hover yok, hata atmaz', () => {
  const { run, use } = load(); use('blank');
  assert.equal(run('C.massKg'), 0);
  assert.equal(run('hoverAt(C.Voc)'), null);
});

test('katalogdaki her motor, pervane ve bataryanın teknik değeri var', () => {
  const { run } = load();
  assert.ok(run('CATALOG.length') >= 500, 'katalog en az 500 parça');
  const names = run('CATALOG.map(i => i.name)');
  assert.equal(new Set(names).size, names.length, 'yinelenen parça adı');
  const bad = run(`CATALOG.filter(it => ['motor','prop','battery'].includes(it.cat) && !it.spec).map(it => it.name)`);
  assert.deepEqual([...bad], []);
});

test('paraşüt iniş hızı: v = √(2mg / (ρ·1,5·A))', () => {
  const { run } = load();
  const v = run('chuteSpeed(1, 0.6, 1.225)');
  assert.ok(Math.abs(v - Math.sqrt(2 * 9.80665 / (1.225 * 1.5 * 0.6))) < 1e-9);
  assert.ok(run('chuteSpeed(5, 3)') < 5, 'okta şablonundaki paraşüt 5 m/s altında indirmeli');
  assert.equal(run('chuteSpeed(1, 0)'), Infinity);
});

test('heksa ve okta şablonları havada durabiliyor', () => {
  const { run, use } = load();
  for (const p of ['hexa6', 'octa8']) { use(p); assert.ok(run('hoverAt(C.Voc)'), `${p} hover yapamıyor`); }
});

test('çeviri: İngilizce kalıplar sayıları taşıyor, katalog adları Türkçe harf içermiyor', () => {
  const { run } = load();
  run('LANG = "en"');
  assert.equal(run('T("İtki/ağırlık 1.48.")'), 'Thrust-to-weight 1.48.');
  assert.equal(run('T("Tam gazda 1.4 A, sınırın %35 kadarı.")'), '1.4 A at full throttle, 35% of the limit.');
  assert.equal(run('T("11 parça · 502 g")'), '11 parts · 502 g');
  const bad = run('CATALOG.map(x => T(x.name)).filter(n => /[çğıöşüÇĞİÖŞÜ]/.test(n))');
  assert.deepEqual([...bad], []);
  run('LANG = "tr"');
  assert.equal(run('T("Kalkış kütlesi")'), 'Kalkış kütlesi');
});

test('uygunluk: hazır şablonlar kritik uyumsuzluk içermez', () => {
  const { run, use } = load();
  for (const p of ['fpv5', 'lr7', 'f450', 'micro', 'hexa6', 'octa8']) {
    use(p);
    const e = run('compatEval(S, {full: operate(1), checks: []})');
    const bad = e.items.filter((x) => x.l === 'bd').map((x) => x.t);
    assert.equal(bad.length, 0, `${p}: ${bad.join(', ')}`);
    assert.equal(e.missing, 0, `${p}: eksik parça`);
  }
});

test('uygunluk: yanlış eşleşmeler yakalanır', () => {
  const { run, use } = load();
  use('fpv5');
  run(`S.prop = {d:7, p:4, b:2, ct:'', cp:''}; S.components = S.components.map(c => c.cat==='esc' ? {name:'MOSFET sürücü modülü (4 kanal)', w:3, qty:1, pm:false, cat:'esc'} : c); derive();`);
  const t = run('compatEval(S, {full: operate(1), checks: []}).items.filter(x => x.l==="bd").map(x => x.t).join("|")');
  assert.match(t, /Pervane gövdeye sığmıyor/);
  assert.match(t, /Fırçasız motora fırçalı sürücü/);
  assert.match(t, /Batarya ESC için yüksek gerilimli/);
  use('micro');
  run(`S.bat.cells = 3; derive();`);
  assert.match(run('compatEval(S, {full: operate(1), checks: []}).items.map(x => x.t).join("|")'), /Gerilim fırçalı motor için fazla/);
});

test('akıllı tasarımcı: hedefe uyan, uyumlu ve gerçekçi tasarımlar önerir', async () => {
  const { run, use } = load();
  use('fpv5');
  const r = await run(`designSearch({size:'micro', use:'general', n:4, minTime:0, payload:0, chem:'any', elec:'auto'})`);
  assert.ok(r.results.length >= 1, 'öneri yok');
  for (const x of r.results) {
    assert.ok(x.tw >= 3 * 0.98, `itki/ağırlık düşük: ${x.tw}`);
    assert.ok(x.hover <= 0.52, `hover gazı yüksek: ${x.hover}`);
    assert.ok(x.mass <= 30 * 2.6 * 2.6, `mikro için fazla ağır: ${x.mass}`);
    run(`S = ${JSON.stringify(x.state)}; derive();`);
    const bad = run('compatEval(S, {full: operate(1), checks: []}).items.filter(i => i.l === "bd").length');
    assert.equal(bad, 0, `${x.motor}: kritik uyumsuzluk`);
  }
  // arama sonrası kullanıcının tasarımı değişmemeli
  use('fpv5'); const before = run('JSON.stringify(S)');
  await run(`designSearch({size:'micro', use:'race', n:4})`);
  assert.equal(run('JSON.stringify(S)'), before);
  const none = await run(`designSearch({size:'micro', use:'race', n:8})`);
  assert.equal(none.results.length, 0); assert.ok(none.noFrame);
});

test('görev: yalnız hover görevi, özet kutusundaki hover süresiyle tutarlı', () => {
  const { run, use } = load();
  for (const p of ['fpv5', 'f450', 'lr7', 'hexa6']) {
    use(p);
    const h = run('hoverAt(C.Voc)');
    const tmin = (run('S.bat.cap') / 1000 * run('S.bat.usable') / 100) / h.Ib * 60;
    const short = run(`missionRun({wind:0, segs:[{t:'hover', time:${tmin * 60 * 0.85}}]})`);
    assert.equal(short.fail, null, `${p}: kısa hover tamamlanmalı`);
    assert.ok(short.soc > short.floor - 0.02, `${p}: %85 sürede kullanılabilir sınırın altına inmemeli (${short.soc})`);
    const long = run(`missionRun({wind:0, segs:[{t:'hover', time:${tmin * 60 * 1.5}}]})`);
    assert.ok(long.fail || long.soc < long.floor, `${p}: 1,5 kat sürede yedeğe girmeli`);
  }
});

test('görev: seyir hover\'dan, karşı rüzgâr arka rüzgârdan pahalı; yük bırakınca akım düşer', () => {
  const { run, use } = load(); use('f450');
  const hov = run(`missionRun({wind:0, segs:[{t:'hover', time:60}]}).mAh`);
  const cru = run(`missionRun({wind:0, segs:[{t:'cruise', dist:900, v:15, dir:'head'}]}).mAh`);
  assert.ok(cru > hov, `seyir ${cru} ≤ hover ${hov}`);
  const head = run(`missionRun({wind:5, segs:[{t:'cruise', dist:600, v:10, dir:'head'}]})`);
  const tail = run(`missionRun({wind:5, segs:[{t:'cruise', dist:600, v:10, dir:'tail'}]})`);
  assert.ok(head.segs[0].I > tail.segs[0].I, 'karşı rüzgârda akım daha yüksek olmalı');
  assert.ok(Math.abs(head.dist - 600) < 1 && Math.abs(head.t - 60) < 0.5);
  run(`S.components.push({name:'Faydalı yük', w:300, qty:1, pm:false, cat:'other'}); derive();`);
  const r = run(`missionRun({wind:0, segs:[{t:'hover', time:30}, {t:'drop', g:300}, {t:'hover', time:30}]})`);
  assert.ok(r.segs[2].I < r.segs[0].I - 0.5, `bırakmadan sonra akım düşmeli (${r.segs[0].I} → ${r.segs[2].I})`);
  assert.ok(Math.abs(r.segs[1].dropped - 300) < 1e-6);
});

test('görev: imkânsız hız ve batarya bitişi yakalanır, kullanıcının durumu değişmez', () => {
  const { run, use } = load(); use('micro');
  const before = run('JSON.stringify(S)');
  const fast = run(`missionRun({wind:0, segs:[{t:'climb', h:5, vz:1}, {t:'cruise', dist:2000, v:40, dir:'head'}, {t:'descend', h:5, vz:1}]})`);
  assert.ok(fast.fail && ['tilt', 'thrust'].includes(fast.fail.why), 'mikro drone 40 m/s uçamaz');
  assert.equal(fast.segs[2].status, 'skip');
  const flat = run(`missionRun({wind:0, segs:[{t:'hover', time:36000}]})`);
  assert.equal(flat.fail && flat.fail.why, 'battery');
  assert.equal(flat.soc, 0);
  assert.equal(run('JSON.stringify(S)'), before);
  use('blank'); assert.ok(run(`missionRun({wind:0, segs:[{t:'hover', time:10}]}).empty`));
});

test('görev: en verimli seyir hızı gerçekçi aralıkta', () => {
  const { run, use } = load();
  for (const [p, lo, hi] of [['fpv5', 6, 35], ['lr7', 6, 30], ['f450', 4, 25]]) {
    use(p); const b = run('missionBest()');
    assert.ok(b && b.v >= lo && b.v <= hi, `${p}: ${b && b.v} m/s`);
    assert.ok(b.vmax >= b.v && b.range > 0);
  }
});

test('uçak: hazır tasarımlar uçar, değerler gerçekçi aralıkta', () => {
  const { run, use } = load(); use('fpv5');
  for (const k of ['trainer', 'wing', 'glider', 'lr', 'vtol']) {
    const r = run(`plEval({...PL_DEF, ...PL_PRESETS.${k}})`);
    assert.ok(r.flies, `${k}: uçamıyor`);
    assert.ok(r.Vs > 4 && r.Vs < 12, `${k}: stall ${r.Vs}`);
    assert.ok(r.best.V >= 1.3 * r.Vs - 1e-9 && r.Vmax > r.best.V, `${k}: hız sırası`);
    assert.ok(r.LDmax > 6 && r.LDmax < 25, `${k}: L/D ${r.LDmax}`);
    assert.ok(r.tmin > 5 && r.tmin < 120, `${k}: süre ${r.tmin}`);
    assert.equal(run(`plChecks(plEval({...PL_DEF, ...PL_PRESETS.${k}})).filter(x => x.l === 'bd').length`), 0, `${k}: kritik uyarı`);
  }
  assert.ok(run('plEval({...PL_DEF, ...PL_PRESETS.glider}).LDmax') > run('plEval({...PL_DEF, ...PL_PRESETS.trainer}).LDmax'), 'planör daha iyi süzülmeli');
});

test('uçak: stall hızı ve süzülme oranı formülle aynı; kullanıcının tasarımı değişmez', () => {
  const { run, use } = load(); use('f450');
  const before = run('JSON.stringify(S)');
  const r = run(`plEval({...PL_DEF, ...PL_PRESETS.trainer})`);
  const W = r.massG / 1000 * 9.80665;
  assert.ok(Math.abs(r.Vs - Math.sqrt(2 * W / (r.rho * r.Sw * 1.2))) < 1e-9);
  assert.ok(Math.abs(r.LDmax - 0.5 * Math.sqrt(Math.PI * 0.8 * r.AR / r.CD0)) < 1e-9);
  assert.equal(run('JSON.stringify(S)'), before);
  // daha büyük kanat → daha düşük stall hızı; daha ağır → daha yüksek
  assert.ok(run(`plEval({...PL_DEF, ...PL_PRESETS.trainer, chord:0.3}).Vs`) < r.Vs);
  assert.ok(run(`plEval({...PL_DEF, ...PL_PRESETS.trainer, payload:500}).Vs`) > r.Vs);
  // bozuk girdi güvenli değerlere çekilir
  const z = run(`plSanitize({span:'abc', chord:-5, motor:'yok', n:7, type:'x'})`);
  assert.equal(z.type, 'plane'); assert.equal(z.n, 1); assert.equal(z.motor, run('PL_DEF.motor')); assert.ok(z.chord >= 0.03);
});

test('VTOL: hover, seyirden pahalı; kaldırma düzeneği uçuş süresini kısaltır', () => {
  const { run, use } = load(); use('fpv5');
  const r = run(`plEval({...PL_DEF, ...PL_PRESETS.vtol})`);
  assert.ok(r.vtol.hov && r.vtol.hov.d < 0.75, 'hover yapabilmeli');
  assert.ok(r.vtol.hov.Ib > 1.8 * r.best.I, 'hover akımı seyir akımından belirgin yüksek olmalı');
  assert.ok(r.mission.mAh > 0 && r.mission.mAh < r.mission.mrMAh, 'kanatlı görev, drone gibi uçmaktan ucuz olmalı');
  assert.ok(r.plain.tmin > r.tmin, 'kaldırma düzeneği olmadan daha uzun uçmalı');
  const heavy = run(`plEval({...PL_DEF, ...PL_PRESETS.vtol, payload:6000})`);
  assert.ok(run(`plChecks(plEval({...PL_DEF, ...PL_PRESETS.vtol, payload:6000})).some(x => x.l === 'bd')`), 'aşırı yükte kritik uyarı');
});

test('uçak animasyonu: kalkar, tırmanır, gazsız ve burnu yukarıda stall olur', () => {
  const { run, use } = load(); use('fpv5');
  run(`PL.p = plSanitize({...PL_DEF, ...PL_PRESETS.trainer}); PL.r = plEval(PL.p); pvTables(); pvReset();`);
  const fly = (sec) => run(`for (let i = 0; i < ${sec * 240}; i++) pvStep(1/240); PV.s`);
  run('pvSetThr(1)');
  let s = fly(5);
  assert.equal(s.mode, 'air', 'tam gazda 5 sn içinde havalanmalı');
  assert.ok(s.h > 2, `kalkıştan sonra tırmanmalı (h=${s.h})`);
  run('pvSetThr(0); PV.keys.s = 1');
  const stalled = run(`(() => { let st = false; for (let i = 0; i < 8 * 240; i++){ pvStep(1/240); st = st || PV.s.stall; } return st; })()`);
  run('PV.keys.s = 0');
  assert.ok(stalled, 'gazsız ve burun yukarıda stall olmalı');
  // gaz açılıp burun bırakılınca toparlanır
  run('pvSetThr(0.7)'); s = fly(8);
  assert.ok(!s.stall && !s.crashed, 'toparlanmalı');
});

test('VTOL animasyonu: dikey kalkar, hızlanınca uçak moduna geçer, yumuşak iner', () => {
  const { run, use } = load(); use('fpv5');
  run(`PL.p = plSanitize({...PL_DEF, ...PL_PRESETS.vtol}); PL.r = plEval(PL.p); pvTables(); pvReset();`);
  const fly = (sec) => run(`for (let i = 0; i < ${sec * 240}; i++) pvStep(1/240); PV.s`);
  let s = fly(1);
  assert.ok(s.I < 2, `yerde beklerken kaldırma motorları çalışmamalı (${s.I} A)`);
  run('PV.keys.up = 1'); s = fly(4); run('PV.keys.up = 0');
  assert.ok(s.lift && s.h > 5, `dikey kalkmalı (h=${s.h})`);
  run('pvTransition()'); assert.ok(run('PV.s.lift'), 'hızsız geçiş reddedilmeli');
  run('pvSetThr(1)'); s = fly(10);
  const Ihover = s.I; run('pvTransition()'); s = fly(3);
  assert.ok(!s.lift && s.mode === 'air', 'uçak moduna geçmeli');
  assert.ok(s.I < Ihover, 'uçak modunda akım düşmeli');
  run('pvTransition(); pvSetThr(0)'); fly(15); run('PV.keys.down = 1'); s = fly(15);
  assert.equal(s.mode, 'ground'); assert.ok(!s.crashed, 'yumuşak inmeli');
  assert.match(run('PV.note'), /Dikey iniş tamam/);
});

test('test standı: CSV ayrıştırma (ayraçlar, ondalık virgül, µs, başlık)', () => {
  const { run } = load();
  let r = run(`standParse('gaz %; itki (g); akım (A)\\n25; 180; 1,1\\n50;520;4,6\\n\\n# yorum\\n100; 1380', 'g')`);
  assert.equal(r.pts.length, 3); assert.equal(r.pts[0].I, 1.1); assert.equal(r.pts[2].I, null); assert.equal(r.mode, 'pct');
  r = run(`standParse('throttle,thrust\\n1250,2.0\\n1500,5.1\\n2000,13.5', 'N')`);
  assert.equal(r.mode, 'us'); assert.equal(JSON.stringify(r.pts.map(p => p.d)), '[25,50,100]');
  assert.ok(Math.abs(r.pts[2].T - 13.5 / 9.80665 * 1000) < 1e-6, 'N → g çevrilmeli');
  r = run(`standParse('0.5 300 2,5\\n1.0, 900, 9.1\\nabc\\n0.75 x', 'g')`);
  assert.equal(r.mode, 'frac'); assert.equal(JSON.stringify(r.pts.map(p => p.d)), '[50,100]'); assert.equal(r.skipped, 1);
});

test('test standı: bilinen Cₜ ve Cₚ yapay ölçümden geri bulunur', () => {
  const { run, use } = load();
  for (const p of ['f450', 'fpv5']) {
    use(p);
    const ct0 = run('C.ct'), cp0 = run('C.cp'), ctT = ct0 * 0.8, cpT = cp0 * 1.25;
    const pts = run(`standWith(${ctT}, ${cpT}, () => [20,35,50,65,80,100].map(d => { const m = standEval(d/100); return {d, T:m.T, I:m.I}; }))`);
    run(`var PTS = ${JSON.stringify(pts)}`);
    const f = run('standFit(PTS)');
    assert.ok(f.cpFit, `${p}: akım varken Cₚ uydurulmalı`);
    assert.ok(Math.abs(f.cp / cpT - 1) < 0.01, `${p}: Cₚ ${f.cp} ≠ ${cpT}`);
    assert.ok(Math.abs(f.ct / ctT - 1) < 0.01, `${p}: Cₜ ${f.ct} ≠ ${ctT}`);
    assert.ok(f.after.t < 0.5 && f.after.i < 0.5, `${p}: uydurma sonrası sapma küçük olmalı`);
    assert.ok(f.before.t > f.after.t, `${p}: kalibrasyon sapmayı azaltmalı`);
    assert.ok(Math.abs(run('C.ct') - ct0) < 1e-12 && Math.abs(run('C.cp') - cp0) < 1e-12, `${p}: tasarım değişmeden kalmalı`);
    assert.ok(f.hovAfter.d > f.hovBefore.d, `${p}: daha zayıf pervane hover gazını artırmalı`);
  }
});

test('test standı: akım yoksa yalnız Cₜ uydurulur; az nokta reddedilir', () => {
  const { run, use } = load();
  use('f450');
  const ct0 = run('C.ct'), cp0 = run('C.cp');
  const pts = run(`standWith(${ct0 * 1.15}, null, () => [30,60,90].map(d => ({d, T:standEval(d/100).T, I:null})))`);
  run(`var PTS = ${JSON.stringify(pts)}`);
  const f = run('standFit(PTS)');
  assert.ok(!f.cpFit); assert.equal(f.cp, cp0);
  assert.ok(Math.abs(f.ratio - 1.15) < 1e-6, `oran ${f.ratio}`);
  assert.equal(run('standFit(PTS.slice(0, 2))'), null);
  assert.match(run('standSample()'), /^# örnek/);
});

// ---- kontrol laboratuvarı (control.js) ----
test('kontrol: matris üsteli ve ayrıklaştırma (integratör: Ad = 1, Bd = Ts)', () => {
  const { run } = load();
  assert.ok(Math.abs(run('cmExpm([[0,1],[0,0]])[0][1]') - 1) < 1e-12);
  assert.ok(Math.abs(run('cmExpm([[1]])[0][0]') - Math.E) < 1e-9);
  assert.ok(Math.abs(run('cmC2d([[0]],[1],0.01).Bd[0]') - 0.01) < 1e-12);
});

test('kontrol: başlangıç ayarlarıyla beş denetleyici dört sistemde de kararlı ve hedefe oturuyor', () => {
  const { run } = load();
  for (const p of ['roll', 'car', 'pend', 'alt']) for (const c of ['pid', 'lqr', 'mpc', 'fuzzy', 'smc']) {
    const m = run(`ctlSim('${p}','${c}',CT_DEF.${p}.${c},{dist:0}).m`);
    assert.ok(!m.unstable, `${p}/${c} kararsız`);
    assert.ok(m.rise !== null && m.os < 45, `${p}/${c}: yükselme ${m.rise}, aşım ${m.os}`);
    assert.ok(m.sse < 0.08 * Math.abs(run(`CT_PLANTS.${p}.ref`)), `${p}/${c}: kalıcı hata ${m.sse}`);
    assert.ok(!run(`ctlSim('${p}','${c}',CT_DEF.${p}.${c},{dist:1,noise:1,delay:10}).m.unstable`), `${p}/${c} gürültü ve gecikmede kararsız`);
  }
});

test('kontrol: integral etki sabit bozucuyu siler (LQR, yatış ekseni)', () => {
  const { run } = load();
  const r = run(`ctlSim('roll','lqr',CT_DEF.roll.lqr,{dist:1})`);
  assert.ok(Math.abs(r.y[r.y.length - 1] - 20) < 0.5, `son değer ${r.y[r.y.length - 1]}`);
  assert.ok(r.m.dev > 0.2, 'bozucu etkisi görülmeli');
});

test('kontrol: MPC sınıra takılmadıkça LQR ile aynı, sınır daralınca daha az aşım yapar', () => {
  const { run } = load();
  const a = run(`ctlSim('car','lqr',{q:1,qi:5,r:1},{dist:0}).m.iae`), b = run(`ctlSim('car','mpc',{q:1,qi:5,r:1,N:20},{dist:0}).m.iae`);
  assert.ok(Math.abs(a - b) < 1e-6, `LQR ${a}, MPC ${b}`);
  const l = run(`ctlSim('roll','lqr',CT_DEF.roll.lqr,{ulim:0.4}).m`), m = run(`ctlSim('roll','mpc',CT_DEF.roll.mpc,{ulim:0.4}).m`);
  assert.ok(!m.unstable && m.os < l.os - 3, `LQR aşım ${l.os}, MPC aşım ${m.os}`);
});

test('kontrol: Bode gecikme payı benzetimle tutarlı (payın yarısında kararlı, 1,3 katında kararsız)', () => {
  const { run } = load();
  for (const p of ['roll', 'pend']) {
    const b = run(`ctlBode('${p}',CT_DEF.${p}.pid,0)`);
    assert.ok(b.pm > 10 && b.pm < 90 && b.dm > 5, `${p}: faz payı ${b.pm}, gecikme payı ${b.dm}`);
    assert.ok(!run(`ctlSim('${p}','pid',CT_DEF.${p}.pid,{dist:0,delay:${b.dm * 0.5}}).m.unstable`), `${p}: yarım payda kararsız`);
    assert.ok(run(`ctlSim('${p}','pid',CT_DEF.${p}.pid,{dist:0,delay:${b.dm * 1.3}}).m.unstable`), `${p}: 1,3 kat payda hâlâ kararlı`);
  }
  // Birinci mertebe sistem + PI: faz −180°'yi kesmez, kazanç payı sonsuz
  assert.equal(run(`ctlBode('car',{kp:1,ki:1,kd:0},0).gmUp`) === null || run(`ctlBode('car',{kp:1,ki:1,kd:0},0).gmUp`) > 20, true);
});

test('kontrol: bulanık çıkarım tek ve sınırlı; Kalman ham ivmeölçerden iyi ve jiroskop kaymasını buluyor', () => {
  const { run } = load();
  assert.equal(run('ctFuzzy(0,0)'), 0);
  assert.equal(run('ctFuzzy(1,1)'), 1);
  assert.ok(Math.abs(run('ctFuzzy(0.3,-0.2)') + run('ctFuzzy(-0.3,0.2)')) < 1e-12);
  const k = run('kfSim()');
  assert.ok(k.rms.kal < k.rms.acc / 2 && k.rms.kal < k.rms.comp && k.rms.gyro > k.rms.acc, JSON.stringify(k.rms));
  assert.ok(Math.abs(k.biasEnd - 4) < 1, `kestirilen kayma ${k.biasEnd}`);
});

test('atölye: her modülün sayfası ve adresi tanımlı, adresler çakışmıyor', () => {
  const { run } = load();
  const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const mods = run('MODULES.map(m => ({id:m.id, el:m.el, hash:[...m.hash]}))');
  const seen = new Set();
  for (const m of mods) {
    assert.ok(html.includes(`id="${m.el}"`), `${m.id}: #${m.el} sayfada yok`);
    for (const h of m.hash) { assert.ok(!seen.has(h), `adres iki modülde: ${h}`); seen.add(h); assert.ok(html.includes(`id="${h}"`), `#${h} sayfada yok`); }
  }
});

// ---- hesap düzeltmeleri (v2.14) ----
test('batarya: hücre gerilimi eğrisi %10 dolulukta süreklidir', () => {
  const { run, use } = load(); use('fpv5');
  assert.ok(Math.abs(run('cellVoc(0.1001)') - run('cellVoc(0.0999)')) < 0.002);
  run('S.bat.chem = "liion"');
  assert.ok(Math.abs(run('cellVoc(0.1001)') - run('cellVoc(0.0999)')) < 0.002);
});

test('görev: tırmanış hover\'dan fazla, alçalış az güç ister (momentum teorisi)', () => {
  const { run, use } = load(); use('f450');
  const W = run('C.massKg') * 9.80665;
  assert.equal(run(`msClimbFactor(${W}, 0)`), 1);
  const up = run(`msClimbFactor(${W}, 3)`), dn = run(`msClimbFactor(${W}, -2)`);
  assert.ok(up > 1.05 && up < 1.6, `tırmanış çarpanı ${up}`);
  assert.ok(dn < 0.98 && dn >= 0.7, `alçalış çarpanı ${dn}`);
  const c = run(`missionRun({wind:0, segs:[{t:'climb', h:60, vz:3}]}).segs[0]`), h = run(`missionRun({wind:0, segs:[{t:'hover', time:20}]}).segs[0]`);
  assert.ok(c.I > h.I * 1.05, `tırmanış akımı ${c.I}, hover akımı ${h.I}`);
});

// ---- robot araba (car.js) ----
test('araba: başlangıç kiti gerçekçi hızda; kalıcı hızda motor kuvveti dirence eşit', () => {
  const { run } = load();
  const r = run('carEval(CAR_DEF)');
  assert.ok(r.flat.v > 0.45 && r.flat.v < 0.75, `hız ${r.flat.v}`);
  assert.ok(Math.abs(r.P.n * r.flat.tau / r.r - r.flat.F) < 0.01 * r.flat.F + 1e-6, 'kuvvet dengesi');
  assert.ok(r.maxSlope <= Math.atan(r.P.mu) * 180 / Math.PI + 0.01, `eğim ${r.maxSlope} çekiş sınırını aşamaz`);
  assert.ok(r.slope.v < r.flat.v && r.tmin > 30);
});

test('araba: TB6612 aynı arabada L298N\'den hızlı; 9 V pil ve zayıf sürücü yakalanır', () => {
  const { run } = load();
  assert.ok(run(`carEval({...CAR_DEF, driver:'tb6612'}).flat.v`) > run('carEval(CAR_DEF).flat.v') * 1.15);
  assert.ok(run(`carChecks(carEval({...CAR_DEF, bat:'pp3'})).some(c => c.l === 'bd')`));
  assert.ok(run(`carChecks(carEval({...CAR_DEF, motor:'gm37', driver:'l293d', bat:'lipo3s'})).some(c => c.l === 'bd')`));
  for (const p of ['starter', 'fast', 'line', 'carry', 'sumo', 'rover']) assert.ok(!run(`carChecks(carEval({...CAR_DEF, ...CAR_PRESETS.${p}})).some(c => c.l === 'bd')`), `${p} şablonunda kritik hata`);
});

test('araba: hızlı eleme (carFlags) ayrıntılı denetimlerle aynı sayıyı verir', () => {
  const { run } = load();
  const bad = run(`(() => { const out = []; const M = Object.keys(CAR_MOTORS), D = Object.keys(CAR_DRIVERS), B = Object.keys(CAR_BATS);
    for (let i = 0; i < 400; i++) { const x = {...CAR_DEF, motor:M[i % M.length], driver:D[(i * 7) % D.length], bat:B[(i * 11) % B.length], wheel:[43, 65, 120][i % 3], n:i % 2 ? 4 : 2, payload:(i % 5) * 400, slope:(i % 4) * 8};
      const r = carEval(x), c = carChecks(r), f = carFlags(r);
      if (f[0] !== c.filter(k => k.l === 'bd').length || f[1] !== c.filter(k => k.l === 'wn').length) out.push(i); }
    return out; })()`);
  assert.equal(JSON.stringify([...bad]), '[]');
});

test('araba: akıllı tasarımcı kritik hatasız 3 öneri verir, en hızlısı şablondan hızlıdır', () => {
  const { run } = load();
  const top = run(`carDesign('speed', CAR_DEF).map(o => ({v:o.r.flat.v, bad:carChecks(o.r).some(c => c.l === 'bd')}))`);
  assert.equal(top.length, 3);
  assert.ok(top.every(o => !o.bad) && top[0].v > run('carEval(CAR_DEF).flat.v'));
});

// ---- planör (glider.js) ----
test('planör: mesafe = yükseklik × süzülme oranı; ağır planör daha hızlı; dönüşte alçalma artar', () => {
  const { run } = load();
  const r = run('gliderEval(GL_DEF)');
  assert.ok(Math.abs(r.dist - r.P.h * r.LDmax) < 1e-6);
  assert.ok(r.LDmax > 9 && r.LDmax < 25 && r.ms.sink > 0.2 && r.ms.sink < 0.8, `L/D ${r.LDmax}, alçalma ${r.ms.sink}`);
  assert.ok(r.ms.V < r.bg.V && r.ms.V >= 1.05 * r.Vs - 1e-9);
  const hv = run('gliderEval({...GL_DEF, mass:1500})');
  assert.ok(hv.Vs > r.Vs * 1.3 && hv.ms.sink > r.ms.sink && Math.abs(hv.LDmax / r.LDmax - 1) < 0.2);
  assert.ok(r.circ.sink > r.ms.sink && r.circ.V > r.ms.V);
  assert.ok(run('gliderEval({...GL_DEF, wind:4}).distWind') < r.dist);
});

// ---- robot kol (arm.js) ----
test('robot kol: uçtaki yükün torku = m·g·L; ters kinematik hedefi tutturur', () => {
  const { run } = load();
  const t = run(`armTorques({L1:100, L2:100, L3:0, m1:0, m2:0, m3:0, s2:'sg90', s3:'sg90'}, 0, 0, 0, 0.5)`);
  const ms2 = 0.009;
  assert.ok(Math.abs(t[0] - 9.80665 * (0.5 * 0.2 + ms2 * 0.1)) < 1e-9 && Math.abs(t[1] - 9.80665 * 0.5 * 0.1) < 1e-9);
  const r = run('armEval(ARM_DEF)'), P = r.P, k = r.ik;
  const x = P.L1 * Math.cos(k.a1) + P.L2 * Math.cos(k.a2) + P.L3, y = P.L1 * Math.sin(k.a1) + P.L2 * Math.sin(k.a2);
  assert.ok(Math.abs(x - P.x) < 1e-6 && Math.abs(y - P.y) < 1e-6, `uç (${x}, ${y})`);
  assert.ok(r.pose.every((v, i) => v <= r.worst[i] + 1e-9), 'yatay tam açık kol en kötü durum olmalı');
  assert.equal(run('armIK(armSanitize(ARM_DEF), 5000, 0)'), null);
});

test('robot kol: güvenli yükte en zayıf eklemin payı 2; şablonlarda kritik hata yok', () => {
  const { run } = load();
  const mp = run('armEval(ARM_DEF).maxPay');
  const sf = run(`armEval({...ARM_DEF, payload:${mp}}).sf`);
  assert.ok(Math.abs(Math.min(...sf) - 2) < 0.01, `pay ${Math.min(...sf)}`);
  for (const p of ['mini', 'mid', 'big', 'xl']) assert.ok(!run(`armChecks(armEval(ARM_PRESETS.${p})).some(c => c.l === 'bd')`), p);
});

test('teori: her konu bir modüle bağlı, iki dilde dolu, formüllerde Türkçe harf kalmıyor', () => {
  const { run } = load();
  const bad = run(`THEORY.filter(t => !MODULES.some(m => m.id === t.mod && m.hash.includes(t.hash)) || t.s.some(s => !s[0] || !s[1] || !s[2] || !s[3])).map(t => t.id)`);
  assert.equal(JSON.stringify([...bad]), '[]');
  const tr = run(`THEORY.flatMap(t => t.s.filter(s => s[4]).map(s => thEn(s[4]))).filter(f => /[çğıöşüÇĞİÖŞÜ]/.test(f))`);
  assert.equal(JSON.stringify([...tr]), '[]');
});

// ---- v2.15: 3B sürüş kuvveti, tasarımcılar, dersler ----
test('araba: 3B sürüşün net kuvveti kalıcı hızda sıfır, duruşta pozitif', () => {
  const { run } = load();
  const r = run('(() => { const r = carEval(CAR_DEF); return {f0:r.net(0, 0), fv:r.net(r.flat.v, 0), fs:r.net(r.slope.v, r.P.slope * Math.PI / 180), m:r.m}; })()');
  assert.ok(r.f0 > 0 && Math.abs(r.fv) < 0.02 * r.f0 && Math.abs(r.fs) < 0.02 * r.f0, JSON.stringify(r));
});

test('robot kol ve planör tasarımcıları geçerli öneriler verir', () => {
  const { run } = load();
  const a = run('armDesign(ARM_DEF).map(o => ({sf:Math.min(...o.r.sf.slice(0, o.r.nj)), bad:armChecks(o.r).some(c => c.l === "bd"), mass:o.mass}))');
  assert.ok(a.length >= 1 && a.every(o => o.sf >= 2 - 1e-9 && !o.bad), JSON.stringify(a));
  assert.ok(a.every((o, i) => !i || o.mass >= a[i - 1].mass), 'hafiften ağıra sıralı');
  const g = run('gliderDesign("time", GL_DEF).map(o => o.r.tmin)');
  assert.equal(g.length, 3);
  assert.ok(g[0] >= run('gliderEval(GL_DEF).tmin') - 1e-9, 'en iyi öneri mevcut tasarımdan kötü olamaz');
});

test('dersler: araçların matematiği doğru (Simpson, Taylor, eğik atış, sönüm, özdeğer)', () => {
  const { run } = load();
  assert.ok(Math.abs(run('lsSimpson(Math.sin, 0, Math.PI)') - 2) < 1e-6);
  assert.ok(Math.abs(run('lsTaylor("sin", 9, 1)') - Math.sin(1)) < 1e-6 && Math.abs(run('lsTaylor("exp", 12, 1)') - Math.E) < 1e-6);
  assert.ok(Math.abs(run('lsTaylor("cos", 10, 1)') - Math.cos(1)) < 1e-6 && Math.abs(run('lsTaylor("ln", 15, 0.3)') - Math.log(1.3)) < 1e-6);
  const p = run('lsProjectile(20, 45, 0)');
  assert.ok(Math.abs(p.R - 400 / 9.80665) < 1e-6 && Math.abs(p.H - 100 / 9.80665) < 1e-6);
  const m = run('(() => { const r = lsMsd(1, 20, 100); return [r.z, r.kind, r.wn, Math.abs(r.x[r.x.length - 1])]; })()');
  assert.ok(Math.abs(m[0] - 1) < 1e-9 && m[1] === 'crit' && m[2] === 10 && m[3] < 0.01);
  const e = run('lsMat2(0, 1, -2, -3)');
  assert.equal(JSON.stringify([...e.eig.re]), '[-1,-2]');
  assert.ok(run('lsMat2(1, 2, 2, 4).inv') === null && run('lsMat2(0, -1, 1, 0).eig.im') === 1);
});

test('dersler: her konu iki dilde dolu; İngilizce formül ve kodlarda Türkçe harf kalmıyor; MATLAB betiği sistem matrislerini içeriyor', () => {
  const { run } = load();
  assert.equal(run('LESSONS.length'), 7);
  assert.equal(run('LESSONS.flatMap(t => t.s).filter(s => s.length !== 7 || s.some(x => !x)).length'), 0);
  const tr = run(`LESSONS.flatMap(t => t.s.map(s => lsEn(s[4]))).filter(f => /[çğıöşüÇĞİÖŞÜ]/.test(f))`);
  assert.equal(JSON.stringify([...tr]), '[]');
  const code = run('lsMatlab()');
  assert.ok(code.includes('A = [0 1 0; 0 0 1; 0 0 -33.333];') && code.includes('pid(Kp, Ki, Kd') && code.includes('lqr('));
});
