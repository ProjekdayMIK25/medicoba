/* =========================================================
   MEDILINK – logika aplikasi (tanpa framework)
   Navigasi memakai hash URL: #login, #home, #rme, #rme-216128, #laporan, #peta, #mutu, ...
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const fmtTgl = iso => { const d = new Date(iso + "T00:00:00"); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const fmtTglPendek = iso => { const [y,m,d] = iso.split("-"); return `${d}-${m}-${y}`; };
const num = n => String(n).replace(".", ",");
const PALET = ["#5b8def","#b48cf2","#f7a76c","#ffd560","#f27b8e","#7fd1c7","#c99ad8","#9bb7e0","#e8a0a0","#a5d6a7"];

const state = {
  user: null,
  patients: PATIENTS.map(p => ({ ...p, missing: [...p.missing] })),
  audit: AUDIT_UNIT.map(a => ({ ...a })),
  auditLog: [],
  risks: RISKS.map(r => ({ ...r })),
  surat: SKM_LIST.map(s => ({ ...s })),
  farmasiDone: new Set(),
  charts: {},
  lapPage: 1,
  map: null, mapLayer: null,
  history: []
};

/* ---------- utilitas ---------- */
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2600);
}
function openModal(html) { $("#modalBody").innerHTML = html; $("#modal").hidden = false; }
function closeModal() { $("#modal").hidden = true; }
$("#modalX").onclick = closeModal;
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });

function makeChart(id, config) {
  if (state.charts[id]) state.charts[id].destroy();
  const cv = document.getElementById(id);
  if (!cv || typeof Chart === "undefined") return;
  config.options = Object.assign({ responsive: true, maintainAspectRatio: false }, config.options || {});
  state.charts[id] = new Chart(cv, config);
}
if (typeof Chart !== "undefined") {
  Chart.defaults.font.family = '"Open Sans", system-ui, sans-serif';
  Chart.defaults.font.size = 11;
  Chart.defaults.color = "#5d6070";
}

function itemsFor(p) { return p.kasus === "Umum" ? [...KLPCM.Umum] : [...KLPCM.Umum, ...KLPCM[p.kasus]]; }
function skor(p) {
  const items = itemsFor(p);
  const miss = p.missing.filter(m => items.includes(m)).length;
  const ok = items.length - miss;
  return { ok, total: items.length, pct: Math.round(ok / items.length * 100), lengkap: miss === 0 };
}
function badgeStatus(lengkap) { return lengkap ? `<span class="badge b-ok">Lengkap</span>` : `<span class="badge b-no">Belum Lengkap</span>`; }
function riskLevel(s) { return s >= 15 ? ["ext","Ekstrem"] : s >= 10 ? ["high","Tinggi"] : s >= 5 ? ["mid","Sedang"] : ["low","Rendah"]; }
function fillSelect(sel, list, keepFirst = true) {
  const first = keepFirst ? sel.options[0].outerHTML : "";
  sel.innerHTML = first + list.map(v => `<option>${esc(v)}</option>`).join("");
}

/* ---------- logo (file assets/logo.png) ---------- */
const LOGO_SVG = `<img src="assets/logo.png" alt="Logo MEDILINK">`;
$$("[data-logo]").forEach(el => el.innerHTML = LOGO_SVG);

/* ---------- sesi ---------- */
try { state.user = JSON.parse(sessionStorage.getItem("medilink_user")); } catch (e) { state.user = null; }
function saveSession() { try { sessionStorage.setItem("medilink_user", JSON.stringify(state.user)); } catch (e) {} }
function logout() { state.user = null; try { sessionStorage.removeItem("medilink_user"); } catch (e) {} location.hash = "login"; }
$$("[data-logout]").forEach(b => b.onclick = logout);

function renderProfiles() {
  $$("[data-profile]").forEach(el => {
    el.innerHTML = `<span class="avatar">👤</span><span>${esc(state.user?.nama || "Admin")}<small>${esc(state.user?.peran || "")}</small></span><span class="chev">⌄</span>`;
    el.onclick = e => {
      e.stopPropagation();
      const open = el.querySelector(".profile-menu");
      $$(".profile-menu").forEach(m => m.remove());
      if (open) return;
      const m = document.createElement("div");
      m.className = "profile-menu";
      m.innerHTML = `<button data-act="profil">Profil</button><button data-act="pw">Ganti Password</button><button data-act="out">Logout</button>`;
      m.onclick = ev => {
        ev.stopPropagation();
        const a = ev.target.dataset.act; m.remove();
        if (a === "out") logout();
        if (a === "profil") openModal(`<h3>Profil Pengguna</h3><p>Nama: <b>${esc(state.user.nama)}</b><br>Email: ${esc(state.user.email)}<br>Peran: ${esc(state.user.peran)}</p>`);
        if (a === "pw") openModal(`<h3>Ganti Password</h3><div class="form-grid"><label class="span2">Password baru<input class="field" type="password" id="newPw"></label><div class="span2 row-btns"><span class="spacer"></span><button class="btn-navy sm" id="savePw">SIMPAN</button></div></div>`), $("#savePw").onclick = () => { const v = $("#newPw").value; if (v.length < 6) return toast("Password minimal 6 karakter"); USERS[0].password = v; closeModal(); toast("Password berhasil diganti"); };
      };
      el.appendChild(m);
    };
  });
}
document.addEventListener("click", () => $$(".profile-menu").forEach(m => m.remove()));

/* =========================================================
   LOGIN
   ========================================================= */
$("#togglePw").onclick = () => { const i = $("#loginPass"); i.type = i.type === "password" ? "text" : "password"; };
$("#loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const email = $("#loginEmail").value.trim(), pw = $("#loginPass").value, err = $("#loginError");
  err.hidden = true;
  if (!email || !pw) { err.textContent = "Email dan password wajib diisi"; err.hidden = false; return; }
  const u = USERS.find(x => x.email.toLowerCase() === email.toLowerCase() && x.password === pw);
  if (!u) { err.textContent = "Email atau password salah"; err.hidden = false; return; }
  state.user = { nama: u.nama, email: u.email, peran: $("#loginRole").value };
  saveSession();
  $("#loginPass").value = "";
  location.hash = "home";
});
$("#forgotBtn").onclick = () => {
  openModal(`<h3>Lupa Password</h3><p class="sub">Masukkan email yang terdaftar.</p>
    <input class="field" id="resetEmail" type="email" placeholder="Email"><br><br>
    <button class="btn-navy sm" id="sendReset">KIRIM TAUTAN RESET</button><p class="form-error" id="resetErr" hidden></p>`);
  $("#sendReset").onclick = () => {
    const v = $("#resetEmail").value.trim();
    if (!/^\S+@\S+\.\S+$/.test(v)) { $("#resetErr").textContent = "Format email tidak valid"; $("#resetErr").hidden = false; return; }
    closeModal(); toast("Tautan reset telah dikirim ke email Anda");
  };
};

/* =========================================================
   ROUTER
   ========================================================= */
const TITLES = {
  rme:"REKAM MEDIS ELEKTRONIK", "rme-detail":"REKAM MEDIS ELEKTRONIK", laporan:"LAPORAN", peta:"LAPORAN",
  mutu:"MUTU & AKREDITASI", "rawat-jalan":"PENDAFTARAN RAWAT JALAN", "rawat-inap":"PENDAFTARAN RAWAT INAP",
  skm:"SURAT KETERANGAN MEDIS", kunjungan:"DATA KUNJUNGAN", farmasi:"FARMASI"
};
const NAV_GROUP = { "rme-detail":"rme", peta:"laporan" };

function route() {
  let h = location.hash.slice(1) || "login";
  if (!state.user && h !== "login") { location.hash = "login"; return; }
  if (state.user && h === "login") { location.hash = "home"; return; }
  if (state.history[state.history.length - 1] !== h) state.history.push(h);

  let page = h, param = null;
  if (h.startsWith("rme-")) { page = "rme-detail"; param = h.slice(4); }
  if (h === "rawat-jalan" || h === "rawat-inap") { page = "daftar"; param = h; }

  $$(".page").forEach(p => p.hidden = true);
  $("#page-login").hidden = page !== "login";
  $("#page-home").hidden = page !== "home";
  const inShell = !["login","home"].includes(page);
  $("#shell").hidden = !inShell;
  renderProfiles();

  if (page === "home") {
    const now = new Date();
    $("#greet").textContent = `Selamat datang, ${state.user.nama} (${state.user.peran}) · ${now.getDate()} ${BULAN[now.getMonth()]} ${now.getFullYear()}`;
  }
  if (!inShell) return;

  const el = $("#page-" + page);
  if (!el) { location.hash = "home"; return; }
  el.hidden = false;
  $("#pageTitle").textContent = TITLES[param || page] || TITLES[page] || "";
  const navKey = NAV_GROUP[page] || (page === "daftar" ? param : page);
  $$("#sideNav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + navKey));
  window.scrollTo(0, 0);

  ({ rme: renderRME, "rme-detail": () => renderDetail(param), laporan: renderLaporan, peta: renderPeta,
     mutu: renderMutu, daftar: () => renderDaftar(param), skm: renderSKM, kunjungan: renderKunjungan, farmasi: renderFarmasi }[page] || (() => {}))();
}
window.addEventListener("hashchange", route);
$("#backBtn").onclick = () => {
  state.history.pop();
  const prev = state.history.pop();
  location.hash = prev || "home";
};

/* =========================================================
   RME – DAFTAR
   ========================================================= */
fillSelect($("#fPoli"), POLI);
["fNama","fPoli","fKasus","fStatus","fBulan"].forEach(id => $("#" + id).addEventListener("input", renderRME));
$("#fReset").onclick = () => { ["fNama","fPoli","fKasus","fStatus","fBulan"].forEach(id => $("#" + id).value = ""); renderRME(); };

function renderRME() {
  const q = $("#fNama").value.toLowerCase(), poli = $("#fPoli").value, kasus = $("#fKasus").value,
        st = $("#fStatus").value, bln = $("#fBulan").value;
  const rows = state.patients.filter(p => {
    const s = skor(p);
    return (!q || p.nama.toLowerCase().includes(q) || p.rm.includes(q))
      && (!poli || p.poli === poli) && (!kasus || p.kasus === kasus)
      && (!st || (st === "Lengkap") === s.lengkap)
      && (!bln || Number(p.tgl.slice(5, 7)) === Number(bln));
  });
  $("#rmeBody").innerHTML = rows.length ? rows.map(p => {
    const s = skor(p);
    const flag = !s.lengkap && p.kasus !== "Umum" ? `<span class="dot" title="Kasus fokus belum lengkap"></span>` : "";
    return `<tr><td>${flag}${p.rm}</td><td>${esc(p.nama)}</td><td>${p.umur}</td><td>${esc(p.poli)}</td><td>${p.kasus}</td><td>${fmtTgl(p.tgl)}</td>
      <td><span class="${s.lengkap ? "score-ok" : "score-no"}">${s.ok}/${s.total} (${s.pct}%)</span> ${badgeStatus(s.lengkap)}</td>
      <td><a class="link-detail" href="#rme-${p.rm}">Lihat Detail</a></td></tr>`;
  }).join("") : `<tr><td colspan="8" class="empty">Tidak ada data yang cocok dengan filter.</td></tr>`;
}

/* =========================================================
   RME – DETAIL
   ========================================================= */
function renderDetail(rm) {
  const p = state.patients.find(x => x.rm === rm);
  if (!p) { $("#detailGrid").innerHTML = `<div class="card">Pasien tidak ditemukan.</div>`; return; }
  const tableBlock = (title, key, cols) => `
    <div class="card"><h3>${title}</h3>
      <table class="navy-tbl"><thead><tr><th>${cols[0]}</th><th style="width:30%">${cols[1]}</th></tr></thead>
      <tbody>${p[key].map(r => `<tr><td>${esc(r[0])}</td><td style="text-align:center">${esc(r[1])}</td></tr>`).join("")}
        <tr class="add-row" data-key="${key}"><td><button class="btn-mini" data-add="${key}">+</button></td><td><button class="btn-mini" data-add="${key}">+</button></td></tr>
      </tbody></table></div>`;

  const items = itemsFor(p);
  const groups = { Umum: KLPCM.Umum };
  if (p.kasus !== "Umum") groups[p.kasus] = KLPCM[p.kasus];
  const s = skor(p);

  $("#detailGrid").innerHTML = `
    <div class="card"><h3>IDENTITAS KUNJUNGAN</h3>
      <div class="id-grid">
        <div><b>ID Kunjungan</b><span>${p.idKunj}</span></div><div><b>Poli</b><span>${esc(p.poli)}</span></div>
        <div><b>NO RM</b><span>${p.rm}</span></div><div><b>Tanggal dan Jam</b><span>${fmtTgl(p.tgl)} - ${p.jam}</span></div>
        <div><b>Nama</b><span>${esc(p.nama)}</span></div><div><b>Tenaga Kesehatan</b><span>${esc(p.dokter)}</span></div>
        <div><b>Umur</b><span>${p.umurPanjang}</span></div><div><b>Pembayaran</b><span>${p.bayar}</span></div>
        <div><b>Jenis Kelamin</b><span>${p.jk}</span></div><div><b>Jenis Layanan</b><span>${p.layanan}</span></div>
      </div></div>
    <div style="display:grid;gap:16px;align-content:start">
      <div class="card"><h3>ANAMNESIS</h3><p class="anam">${esc(p.anamnesis || "–")}</p></div>
      <div class="card"><h3>PEMERIKSAAN FISIK</h3><div class="fisik">${Object.entries(p.fisik).map(([k,v]) => `<div><b>${k}</b>${esc(v)}</div>`).join("") || "–"}</div></div>
    </div>
    ${tableBlock("DIAGNOSIS ICD-10","icd10",["Diagnosis","Kode"])}
    ${tableBlock("DIAGNOSIS ICD-9 CM","icd9",["Diagnosis","Kode"])}
    ${tableBlock("TERAPI OBAT","terapi",["Obat","Dosis"])}
    <div class="act-btns">
      <button class="act" data-act="riwayat"><span>🕘</span>Riwayat Kunjungan</button>
      <button class="act" data-act="penunjang"><span>🧪</span>Hasil Pemeriksaan Penunjang</button>
      <button class="act" data-act="cetak"><span>📄</span>Cetak PDF Rekam Medis</button>
    </div>
    <div class="card klpcm">
      <div class="klpcm-head"><h3 style="margin:0">CEKLIS KELENGKAPAN RM (KLPCM) · ${p.kasus}</h3>
        <div class="row-btns"><b id="kScore">${s.ok}/${s.total} (${s.pct}%)</b><span id="kBadge">${badgeStatus(s.lengkap)}</span>
        <button class="btn-pill" id="remindBtn">Kirim Pengingat ke DPJP</button></div></div>
      <div class="prog"><i id="kProg" style="width:${s.pct}%"></i></div>
      <div class="chk-groups">${Object.entries(groups).map(([g, list]) => `<div><h4>${g === "Umum" ? "Komponen Umum" : "Tambahan " + g}</h4>
        ${list.map(it => { const done = !p.missing.includes(it); return `<label class="chk"><input type="checkbox" data-item="${esc(it)}" ${done ? "checked" : ""}> ${esc(it)} ${done ? "" : `<span class="miss">Belum diisi</span>`}</label>`; }).join("")}</div>`).join("")}
      </div>
    </div>`;

  // tambah baris diagnosis/terapi
  $$("[data-add]").forEach(b => b.onclick = () => {
    const key = b.dataset.add, row = b.closest("tr");
    row.innerHTML = `<td><input placeholder="${key === "terapi" ? "Nama obat" : "Diagnosis/tindakan"}"></td><td><input placeholder="${key === "terapi" ? "Dosis" : "Kode"}" style="text-align:center"></td>`;
    const [a, c] = $$("input", row); a.focus();
    const save = ev => { if (ev.key !== "Enter") return; if (!a.value.trim()) return; p[key].push([a.value.trim(), c.value.trim()]);
      if (key === "icd10") p.missing = p.missing.filter(m => m !== "Diagnosis ICD-10");
      if (key === "icd9") p.missing = p.missing.filter(m => m !== "Tindakan ICD-9 CM");
      if (key === "terapi") p.missing = p.missing.filter(m => m !== "Terapi");
      renderDetail(rm); toast("Data ditambahkan"); };
    a.onkeydown = save; c.onkeydown = save;
  });
  // ceklis KLPCM
  $$("[data-item]").forEach(cb => cb.onchange = () => {
    const it = cb.dataset.item;
    p.missing = cb.checked ? p.missing.filter(m => m !== it) : [...new Set([...p.missing, it])];
    const miss = cb.parentElement.querySelector(".miss");
    if (cb.checked && miss) miss.remove();
    if (!cb.checked && !miss) cb.parentElement.insertAdjacentHTML("beforeend", `<span class="miss">Belum diisi</span>`);
    const s2 = skor(p);
    $("#kScore").textContent = `${s2.ok}/${s2.total} (${s2.pct}%)`; $("#kBadge").innerHTML = badgeStatus(s2.lengkap); $("#kProg").style.width = s2.pct + "%";
  });
  $("#remindBtn").onclick = () => {
    const m = p.missing.filter(x => items.includes(x));
    toast(m.length ? `Pengingat dikirim ke ${p.dokter}: ${m.length} komponen belum diisi` : "Rekam medis sudah lengkap");
  };
  $$("[data-act]", $("#detailGrid")).forEach(b => b.onclick = () => {
    if (b.dataset.act === "cetak") return window.print();
    if (b.dataset.act === "riwayat") {
      const list = state.patients.filter(x => x.nama === p.nama);
      openModal(`<h3>Riwayat Kunjungan – ${esc(p.nama)}</h3><div class="tbl"><table><thead><tr><th>Tanggal</th><th>Poli</th><th>Diagnosis</th><th>Dokter</th></tr></thead><tbody>
        ${list.map(x => `<tr><td>${fmtTgl(x.tgl)}</td><td>${esc(x.poli)}</td><td>${x.icd10.map(d => d[1]).join(", ") || "–"}</td><td>${esc(x.dokter)}</td></tr>`).join("")}</tbody></table></div>`);
    }
    if (b.dataset.act === "penunjang") openModal(`<h3>Hasil Pemeriksaan Penunjang</h3><p class="sub">${p.icd9.length ? "Tindakan tercatat:" : "Belum ada hasil penunjang."}</p><ul>${p.icd9.map(x => `<li>${esc(x[0])} (${esc(x[1])})</li>`).join("")}</ul>`);
  });
}

/* =========================================================
   LAPORAN
   ========================================================= */
fillSelect($("#lPoli"), POLI);
["lBulan","lLayanan","lPoli","lKasus"].forEach(id => $("#" + id).addEventListener("input", () => { state.lapPage = 1; renderLaporan(); }));
$("#lReset").onclick = () => { ["lBulan","lLayanan","lPoli","lKasus"].forEach(id => $("#" + id).value = ""); state.lapPage = 1; renderLaporan(); };

function lapFiltered() {
  const b = $("#lBulan").value, l = $("#lLayanan").value, po = $("#lPoli").value, k = $("#lKasus").value;
  return state.patients.filter(p => (!b || Number(p.tgl.slice(5,7)) === Number(b)) && (!l || p.layanan === l) && (!po || p.poli === po) && (!k || p.kasus === k));
}

function setupTabs(group) {
  const wrap = $(`[data-tabs="${group}"]`);
  $$("button", wrap).forEach(btn => btn.onclick = () => {
    $$("button", wrap).forEach(b => b.classList.toggle("on", b === btn));
    $$(`[data-pane^="${group}-"]`).forEach(p => p.hidden = p.dataset.pane !== `${group}-${btn.dataset.tab}`);
    if (group === "lap" && btn.dataset.tab === "stat") calcBJ();
    if (group === "mutu") renderMutuCharts();
  });
}
setupTabs("lap"); setupTabs("mutu");

function renderLaporan() {
  const rows = lapFiltered();
  const lengkap = rows.filter(p => skor(p).lengkap).length;
  const pct = rows.length ? Math.round(lengkap / rows.length * 100) : 0;
  $("#mTotal").textContent = rows.length;
  $("#mLengkap").innerHTML = `${lengkap} <small>(${pct}%)</small>`;
  $("#mBelum").innerHTML = `${rows.length - lengkap} <small>(${rows.length ? 100 - pct : 0}%)</small>`;

  // grafik
  const byPoli = {}; rows.forEach(p => byPoli[p.poli] = (byPoli[p.poli] || 0) + 1);
  makeChart("chPoli", { type:"pie", data:{ labels:Object.keys(byPoli), datasets:[{ data:Object.values(byPoli), backgroundColor:PALET, borderColor:"#fff", borderWidth:2 }] },
    options:{ plugins:{ legend:{ position:"bottom", labels:{ boxWidth:10, font:{ size:9.5 } } } } } });
  const bulan = ["10","11","12"], nm = ["Oktober","November","Desember"];
  makeChart("chKunj", { type:"bar", data:{ labels:nm, datasets:[{ label:"Kunjungan", data:bulan.map(m => rows.filter(p => p.tgl.slice(5,7) === m).length), backgroundColor:"#f07b86", borderRadius:6 }] },
    options:{ plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, ticks:{ precision:0 } }, x:{ grid:{ display:false } } } } });
  makeChart("chPenyakit", { type:"bar", data:{ labels:TOP_PENYAKIT.map(x => x[0]), datasets:[{ label:"Jumlah", data:TOP_PENYAKIT.map(x => x[1]), backgroundColor:"#9c4a6a", borderRadius:4 }] },
    options:{ indexAxis:"y", plugins:{ legend:{ display:false } }, scales:{ y:{ ticks:{ font:{ size:8.5 } }, grid:{ display:false } } } } });
  makeChart("chLengkap", { type:"pie", data:{ labels:["Lengkap","Belum Lengkap"], datasets:[{ data:[lengkap, rows.length - lengkap], backgroundColor:["#f06c9b","#ffd59e"], borderColor:"#fff", borderWidth:2 }] },
    options:{ plugins:{ legend:{ position:"bottom", labels:{ boxWidth:10 } } } } });

  // tab kelengkapan (paginasi 5)
  const per = 5, pages = Math.max(1, Math.ceil(rows.length / per));
  state.lapPage = Math.min(state.lapPage, pages);
  const slice = rows.slice((state.lapPage - 1) * per, state.lapPage * per);
  $("#lapKelBody").innerHTML = slice.length ? slice.map(p => { const s = skor(p); return `<tr><td>${p.rm}</td><td>${esc(p.nama)}</td><td>${p.umur}</td><td>${esc(p.poli)}</td><td>${fmtTglPendek(p.tgl)}</td>
    <td class="${s.lengkap ? "score-ok" : "score-no"}">${s.ok}/${s.total} (${s.pct}%)</td><td>${badgeStatus(s.lengkap)}</td><td><a class="link-detail" href="#rme-${p.rm}">Lihat Detail</a></td></tr>`; }).join("")
    : `<tr><td colspan="8" class="empty">Tidak ada data.</td></tr>`;
  $("#lapPager").innerHTML = `<span>Menampilkan ${rows.length ? (state.lapPage - 1) * per + 1 : 0}–${Math.min(state.lapPage * per, rows.length)} dari ${rows.length}</span>
    <span>${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === state.lapPage ? "on" : ""}" data-pg="${i + 1}">${i + 1}</button>`).join("")}</span>`;
  $$("[data-pg]").forEach(b => b.onclick = () => { state.lapPage = Number(b.dataset.pg); renderLaporan(); });

  // ketepatan waktu
  $("#lapWktBody").innerHTML = rows.map(p => { const ok = p.kembaliJam <= 24; return `<tr><td>${p.rm}</td><td>${esc(p.nama)}</td><td>${esc(p.poli)}</td><td>${fmtTglPendek(p.tgl)} ${p.jam}</td>
    <td>${p.kembaliJam} jam setelah pelayanan</td><td>${p.kembaliJam} jam</td><td>${ok ? `<span class="badge b-ok">Tepat (≤24 jam)</span>` : `<span class="badge b-no">Terlambat</span>`}</td></tr>`; }).join("");

  // rekap diagnosis
  const dx = {}; rows.forEach(p => p.icd10.forEach(([n, c]) => { dx[c] = dx[c] || { n, c, j:0 }; dx[c].j++; }));
  $("#lapDxBody").innerHTML = Object.values(dx).sort((a,b) => b.j - a.j).map(d => `<tr><td>${esc(d.c)}</td><td>${esc(d.n)}</td><td class="r">${d.j}</td></tr>`).join("") || `<tr><td colspan="3" class="empty">Tidak ada data.</td></tr>`;

  renderAudit();
  calcBJ();
}

/* ---- ekspor ---- */
$("#exportExcel").onclick = () => {
  const rows = lapFiltered();
  const head = ["No RM","Nama","Umur","Poli","Jenis Kasus","Tanggal","Skor","Persen","Status","Komponen Kosong"];
  const body = rows.map(p => { const s = skor(p); return [p.rm, p.nama, p.umur, p.poli, p.kasus, p.tgl, `${s.ok}/${s.total}`, s.pct + "%", s.lengkap ? "Lengkap" : "Belum Lengkap", p.missing.join("; ")]; });
  const csv = [head, ...body].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "audit-kelengkapan-rm.csv"; a.click();
  toast("File audit-kelengkapan-rm.csv diunduh (buka dengan Excel)");
};
$("#exportPdf").onclick = () => window.print();

/* ---- audit digital ---- */
function auditStatus(p) { return p >= 90 ? `<span class="badge b-ok">Lengkap</span>` : p < 65 ? `<span class="badge b-crit">Kritis</span>` : `<span class="badge b-warn">Perlu Tindak Lanjut</span>`; }
function renderAudit() {
  $("#auditBody").innerHTML = state.audit.map(a => `<tr><td>${a.unit}</td><td class="r">${a.pulang}</td><td class="r">${a.diaudit} <small style="color:var(--muted)">(${Math.round(a.diaudit / a.pulang * 100)}%)</small></td>
    <td class="r">${a.lengkap}%</td><td>${esc(a.item)}</td><td>${auditStatus(a.lengkap)}</td><td>${fmtTglPendek(a.tgl)}</td></tr>`).join("");
  $("#auditLogBody").innerHTML = state.auditLog.length ? state.auditLog.map(l => `<tr><td>${fmtTglPendek(l.tgl)}</td><td>${esc(l.unit)}</td><td>${esc(l.rm)}</td><td>${esc(l.auditor)}</td>
    <td>${l.ok}/${l.total}</td><td>${esc(l.miss.join(", ") || "–")}</td><td>${esc(l.catatan || "–")}</td></tr>`).join("")
    : `<tr><td colspan="7" class="empty">Belum ada input audit. Klik "+ Input Audit Baru".</td></tr>`;
}
$("#openAudit").onclick = () => {
  const today = new Date().toISOString().slice(0, 10);
  openModal(`<h3>Input Audit Kelengkapan RM</h3>
    <form class="form-grid" id="auditForm">
      <label>Tanggal<input class="field" type="date" id="aTgl" value="${today}" required></label>
      <label>Unit<select class="field" id="aUnit">${state.audit.map(a => `<option>${a.unit}</option>`).join("")}</select></label>
      <label>No. RM<input class="field" id="aRM" list="rmList" required placeholder="cth. 198342"><datalist id="rmList">${state.patients.map(p => `<option value="${p.rm}">${esc(p.nama)}</option>`).join("")}</datalist></label>
      <label>Nama Auditor<input class="field" id="aAud" value="${esc(state.user.nama)}" required></label>
      <label class="span2">Jenis kasus<select class="field" id="aKasus"><option>Umum</option><option>Kebidanan</option><option>Perinatal</option><option>Kelainan Kongenital</option></select></label>
      <div class="span2" id="aItems"></div>
      <label class="span2">Catatan<input class="field" id="aNote"></label>
      <div class="span2 row-btns"><span class="spacer"></span><button class="btn-navy sm" type="submit">SIMPAN AUDIT</button></div>
    </form>`);
  const drawItems = () => {
    const k = $("#aKasus").value, list = k === "Umum" ? KLPCM.Umum : [...KLPCM.Umum, ...KLPCM[k]];
    $("#aItems").innerHTML = `<p class="sub">Centang komponen yang <b>terisi</b>:</p><div class="chk-groups">${list.map(i => `<label class="chk"><input type="checkbox" value="${esc(i)}" checked> ${esc(i)}</label>`).join("")}</div>`;
  };
  $("#aRM").oninput = () => { const p = state.patients.find(x => x.rm === $("#aRM").value); if (p) { $("#aKasus").value = p.kasus; drawItems(); } };
  $("#aKasus").onchange = drawItems; drawItems();
  $("#auditForm").onsubmit = e => {
    e.preventDefault();
    const boxes = $$("#aItems input"), miss = boxes.filter(b => !b.checked).map(b => b.value);
    const entry = { tgl: $("#aTgl").value, unit: $("#aUnit").value, rm: $("#aRM").value.trim(), auditor: $("#aAud").value.trim(), ok: boxes.length - miss.length, total: boxes.length, miss, catatan: $("#aNote").value.trim() };
    if (!entry.rm || !entry.auditor) return toast("No. RM dan auditor wajib diisi");
    state.auditLog.unshift(entry);
    const u = state.audit.find(a => a.unit === entry.unit);
    const lengkapLama = Math.round(u.lengkap / 100 * u.diaudit);
    u.diaudit++; u.lengkap = Math.round((lengkapLama + (miss.length ? 0 : 1)) / u.diaudit * 100); u.tgl = entry.tgl;
    const p = state.patients.find(x => x.rm === entry.rm);
    if (p) p.missing = [...miss];
    closeModal(); renderLaporan(); toast("Audit tersimpan");
  };
};

/* ---- Barber-Johnson ---- */
["bjTT","bjT","bjHP","bjD","bjLD","bjMati","bjMati48"].forEach(id => $("#" + id).addEventListener("input", calcBJ));
function calcBJ() {
  const v = id => Number($("#" + id).value) || 0;
  const TT = v("bjTT"), t = v("bjT"), HP = v("bjHP"), D = v("bjD"), LD = v("bjLD"), M = v("bjMati"), M48 = v("bjMati48");
  const BOR = TT && t ? HP / (TT * t) * 100 : 0, ALOS = D ? LD / D : 0, TOI = D ? (TT * t - HP) / D : 0,
        BTO = TT && t ? D / TT * 365 / t : 0, NDR = D ? M48 / D * 1000 : 0, GDR = D ? M / D * 1000 : 0;
  const card = (lbl, val, unit, ideal, ok, lowHigh) => `<div class="bj-card"><span class="lbl">${lbl}</span><b>${num(val.toFixed(1))} <small>${unit}</small></b><small>Ideal ${ideal}</small>
    ${ok ? `<span class="badge b-ok" style="width:max-content">Sesuai</span>` : `<span class="badge b-warn" style="width:max-content">${lowHigh}</span>`}</div>`;
  $("#bjCards").innerHTML =
    card("BOR", BOR, "%", "60–85%", BOR >= 60 && BOR <= 85, BOR < 60 ? "Di bawah ideal" : "Di atas ideal") +
    card("ALOS", ALOS, "hari", "6–9 hari", ALOS >= 6 && ALOS <= 9, ALOS < 6 ? "Di bawah ideal" : "Di atas ideal") +
    card("TOI", TOI, "hari", "1–3 hari", TOI >= 1 && TOI <= 3, TOI < 1 ? "Di bawah ideal" : "Di atas ideal") +
    card("BTO", BTO, "kali/thn", "40–50 kali", BTO >= 40 && BTO <= 50, BTO < 40 ? "Di bawah ideal" : "Di atas ideal") +
    card("NDR", NDR, "‰", "< 25‰", NDR < 25, "Di atas batas") +
    card("GDR", GDR, "‰", "< 45‰", GDR < 45, "Di atas batas");
  return { BOR };
}

/* =========================================================
   PETA SEBARAN
   ========================================================= */
$("#petaKat").addEventListener("change", renderPeta);
function seeded(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function renderPeta() {
  const kat = $("#petaKat").value, data = SEBARAN[kat];
  const label = $("#petaKat").selectedOptions[0].textContent.replace("📍 ", "");
  if (typeof L !== "undefined") {
    if (!state.map) {
      state.map = L.map("map", { scrollWheelZoom: false }).setView([-7.8005, 110.372], 13);
      // Peta dasar dipilih sesuai cara halaman dibuka:
      // - lewat Live Server / hosting (http/https) → OpenStreetMap
      // - klik dua kali index.html (file://) → Esri World Street Map, karena server OSM
      //   menolak halaman tanpa alamat asal (Referer) dan CARTO kini butuh kunci API.
      const OSM = ["https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", "© OpenStreetMap contributors"];
      const ESRI = ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", "Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors"];
      const TILE_SOURCES = location.protocol === "file:" ? [ESRI] : [OSM, ESRI];
      let src = 0, errs = 0;
      const addTiles = () => {
        const layer = L.tileLayer(TILE_SOURCES[src][0], { maxZoom: 19, subdomains: "abc", attribution: TILE_SOURCES[src][1] });
        layer.on("tileerror", () => {   // kalau sumber pertama gagal, pindah ke sumber cadangan
          if (++errs > 4 && src < TILE_SOURCES.length - 1) { errs = 0; src++; state.map.removeLayer(layer); addTiles(); }
        });
        layer.addTo(state.map);
      };
      addTiles();
    }
    if (state.mapLayer) state.mapLayer.remove();
    state.mapLayer = L.layerGroup().addTo(state.map);
    const rnd = seeded(kat.length * 97 + 13);
    KECAMATAN.forEach(k => {
      const n = data[k.nama] || 0;
      for (let i = 0; i < n; i++) {
        L.circleMarker([k.lat + (rnd() - .5) * .009, k.lng + (rnd() - .5) * .009], { radius: 4, color: "#d32f2f", weight: 1, fillColor: "#e53935", fillOpacity: .85 })
          .bindTooltip(`${k.nama}`).addTo(state.mapLayer);
      }
      L.marker([k.lat, k.lng], { icon: L.divIcon({ className: "", html: `<span style="font-size:10px;font-weight:700;color:#333;text-shadow:0 0 3px #fff">${k.nama}</span>` }) }).addTo(state.mapLayer);
    });
    setTimeout(() => state.map.invalidateSize(), 50);
  } else {
    $("#map").innerHTML = `<p class="empty">Peta membutuhkan koneksi internet (Leaflet + OpenStreetMap).</p>`;
  }
  const sorted = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((s, x) => s + x[1], 0);
  $("#petaSub").textContent = `${label} · ${total} pasien · Oktober–Desember 2026`;
  makeChart("chKec", { type: "bar", data: { labels: sorted.map(x => x[0]), datasets: [{ label: "Pasien", data: sorted.map(x => x[1]), backgroundColor: "#f07b86", borderRadius: 4 }] },
    options: { indexAxis: "y", plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.raw} pasien (${Math.round(c.raw / total * 100)}%)` } } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } } });
  const top = sorted.slice(0, 2).map(x => x[0]).join(" dan ");
  const saran = { semua: "prioritaskan perluasan layanan dan jadwal poli", keb: "penyuluhan ANC dan persalinan aman bersama puskesmas", isk: "edukasi minum air cukup dan kebersihan saluran kemih", dbd: "gerakan PSN 3M Plus dan fogging fokus bersama dinas kesehatan" }[kat];
  $("#petaNote").innerHTML = `<b>Sasaran promosi kesehatan:</b> Kecamatan ${top} → ${saran}.`;
}

/* =========================================================
   MUTU & AKREDITASI
   ========================================================= */
let kompKey = "keb";
$$("#kompChips .chip").forEach(c => c.onclick = () => { kompKey = c.dataset.k; $$("#kompChips .chip").forEach(x => x.classList.toggle("on", x === c)); renderMutuCharts(); });

function renderMutu() {
  const n = IKP.reduce((s, x) => s + x[1], 0);
  const kpis = [
    ["Kelengkapan RM ≤24 jam", "78,2%", "Target SPM 100%", "b-crit", "Kritis"],
    ["Kelengkapan Kasus Kebidanan", "66,0%", "Naik 11 poin sejak Mei", "b-crit", "Kritis"],
    ["Cakupan Audit RM", `${Math.round(state.audit.reduce((s,a)=>s+a.diaudit,0) / state.audit.reduce((s,a)=>s+a.pulang,0) * 100)}%`, "Target ≥ 50%", "b-warn", "Perlu Tindak Lanjut"],
    ["Insiden Terkait Dokumentasi", String(n), "3 KTD, Jul–Okt 2026", "b-warn", "Perlu Tindak Lanjut"],
    ["BOR", "78,4%", "Ideal 60–85%", "b-ok", "Sesuai"]
  ];
  $("#kpiRow").innerHTML = kpis.map(k => `<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b><span class="badge ${k[3]}" style="width:max-content">${k[4]}</span><small>${k[2]}</small></div>`).join("");
  renderRisk();
  renderMutuCharts();
}
function renderMutuCharts() {
  makeChart("chKasus", { type: "bar", data: { labels: KASUS_TIDAK_LENGKAP.map(x => x[0]), datasets: [{ data: KASUS_TIDAK_LENGKAP.map(x => x[1]), backgroundColor: KASUS_TIDAK_LENGKAP.map(x => x[2] ? "#d6456f" : "#e3c4cf"), borderRadius: 4 }] },
    options: { indexAxis: "y", plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.raw}% tidak lengkap` } } }, scales: { x: { max: 50, ticks: { callback: v => v + "%" } }, y: { grid: { display: false } } } } });
  makeChart("chTren", { type: "line", data: { labels: TREN.bulan, datasets: [
      { label: "Semua kasus", data: TREN.semua, borderColor: "#5b8def", backgroundColor: "#5b8def", tension: .3, borderWidth: 2 },
      { label: "Kebidanan & perinatal", data: TREN.obs, borderColor: "#d6456f", backgroundColor: "#d6456f", tension: .3, borderWidth: 2 },
      { label: "Target 100%", data: TREN.bulan.map(() => 100), borderColor: "#999", borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 } ] },
    options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { position: "bottom", labels: { boxWidth: 12 } } }, scales: { y: { min: 40, max: 100, ticks: { callback: v => v + "%" } } } } });
  const k = KOMPONEN_KOSONG[kompKey];
  makeChart("chKomp", { type: "bar", data: { labels: k.map(x => x[0]), datasets: [{ label: "Berkas kosong", data: k.map(x => x[1]), backgroundColor: "#b48cf2", borderRadius: 4 }] },
    options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } } });
  makeChart("chIkp", { type: "bar", data: { labels: IKP.map(x => x[0]), datasets: [{ data: IKP.map(x => x[1]), backgroundColor: IKP.map(x => x[0] === "KTD" ? "#d63a3a" : "#5b8def"), borderRadius: 6 }] },
    options: { plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: c => IKP[c.dataIndex][2] } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } } } });
}
function renderRisk() {
  $("#riskBody").innerHTML = state.risks.map(r => { const s = r.k * r.d, [c, t] = riskLevel(s);
    return `<tr><td>${r.kode}</td><td>${esc(r.risiko)}</td><td>${esc(r.unit)}</td><td class="r">${r.k}</td><td class="r">${r.d}</td><td><span class="score lv-${c}">${s} ${t}</span></td><td>${esc(r.kendali)}</td><td>${esc(r.pj)}</td></tr>`; }).join("");
  let h = "";
  for (let k = 5; k >= 1; k--) {
    h += `<div class="max">K${k}</div>`;
    for (let d = 1; d <= 5; d++) {
      const list = state.risks.filter(r => r.k === k && r.d === d), [c] = riskLevel(k * d);
      h += `<div class="mcell lv-${c} ${list.length ? "" : "empty"}" title="${list.length ? "Skor " + k * d + ": " + list.map(r => r.kode).join(", ") : ""}">${list.length || ""}</div>`;
    }
  }
  h += `<div></div>` + [1,2,3,4,5].map(d => `<div class="max">D${d}</div>`).join("");
  $("#matrix").innerHTML = h;
}
$("#openRisk").onclick = () => {
  openModal(`<h3>Tambah Risiko</h3><form class="form-grid" id="riskForm">
    <label class="span2">Uraian risiko<input class="field" id="rRisk" required></label>
    <label>Unit<input class="field" id="rUnit" required></label>
    <label>Penanggung jawab<input class="field" id="rPJ" required></label>
    <label>Kemungkinan (1–5)<select class="field" id="rK">${[1,2,3,4,5].map(i => `<option>${i}</option>`).join("")}</select></label>
    <label>Dampak (1–5)<select class="field" id="rD">${[1,2,3,4,5].map(i => `<option>${i}</option>`).join("")}</select></label>
    <p class="span2" id="rScore" style="margin:0"></p>
    <label class="span2">Pengendalian<input class="field" id="rKendali" required></label>
    <div class="span2 row-btns"><span class="spacer"></span><button class="btn-navy sm" type="submit">SIMPAN RISIKO</button></div></form>`);
  const upd = () => { const s = $("#rK").value * $("#rD").value, [c, t] = riskLevel(s); $("#rScore").innerHTML = `Skor otomatis: <span class="score lv-${c}">${s} ${t}</span>`; };
  $("#rK").onchange = upd; $("#rD").onchange = upd; upd();
  $("#riskForm").onsubmit = e => {
    e.preventDefault();
    state.risks.push({ kode: "R-" + String(state.risks.length + 1).padStart(2, "0"), risiko: $("#rRisk").value.trim(), unit: $("#rUnit").value.trim(), k: +$("#rK").value, d: +$("#rD").value, kendali: $("#rKendali").value.trim(), pj: $("#rPJ").value.trim() });
    closeModal(); renderRisk(); toast("Risiko ditambahkan ke register");
  };
};

/* =========================================================
   PENDAFTARAN RAWAT JALAN / RAWAT INAP
   ========================================================= */
fillSelect($("#dKec"), KECAMATAN.map(k => k.nama), false);
let daftarMode = "rawat-jalan";
function renderDaftar(mode) {
  daftarMode = mode;
  const ri = mode === "rawat-inap";
  $("#daftarTitle").textContent = ri ? "Formulir Pendaftaran Rawat Inap" : "Formulir Pendaftaran Rawat Jalan";
  fillSelect($("#dPoli"), POLI.filter(p => ri ? p.includes("Rawat Inap") : !p.includes("Rawat Inap")), false);
  if (!$("#dTgl").value) $("#dTgl").value = new Date().toISOString().slice(0, 10);
}
function hitungUmur(lahir, tgl) {
  const a = new Date(lahir), b = new Date(tgl);
  let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  const pendek = y > 0 ? `${y} th` : m > 0 ? `${m} bl` : `${d} hr`;
  return { pendek, panjang: `${y} Tahun ${m} Bulan ${d} Hari`, valid: y >= 0 && y < 130 };
}
$("#daftarForm").addEventListener("submit", e => {
  e.preventDefault();
  const err = $("#daftarError"); err.hidden = true;
  const nama = $("#dNama").value.trim(), lahir = $("#dLahir").value, tgl = $("#dTgl").value;
  if (!nama || !lahir || !tgl) { err.textContent = "Nama, tanggal lahir, dan tanggal kunjungan wajib diisi"; err.hidden = false; return; }
  const u = hitungUmur(lahir, tgl);
  if (!u.valid) { err.textContent = "Tanggal lahir tidak boleh setelah tanggal kunjungan"; err.hidden = false; return; }
  const rm = String(Math.max(...state.patients.map(p => +p.rm)) + 1);
  const kasus = $("#dKasus").value;
  const p = { rm, nama, umur: u.pendek, umurPanjang: u.panjang, jk: $("#dJK").value, poli: $("#dPoli").value, kasus, layanan: daftarMode === "rawat-inap" ? "Rawat inap" : "Rawat jalan",
    tgl, jam: new Date().toTimeString().slice(0, 5), idKunj: "KJG-2026-" + String(Math.floor(Math.random() * 90000) + 10000), dokter: "–", bayar: $("#dBayar").value, kec: $("#dKec").value, kunjungan: "Baru",
    anamnesis: $("#dKeluhan").value.trim(), fisik: {}, icd10: [], icd9: [], terapi: [], kembaliJam: 0 };
  p.missing = itemsFor(p).filter(i => i !== "Identitas pasien" && !(i === "Anamnesis" && p.anamnesis));
  state.patients.push(p);
  $("#daftarForm").reset();
  toast(`Pasien terdaftar dengan No. RM ${rm}`);
  location.hash = "rme-" + rm;
});

/* =========================================================
   SKM
   ========================================================= */
// Surat Keterangan Medis: permohonan → verifikasi → tanda tangan → penyerahan
const ROMAWI = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
fillSelect($("#sJenis"), Object.keys(SKM_JENIS));
["sCari","sJenis","sStatus"].forEach(id => $("#" + id).addEventListener("input", renderSKM));
$("#sReset").onclick = () => { ["sCari","sJenis","sStatus"].forEach(id => $("#" + id).value = ""); renderSKM(); };
const statusBadge = s => ({ Diajukan:"b-warn", Diverifikasi:"b-no", Ditandatangani:"b-ok", Diserahkan:"b-ok" }[s]);
const pasienOf = rm => state.patients.find(p => p.rm === rm);

function renderSKM() {
  const L = state.surat;
  const cnt = s => L.filter(x => x.status === s).length;
  $("#skmKpi").innerHTML = [["Total Permohonan", L.length], ["Menunggu Verifikasi", cnt("Diajukan")], ["Menunggu Tanda Tangan", cnt("Diverifikasi")], ["Siap Diserahkan", cnt("Ditandatangani")], ["Sudah Diserahkan", cnt("Diserahkan")]]
    .map(k => `<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b></div>`).join("");
  const q = $("#sCari").value.toLowerCase(), j = $("#sJenis").value, st = $("#sStatus").value;
  const rows = L.filter(s => { const p = pasienOf(s.rm);
    return (!q || s.no.toLowerCase().includes(q) || s.rm.includes(q) || (p && p.nama.toLowerCase().includes(q))) && (!j || s.jenis === j) && (!st || s.status === st); });
  $("#skmBody").innerHTML = rows.length ? rows.map(s => { const p = pasienOf(s.rm); const i = SKM_STATUS.indexOf(s.status);
    const next = { Diajukan:"Verifikasi", Diverifikasi:"Tanda Tangani", Ditandatangani:"Serahkan" }[s.status];
    return `<tr><td>${esc(s.no)}</td><td>${fmtTglPendek(s.tgl)}</td><td>${s.rm}</td><td>${esc(p?.nama || "–")}</td><td>${esc(s.jenis)}</td><td>${esc(p?.dokter || "–")}</td>
      <td><span class="badge ${statusBadge(s.status)}">${s.status}</span></td>
      <td style="white-space:nowrap"><button class="btn-pill" data-lihat="${esc(s.no)}">Lihat Surat</button> ${next ? `<button class="btn-pill" data-next="${esc(s.no)}">${next}</button>` : ""}</td></tr>`; }).join("")
    : `<tr><td colspan="8" class="empty">Tidak ada permohonan.</td></tr>`;
  $$("[data-lihat]").forEach(b => b.onclick = () => lihatSurat(b.dataset.lihat));
  $$("[data-next]").forEach(b => b.onclick = () => majukanSurat(b.dataset.next));
}

function majukanSurat(no) {
  const s = state.surat.find(x => x.no === no), p = pasienOf(s.rm);
  if (s.status === "Diajukan") {
    const sk = skor(p);
    if (!sk.lengkap) {
      openModal(`<h3>Verifikasi ditunda</h3><p>Rekam medis <b>${esc(p.nama)}</b> (No. RM ${p.rm}) belum lengkap: <b>${sk.ok}/${sk.total}</b>.</p>
        <p class="sub">Komponen kosong: ${esc(p.missing.join(", "))}</p><p>Surat tidak dapat diterbitkan sampai DPJP melengkapi rekam medis.</p>
        <div class="row-btns"><span class="spacer"></span><a class="btn-pill" href="#rme-${p.rm}" onclick="closeModal()">Buka RME pasien</a></div>`);
      return;
    }
  }
  s.status = SKM_STATUS[SKM_STATUS.indexOf(s.status) + 1];
  renderSKM(); toast(`Status ${s.no}: ${s.status}`);
}

function suratHTML(s) {
  const p = pasienOf(s.rm), dx = p.icd10.map(d => `${d[0]} (${d[1]})`).join("; ") || "–";
  const tglLahir = p.umurPanjang;
  let isi = "";
  switch (s.jenis) {
    case "Surat Keterangan Sehat": isi = `<p>Berdasarkan hasil pemeriksaan pada tanggal ${fmtTgl(p.tgl)}, yang bersangkutan dinyatakan <b>SEHAT</b> dan tidak ditemukan kelainan yang menghalangi untuk keperluan: <b>${esc(s.keperluan)}</b>.</p>
      <p>Hasil pemeriksaan: ${Object.entries(p.fisik).map(([k,v]) => `${k} ${esc(v)}`).join(", ")}.</p>`; break;
    case "Surat Keterangan Sakit": { const a = new Date(p.tgl + "T00:00:00"), b = new Date(a); b.setDate(a.getDate() + Math.max(1, s.istirahat) - 1);
      isi = `<p>Berdasarkan hasil pemeriksaan, yang bersangkutan dalam keadaan <b>SAKIT</b> dan perlu beristirahat selama <b>${s.istirahat} (${["nol","satu","dua","tiga","empat","lima","enam","tujuh"][s.istirahat] || s.istirahat}) hari</b>, terhitung tanggal ${fmtTgl(p.tgl)} sampai dengan ${b.getDate()} ${BULAN[b.getMonth()]} ${b.getFullYear()}.</p>`; break; }
    case "Surat Keterangan Lahir": isi = `<p>Telah lahir seorang bayi dari ibu <b>${esc(p.nama)}</b> di ${RS_NAMA} pada tanggal ${fmtTgl(p.tgl)} pukul ${p.jam} WIB, ditolong oleh ${esc(p.dokter)}.</p><p>Jenis kelamin bayi, berat dan panjang lahir sesuai catatan persalinan pada rekam medis No. ${p.rm}.</p>`; break;
    case "Surat Keterangan Kematian": isi = `<p>Telah meninggal dunia pada tanggal ${fmtTgl(p.tgl)} dengan sebab kematian: <b>${esc(dx)}</b>.</p>`; break;
    case "Resume Medis untuk Asuransi": isi = `<p>Ringkasan pelayanan tanggal ${fmtTgl(p.tgl)} di ${esc(p.poli)}:</p><ul><li>Anamnesis: ${esc(p.anamnesis)}</li><li>Diagnosis: ${esc(dx)}</li><li>Tindakan: ${esc(p.icd9.map(d => `${d[0]} (${d[1]})`).join("; ") || "–")}</li><li>Terapi: ${esc(p.terapi.map(t => `${t[0]} ${t[1]}`).join("; ") || "–")}</li></ul>`; break;
    case "Surat Keterangan Rujukan": isi = `<p>Mohon pemeriksaan dan penanganan lebih lanjut terhadap pasien dengan diagnosis <b>${esc(dx)}</b>. Alasan rujukan: ${esc(s.keperluan)}.</p>`; break;
  }
  const ttd = ["Ditandatangani","Diserahkan"].includes(s.status);
  return `<div class="surat" id="suratPrint">
    <div class="kop"><div class="logo-icon">${LOGO_SVG}</div><div><b>${RS_NAMA}</b><small>${RS_ALAMAT}</small></div></div>
    <h3 class="surat-judul">${s.jenis.toUpperCase()}</h3><p class="surat-no">Nomor: ${esc(s.no)}</p>
    <p>Yang bertanda tangan di bawah ini, dokter ${RS_NAMA}, menerangkan bahwa:</p>
    <table class="surat-id"><tr><td>Nama</td><td>: ${esc(p.nama)}</td></tr><tr><td>No. Rekam Medis</td><td>: ${p.rm}</td></tr><tr><td>Umur</td><td>: ${tglLahir}</td></tr>
      <tr><td>Jenis kelamin</td><td>: ${p.jk}</td></tr><tr><td>Alamat (kecamatan)</td><td>: ${esc(p.kec)}</td></tr></table>
    ${isi}
    <p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
    <div class="surat-ttd"><p>Yogyakarta, ${fmtTgl(s.tgl)}<br>Dokter pemeriksa,</p><div class="ttd-box">${ttd ? "✔ Ditandatangani elektronik" : "<i>belum ditandatangani</i>"}</div><p><b>${esc(p.dokter)}</b></p></div>
  </div>`;
}
function lihatSurat(no) {
  const s = state.surat.find(x => x.no === no);
  openModal(suratHTML(s) + `<div class="row-btns surat-actions" style="margin-top:12px"><span class="badge ${statusBadge(s.status)}">${s.status}</span><span class="spacer"></span>
    <button class="btn-navy sm" id="cetakSurat" ${["Ditandatangani","Diserahkan"].includes(s.status) ? "" : "disabled title='Surat bisa dicetak setelah ditandatangani'"}>CETAK SURAT</button></div>`);
  $("#cetakSurat").onclick = () => { document.body.classList.add("printing-surat"); window.print(); document.body.classList.remove("printing-surat"); };
}

$("#openSurat").onclick = () => {
  const today = new Date().toISOString().slice(0, 10);
  openModal(`<h3>Permohonan Surat Keterangan Medis</h3><form class="form-grid" id="suratForm">
    <label class="span2">Jenis surat<select class="field" id="nsJenis">${Object.keys(SKM_JENIS).map(j => `<option>${j}</option>`).join("")}</select></label>
    <p class="sub span2" id="nsButuh" style="margin:0"></p>
    <label>No. RM pasien<input class="field" id="nsRM" list="nsRmList" required placeholder="cth. 216128"><datalist id="nsRmList">${state.patients.map(p => `<option value="${p.rm}">${esc(p.nama)}</option>`).join("")}</datalist></label>
    <label>Tanggal permohonan<input class="field" type="date" id="nsTgl" value="${today}" required></label>
    <p class="span2" id="nsInfo" style="margin:0;font-size:12.5px"></p>
    <label>Pemohon<select class="field" id="nsPemohon"><option>Pasien sendiri</option><option>Keluarga pasien</option><option>Pihak asuransi</option><option>Instansi/perusahaan</option></select></label>
    <label id="nsIstWrap">Lama istirahat (hari)<input class="field" type="number" min="1" max="14" id="nsIst" value="2"></label>
    <label class="span2">Keperluan<input class="field" id="nsPerlu" required placeholder="cth. izin kerja, akta kelahiran, klaim asuransi"></label>
    <p class="form-error span2" id="nsErr" hidden></p>
    <div class="span2 row-btns"><span class="spacer"></span><button class="btn-navy sm" type="submit">AJUKAN</button></div></form>`);
  const upd = () => {
    const j = $("#nsJenis").value; $("#nsButuh").textContent = "Data RM yang dibutuhkan: " + SKM_JENIS[j].butuh;
    $("#nsIstWrap").hidden = j !== "Surat Keterangan Sakit";
    const p = pasienOf($("#nsRM").value.trim());
    if (p) { const s = skor(p); $("#nsInfo").innerHTML = `${esc(p.nama)} · ${esc(p.poli)} · ${esc(p.dokter)} · Kelengkapan RM: <b class="${s.lengkap ? "score-ok" : "score-no"}">${s.ok}/${s.total}</b>`; }
    else $("#nsInfo").textContent = "";
  };
  $("#nsJenis").onchange = upd; $("#nsRM").oninput = upd; upd();
  $("#suratForm").onsubmit = e => {
    e.preventDefault();
    const p = pasienOf($("#nsRM").value.trim()), err = $("#nsErr");
    if (!p) { err.textContent = "No. RM tidak ditemukan. Daftarkan pasien terlebih dahulu."; err.hidden = false; return; }
    if (!$("#nsPerlu").value.trim()) { err.textContent = "Keperluan wajib diisi."; err.hidden = false; return; }
    const j = $("#nsJenis").value, tgl = $("#nsTgl").value, d = new Date(tgl + "T00:00:00");
    const no = `${SKM_JENIS[j].kode}/${String(state.surat.length + 1).padStart(3, "0")}/RM/${ROMAWI[d.getMonth()]}/${d.getFullYear()}`;
    state.surat.unshift({ no, tgl, rm: p.rm, jenis: j, keperluan: $("#nsPerlu").value.trim(), istirahat: +$("#nsIst").value || 0, status: "Diajukan", pemohon: $("#nsPemohon").value });
    closeModal(); renderSKM(); toast(`Permohonan ${no} diajukan`);
  };
};

/* =========================================================
   DATA KUNJUNGAN
   ========================================================= */
function renderKunjungan() {
  const P = state.patients, baru = P.filter(p => p.kunjungan === "Baru").length, ri = P.filter(p => p.layanan === "Rawat inap").length, bpjs = P.filter(p => p.bayar === "BPJS").length;
  $("#kunjKpi").innerHTML = [["Total Kunjungan", P.length], ["Pasien Baru", baru], ["Pasien Lama", P.length - baru], ["Rawat Inap", ri], ["Peserta BPJS", `${bpjs} (${Math.round(bpjs / P.length * 100)}%)`]]
    .map(k => `<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b></div>`).join("");
  $("#kunjBody").innerHTML = [...P].sort((a, b) => a.tgl.localeCompare(b.tgl)).map(p => `<tr><td>${fmtTglPendek(p.tgl)}</td><td>${p.rm}</td><td>${esc(p.nama)}</td><td>${esc(p.poli)}</td><td>${p.layanan}</td><td>${p.bayar}</td><td>${esc(p.kec)}</td><td>${p.kunjungan}</td></tr>`).join("");
}

/* =========================================================
   FARMASI
   ========================================================= */
function renderFarmasi() {
  const rows = [];
  state.patients.forEach(p => p.terapi.forEach((t, i) => rows.push({ id: `${p.rm}-${i}`, p, obat: t[0], dosis: t[1] })));
  $("#farBody").innerHTML = rows.length ? rows.map(r => { const done = state.farmasiDone.has(r.id); return `<tr><td>${fmtTglPendek(r.p.tgl)}</td><td>${r.p.rm}</td><td>${esc(r.p.nama)}</td><td>${esc(r.p.dokter)}</td><td>${esc(r.obat)}</td><td>${esc(r.dosis)}</td>
    <td>${done ? `<span class="badge b-ok">Diserahkan</span>` : `<span class="badge b-warn">Menunggu</span>`}</td>
    <td>${done ? "–" : `<button class="btn-pill" data-serah="${r.id}">Serahkan</button>`}</td></tr>`; }).join("") : `<tr><td colspan="8" class="empty">Belum ada resep.</td></tr>`;
  $$("[data-serah]").forEach(b => b.onclick = () => { state.farmasiDone.add(b.dataset.serah); renderFarmasi(); toast("Obat diserahkan ke pasien"); });
}

/* ---------- mulai ---------- */
route();
