'use strict';

/* ===== Logika murni (dipakai browser dan juga bisa diuji dengan node) ===== */

var NUM_FIELDS = [
  { key: 'tInCW',  label: 'T Inlet CW',        unit: '°C' },
  { key: 'tOutCW', label: 'T Outlet CW',       unit: '°C' },
  { key: 'tInCCW', label: 'T Inlet CCW',       unit: '°C' },
  { key: 'tOutCCW',label: 'T Outlet CCW',      unit: '°C' },
  { key: 'flow',   label: 'Flow Rate',               unit: 'm3/jam' },
  { key: 'pLaut',  label: 'Pressure Air Laut',       unit: 'MPa' },
  { key: 'pInletLaut',  label: 'Pressure Inlet Air Laut',   unit: 'MPa' },
  { key: 'pOutletLaut', label: 'Pressure Outlet Air Laut',  unit: 'MPa' },
  { key: 'beban',  label: 'Beban',                   unit: 'MW' },
  { key: 'pDemin', label: 'Pressure Air Demin',      unit: 'MPa' },
  { key: 'pInletDemin',  label: 'Pressure Inlet Air Demin',   unit: 'MPa' },
  { key: 'pOutletDemin', label: 'Pressure Outlet Air Demin',  unit: 'MPa' }
];

var TEMP_KEYS = ['tInCW', 'tOutCW', 'tInCCW', 'tOutCCW'];

function defaultSettings() {
  return {
    ranges: {
      tInCW:  { min: 15, max: 60 },
      tOutCW: { min: 15, max: 60 },
      tInCCW: { min: 15, max: 60 },
      tOutCCW:{ min: 15, max: 60 },
      flow:   { min: 0,  max: 5000 },
      pLaut:  { min: 0,  max: 2 },
      pInletLaut:  { min: 0,  max: 2 },
      pOutletLaut: { min: 0,  max: 2 },
      beban:  { min: 0,  max: 500 },
      pDemin: { min: 0,  max: 2 },
      pInletDemin:  { min: 0,  max: 2 },
      pOutletDemin: { min: 0,  max: 2 }
    },
    jumpThreshold: 8,
    tampilkanKolomHitungan: false,
    judulLogsheet: ''
  };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function computeDerived(e) {
  return {
    dtCW: round2(e.tOutCW - e.tInCW),
    dtCCW: round2(e.tInCCW - e.tOutCCW)
  };
}

/*
 * Migrasi entri lama (versi pasangan tekanan inlet/outlet dalam bar):
 * nilai tunggal Pressure Air Laut diambil dari Pressure Inlet Air Laut lama,
 * dan Pressure Air Demin dari Pressure Inlet Air Demin lama.
 * Kunci lama TIDAK dihapus dari objek entri; ia hanya tidak ditampilkan
 * dan tidak diekspor lagi.
 *
 * Kolom inlet/outlet MPa yang baru (pInletLaut, pOutletLaut, pInletDemin,
 * pOutletDemin) memakai kunci yang sama sekali baru dan TIDAK pernah diisi
 * dari kunci lama mana pun: untuk entri lama kolom itu mulai kosong
 * dan tampil sebagai tanda strip.
 */
function migrateEntry(e) {
  var out = Object.assign({}, e);
  if ((out.pLaut === undefined || out.pLaut === null) && typeof out.pIn === 'number') {
    out.pLaut = out.pIn;
  }
  if ((out.pDemin === undefined || out.pDemin === null) && typeof out.pInDemin === 'number') {
    out.pDemin = out.pInDemin;
  }
  return out;
}

function fmt(n) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  var s = String(round2(n));
  return s.replace('.', ',');
}

function waktuToMinutes(w) {
  var parts = String(w).split('.');
  if (parts.length !== 2) parts = String(w).split(':');
  var h = parseInt(parts[0], 10) || 0;
  var m = parseInt(parts[1], 10) || 0;
  return h * 60 + m;
}

function sortEntries(entries) {
  return entries.slice().sort(function (a, b) {
    if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? -1 : 1;
    return waktuToMinutes(a.waktu) - waktuToMinutes(b.waktu);
  });
}

function hariDariTanggal(tanggal) {
  var nama = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var d = new Date(tanggal + 'T00:00:00');
  if (isNaN(d.getTime())) return '';
  return nama[d.getDay()];
}

/*
 * validateEntry(entry, settings, prev)
 * prev = entri bacaan sebelumnya pada tanggal yang sama (atau null).
 * Mengembalikan { status: 'ok' | 'warn' | 'bad', reasons: [string] }
 */
function validateEntry(e, settings, prev) {
  var reasonsBad = [];
  var reasonsWarn = [];
  var d = computeDerived(e);

  if (e.tOutCW <= e.tInCW) {
    reasonsBad.push('T Outlet CW (' + fmt(e.tOutCW) + ' °C) tidak lebih tinggi dari T Inlet CW (' + fmt(e.tInCW) + ' °C). Air keluar seharusnya lebih panas.');
  }
  if (e.tOutCCW > e.tInCCW) {
    reasonsBad.push('T Outlet CCW (' + fmt(e.tOutCCW) + ' °C) lebih tinggi dari T Inlet CCW (' + fmt(e.tInCCW) + ' °C). CCW seharusnya keluar lebih dingin sesudah didinginkan di penukar panas.');
  }
  NUM_FIELDS.forEach(function (f) {
    var r = settings.ranges[f.key];
    if (!r) return;
    /* Kolom yang belum diisi (mis. kolom inlet/outlet baru pada entri lama) dilewati */
    if (e[f.key] === null || e[f.key] === undefined || isNaN(e[f.key])) return;
    if (e[f.key] < r.min || e[f.key] > r.max) {
      reasonsWarn.push(f.label + ' bernilai ' + fmt(e[f.key]) + ' ' + f.unit + ', di luar rentang normal ' + fmt(r.min) + ' s.d. ' + fmt(r.max) + ' ' + f.unit + '.');
    }
  });

  if (prev) {
    var dp = computeDerived(prev);
    var ambang = settings.jumpThreshold;
    var lonjakan = [];
    TEMP_KEYS.forEach(function (k) {
      var label = NUM_FIELDS.filter(function (f) { return f.key === k; })[0].label;
      var selisih = Math.abs(e[k] - prev[k]);
      if (selisih > ambang) {
        lonjakan.push(label + ' berubah ' + fmt(selisih) + ' °C dari bacaan sebelumnya pukul ' + prev.waktu + '.');
      }
    });
    var selisihDtCW = Math.abs(d.dtCW - dp.dtCW);
    if (selisihDtCW > ambang) {
      lonjakan.push('ΔT CW berubah ' + fmt(selisihDtCW) + ' °C dari bacaan sebelumnya pukul ' + prev.waktu + '.');
    }
    var selisihDtCCW = Math.abs(d.dtCCW - dp.dtCCW);
    if (selisihDtCCW > ambang) {
      lonjakan.push('ΔT CCW berubah ' + fmt(selisihDtCCW) + ' °C dari bacaan sebelumnya pukul ' + prev.waktu + '.');
    }
    lonjakan.forEach(function (s) {
      reasonsWarn.push('Lonjakan: ' + s + ' Ambang lonjakan saat ini ' + fmt(ambang) + ' °C.');
    });
  }

  var status = 'ok';
  if (reasonsWarn.length) status = 'warn';
  if (reasonsBad.length) status = 'bad';
  return { status: status, reasons: reasonsBad.concat(reasonsWarn) };
}

/* Menilai semua entri: prev diambil dari entri terurut sebelumnya pada tanggal yang sama. */
function evaluateAll(entries, settings) {
  var sorted = sortEntries(entries);
  var hasil = {};
  var prevByDate = {};
  sorted.forEach(function (e) {
    var prev = prevByDate[e.tanggal] || null;
    hasil[e.id] = validateEntry(e, settings, prev);
    prevByDate[e.tanggal] = e;
  });
  return hasil;
}

function sampleEntries() {
  function ent(id, tanggal, waktu, tInCW, tOutCW, tInCCW, tOutCCW, flow, pLaut, pInletLaut, pOutletLaut, beban, pDemin, pInletDemin, pOutletDemin, catatan) {
    return { id: id, tanggal: tanggal, waktu: waktu, tInCW: tInCW, tOutCW: tOutCW,
      tInCCW: tInCCW, tOutCCW: tOutCCW, flow: flow, pLaut: pLaut,
      pInletLaut: pInletLaut, pOutletLaut: pOutletLaut, beban: beban,
      pDemin: pDemin, pInletDemin: pInletDemin, pOutletDemin: pOutletDemin,
      catatan: catatan };
  }
  var senin = '2026-11-30';
  var selasa = '2026-12-01';
  return [
    ent('contoh-1', senin, '08.00', 29.5, 37.0, 39.0, 34.0, 1200, 0.44, 0.44, 0.38, 210, 0.36, 0.36, 0.30, 'Contoh: bacaan normal'),
    ent('contoh-2', senin, '12.00', 30.0, 36.5, 39.5, 34.5, 1180, 0.42, 0.42, 0.36, 225, 0.34, 0.34, 0.29, 'Contoh: bacaan normal'),
    ent('contoh-3', senin, '16.00', 30.2, 29.8, 39.2, 34.2, 1210, 0.45, 0.45, 0.39, 218, 0.37, 0.37, 0.31, 'Contoh: sengaja janggal, T Outlet CW lebih rendah dari inlet'),
    ent('contoh-4', selasa, '08.00', 29.8, 37.4, 36.0, 38.0, 1195, 0.38, 0.38, 0.33, 205, 0.30, 0.30, 0.25, 'Contoh: sengaja janggal, T Outlet CCW lebih tinggi dari inlet'),
    ent('contoh-5', selasa, '16.00', 44.0, 52.0, 41.0, 35.0, 1150, 0.40, 0.40, 0.35, 240, 0.32, 0.32, 0.27, 'Contoh: sengaja lonjakan suhu dari bacaan sebelumnya'),
    ent('contoh-6', selasa, '12.00', 30.5, 38.1, 39.4, 34.4, 1205, 0.44, 0.44, 0.38, 230, 0.36, 0.36, 0.30, 'Contoh: bacaan normal')
  ];
}

function entriesToCsv(entries, settings) {
  var evaluasi = evaluateAll(entries, settings);
  var header = ['Tanggal', 'Hari', 'Waktu', 'T Inlet CW (C)', 'T Outlet CW (C)', 'dT CW (C)',
    'T Inlet CCW (C)', 'T Outlet CCW (C)', 'dT CCW (C)', 'Flow Rate (m3/jam)',
    'Pressure Air Laut (MPa)', 'Pressure Inlet Air Laut (MPa)', 'Pressure Outlet Air Laut (MPa)',
    'Beban (MW)', 'Pressure Air Demin (MPa)', 'Pressure Inlet Air Demin (MPa)', 'Pressure Outlet Air Demin (MPa)',
    'Catatan', 'Status', 'Alasan'];
  function esc(v) {
    var s = String(v === null || v === undefined ? '' : v);
    if (s.indexOf(';') >= 0 || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }
  var statusLabel = { ok: 'Normal', warn: 'Perlu cek', bad: 'Janggal' };
  var lines = [header.join(';')];
  /* Judul logsheet (bila diisi pengguna) menjadi baris pertama, sebelum kepala kolom */
  var judulCsv = settings && typeof settings.judulLogsheet === 'string' ? settings.judulLogsheet.trim() : '';
  if (judulCsv) lines.unshift(esc(judulCsv));
  sortEntries(entries).forEach(function (e) {
    var d = computeDerived(e);
    var ev = evaluasi[e.id];
    var row = [e.tanggal, hariDariTanggal(e.tanggal), e.waktu,
      fmt(e.tInCW), fmt(e.tOutCW), fmt(d.dtCW),
      fmt(e.tInCCW), fmt(e.tOutCCW), fmt(d.dtCCW),
      fmt(e.flow), fmt(e.pLaut), fmt(e.pInletLaut), fmt(e.pOutletLaut), fmt(e.beban),
      fmt(e.pDemin), fmt(e.pInletDemin), fmt(e.pOutletDemin),
      e.catatan || '', statusLabel[ev.status], ev.reasons.join(' ')];
    lines.push(row.map(esc).join(';'));
  });
  return '﻿' + lines.join('\r\n');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    NUM_FIELDS: NUM_FIELDS,
    fmt: fmt,
    defaultSettings: defaultSettings,
    computeDerived: computeDerived,
    migrateEntry: migrateEntry,
    validateEntry: validateEntry,
    evaluateAll: evaluateAll,
    sortEntries: sortEntries,
    hariDariTanggal: hariDariTanggal,
    sampleEntries: sampleEntries,
    entriesToCsv: entriesToCsv,
    waktuToMinutes: waktuToMinutes
  };
}

/* ===== Antarmuka browser ===== */
if (typeof document !== 'undefined') {
  (function () {
    var LS_ENTRIES = 'logsheet-cw-entries-v1';
    var LS_SETTINGS = 'logsheet-cw-settings-v1';

    var entries = loadEntries();
    var settings = loadSettings();
    var editingId = null;
    /* Tulis kembali hasil migrasi entri lama agar nilai tunggal MPa tersimpan permanen */
    saveEntries();

    function loadEntries() {
      try {
        var raw = localStorage.getItem(LS_ENTRIES);
        var arr = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(arr)) return [];
        return arr.map(migrateEntry);
      } catch (err) { return []; }
    }
    function saveEntries() {
      localStorage.setItem(LS_ENTRIES, JSON.stringify(entries));
    }
    function loadSettings() {
      var base = defaultSettings();
      try {
        var raw = localStorage.getItem(LS_SETTINGS);
        if (!raw) return base;
        var s = JSON.parse(raw);
        NUM_FIELDS.forEach(function (f) {
          if (s.ranges && s.ranges[f.key] &&
              typeof s.ranges[f.key].min === 'number' &&
              typeof s.ranges[f.key].max === 'number') {
            base.ranges[f.key] = s.ranges[f.key];
          }
        });
        if (typeof s.jumpThreshold === 'number') base.jumpThreshold = s.jumpThreshold;
        if (typeof s.tampilkanKolomHitungan === 'boolean') base.tampilkanKolomHitungan = s.tampilkanKolomHitungan;
        if (typeof s.judulLogsheet === 'string') base.judulLogsheet = s.judulLogsheet;
        return base;
      } catch (err) { return base; }
    }
    function saveSettings() {
      localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
    }

    function $(id) { return document.getElementById(id); }

    /* ----- Formulir ----- */
    var form = $('entryForm');
    var tanggalInput = $('fTanggal');
    var hariInput = $('fHari');
    var waktuSelect = $('fWaktu');
    var waktuLainWrap = $('waktuLainWrap');

    function todayStr() {
      var d = new Date();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var t = String(d.getDate()).padStart(2, '0');
      return d.getFullYear() + '-' + m + '-' + t;
    }
    function refreshHari() {
      hariInput.value = tanggalInput.value ? hariDariTanggal(tanggalInput.value) : '';
    }
    tanggalInput.value = todayStr();
    refreshHari();
    tanggalInput.addEventListener('change', refreshHari);

    waktuSelect.addEventListener('change', function () {
      waktuLainWrap.classList.toggle('hidden', waktuSelect.value !== 'lainnya');
    });

    function readNumber(id) {
      var v = parseFloat($(id).value);
      return isNaN(v) ? null : v;
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('formError');
      err.textContent = '';

      var waktu = waktuSelect.value;
      if (waktu === 'lainnya') {
        waktu = $('fWaktuLain').value.trim();
        if (!/^\d{1,2}[.:]\d{2}$/.test(waktu)) {
          err.textContent = 'Isi jam lain dengan format HH.MM, misalnya 20.00.';
          return;
        }
        waktu = waktu.replace(':', '.');
      }
      if (!tanggalInput.value) {
        err.textContent = 'Tanggal wajib diisi.';
        return;
      }
      var data = {
        tanggal: tanggalInput.value,
        waktu: waktu,
        catatan: $('fCatatan').value.trim()
      };
      var idMap = { tInCW: 'fTInCW', tOutCW: 'fTOutCW', tInCCW: 'fTInCCW', tOutCCW: 'fTOutCCW',
        flow: 'fFlow', pLaut: 'fPLaut', beban: 'fBeban', pDemin: 'fPDemin' };
      for (var k in idMap) {
        var v = readNumber(idMap[k]);
        if (v === null) {
          err.textContent = 'Semua kolom angka wajib diisi dengan angka yang benar.';
          return;
        }
        data[k] = v;
      }
      /* Kolom inlet/outlet MPa yang baru bersifat opsional: kosong disimpan null dan tampil strip */
      var optMap = { pInletLaut: 'fPInletLaut', pOutletLaut: 'fPOutletLaut',
        pInletDemin: 'fPInletDemin', pOutletDemin: 'fPOutletDemin' };
      for (var ok2 in optMap) {
        data[ok2] = readNumber(optMap[ok2]);
      }

      var dupe = entries.filter(function (e) {
        return e.tanggal === data.tanggal && e.waktu === data.waktu && e.id !== editingId;
      });
      if (dupe.length) {
        err.textContent = 'Sudah ada entri pada tanggal dan jam ini. Edit entri tersebut atau pilih jam lain.';
        return;
      }

      if (editingId) {
        entries = entries.map(function (e) {
          return e.id === editingId ? Object.assign({}, e, data) : e;
        });
        editingId = null;
        $('formTitle').textContent = 'Tambah Entri';
        $('btnSave').textContent = 'Simpan Entri';
        $('btnCancelEdit').hidden = true;
      } else {
        data.id = 'e' + Date.now() + Math.floor(Math.random() * 1000);
        entries.push(data);
      }
      saveEntries();
      form.reset();
      tanggalInput.value = todayStr();
      waktuSelect.value = '08.00';
      waktuLainWrap.classList.add('hidden');
      refreshHari();
      render();
    });

    $('btnCancelEdit').addEventListener('click', function () {
      editingId = null;
      form.reset();
      tanggalInput.value = todayStr();
      refreshHari();
      $('formTitle').textContent = 'Tambah Entri';
      $('btnSave').textContent = 'Simpan Entri';
      $('btnCancelEdit').hidden = true;
      $('formError').textContent = '';
    });

    function startEdit(id) {
      var e = entries.filter(function (x) { return x.id === id; })[0];
      if (!e) return;
      editingId = id;
      tanggalInput.value = e.tanggal;
      refreshHari();
      var known = ['08.00', '12.00', '16.00'];
      if (known.indexOf(e.waktu) >= 0) {
        waktuSelect.value = e.waktu;
        waktuLainWrap.classList.add('hidden');
      } else {
        waktuSelect.value = 'lainnya';
        waktuLainWrap.classList.remove('hidden');
        $('fWaktuLain').value = e.waktu;
      }
      $('fTInCW').value = e.tInCW;
      $('fTOutCW').value = e.tOutCW;
      $('fTInCCW').value = e.tInCCW;
      $('fTOutCCW').value = e.tOutCCW;
      $('fFlow').value = e.flow;
      $('fPLaut').value = (e.pLaut === undefined || e.pLaut === null) ? '' : e.pLaut;
      $('fPInletLaut').value = (e.pInletLaut === undefined || e.pInletLaut === null) ? '' : e.pInletLaut;
      $('fPOutletLaut').value = (e.pOutletLaut === undefined || e.pOutletLaut === null) ? '' : e.pOutletLaut;
      $('fBeban').value = e.beban;
      $('fPDemin').value = (e.pDemin === undefined || e.pDemin === null) ? '' : e.pDemin;
      $('fPInletDemin').value = (e.pInletDemin === undefined || e.pInletDemin === null) ? '' : e.pInletDemin;
      $('fPOutletDemin').value = (e.pOutletDemin === undefined || e.pOutletDemin === null) ? '' : e.pOutletDemin;
      $('fCatatan').value = e.catatan || '';
      $('formTitle').textContent = 'Edit Entri';
      $('btnSave').textContent = 'Simpan Perubahan';
      $('btnCancelEdit').hidden = false;
      $('formCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /* ----- Tabel rekap ----- */
    var statusLabel = { ok: 'Normal', warn: 'Perlu cek', bad: 'Janggal' };

    /* Kolom hitungan (ΔT) disembunyikan dari tabel secara bawaan;
       nilainya tetap dihitung, tetap masuk CSV, dan tetap bisa dipilih di grafik. */
    function applyDerivedVisibility() {
      $('rekapTable').classList.toggle('hide-derived', !settings.tampilkanKolomHitungan);
    }

    /* Judul logsheet tampil tepat di bawah tabel bila diisi; kosong berarti tidak tampil sama sekali */
    function renderTitle() {
      var el = $('logsheetTitle');
      var judul = typeof settings.judulLogsheet === 'string' ? settings.judulLogsheet : '';
      el.textContent = judul;
      el.hidden = judul.trim() === '';
    }

    function render() {
      var evaluasi = evaluateAll(entries, settings);
      var sorted = sortEntries(entries);
      var body = $('rekapBody');
      body.innerHTML = '';
      var nBad = 0, nWarn = 0;

      sorted.forEach(function (e, idx) {
        var ev = evaluasi[e.id];
        if (ev.status === 'bad') nBad++;
        if (ev.status === 'warn') nWarn++;
        var d = computeDerived(e);
        var tr = document.createElement('tr');
        if (ev.status !== 'ok') tr.className = 'row-' + ev.status;

        var alasanHtml = '';
        if (ev.reasons.length) {
          alasanHtml = '<ul class="reasons">' + ev.reasons.map(function (r) {
            return '<li>' + escapeHtml(r) + '</li>';
          }).join('') + '</ul>';
        }
        var catatanHtml = e.catatan ? '<br><span class="hint">' + escapeHtml(e.catatan) + '</span>' : '';

        var frontBadge = '';
        if (ev.status !== 'ok') {
          frontBadge = '<span class="badge badge-front ' + ev.status + '">' + statusLabel[ev.status] + '</span>';
        }
        tr.innerHTML =
          '<td>' + (idx + 1) + '</td>' +
          '<td class="stick stick-tanggal">' + escapeHtml(e.tanggal) + '</td>' +
          '<td>' + escapeHtml(hariDariTanggal(e.tanggal)) + '</td>' +
          '<td class="stick stick-waktu">' + escapeHtml(e.waktu) + frontBadge + '</td>' +
          '<td>' + fmt(e.tInCW) + '</td>' +
          '<td>' + fmt(e.tOutCW) + '</td>' +
          '<td class="derived col-derived">' + fmt(d.dtCW) + '</td>' +
          '<td>' + fmt(e.tInCCW) + '</td>' +
          '<td>' + fmt(e.tOutCCW) + '</td>' +
          '<td class="derived col-derived">' + fmt(d.dtCCW) + '</td>' +
          '<td>' + fmt(e.flow) + '</td>' +
          '<td>' + fmt(e.pLaut) + '</td>' +
          '<td>' + fmt(e.pInletLaut) + '</td>' +
          '<td>' + fmt(e.pOutletLaut) + '</td>' +
          '<td>' + fmt(e.beban) + '</td>' +
          '<td>' + fmt(e.pDemin) + '</td>' +
          '<td>' + fmt(e.pInletDemin) + '</td>' +
          '<td>' + fmt(e.pOutletDemin) + '</td>' +
          '<td class="status-cell"><span class="badge ' + ev.status + '">' + statusLabel[ev.status] + '</span>' + alasanHtml + catatanHtml + '</td>' +
          '<td><div class="row-actions">' +
            '<button type="button" class="btn small" data-act="edit" data-id="' + e.id + '">Edit</button>' +
            '<button type="button" class="btn small danger" data-act="del" data-id="' + e.id + '">Hapus</button>' +
          '</div></td>';
        body.appendChild(tr);
      });

      $('emptyMsg').style.display = entries.length ? 'none' : '';
      $('sumTotal').textContent = entries.length;
      $('sumBad').textContent = nBad;
      $('sumWarn').textContent = nWarn;
      applyDerivedVisibility();
      renderTitle();
      drawChart(evaluasi);
    }

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    $('rekapBody').addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-act]');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      if (btn.getAttribute('data-act') === 'edit') startEdit(id);
      if (btn.getAttribute('data-act') === 'del') {
        if (window.confirm('Hapus entri ini?')) {
          entries = entries.filter(function (e) { return e.id !== id; });
          if (editingId === id) $('btnCancelEdit').click();
          saveEntries();
          render();
        }
      }
    });

    /* ----- Tombol toolbar ----- */
    var chkDerived = $('chkDerived');
    chkDerived.checked = !!settings.tampilkanKolomHitungan;
    chkDerived.addEventListener('change', function () {
      settings.tampilkanKolomHitungan = chkDerived.checked;
      saveSettings();
      applyDerivedVisibility();
    });

    $('btnSample').addEventListener('click', function () {
      var existing = {};
      entries.forEach(function (e) { existing[e.id] = true; });
      var added = 0;
      sampleEntries().forEach(function (s) {
        var bentrok = entries.some(function (e) {
          return e.tanggal === s.tanggal && e.waktu === s.waktu;
        });
        if (!existing[s.id] && !bentrok) { entries.push(s); added++; }
      });
      saveEntries();
      render();
      if (!added) window.alert('Data contoh sudah ada atau tanggal dan jamnya bentrok dengan entri yang ada.');
    });

    $('btnClear').addEventListener('click', function () {
      if (!entries.length) { window.alert('Belum ada data untuk dihapus.'); return; }
      if (window.confirm('Hapus SEMUA entri? Tindakan ini tidak bisa dibatalkan.')) {
        entries = [];
        editingId = null;
        saveEntries();
        render();
      }
    });

    $('btnCsv').addEventListener('click', function () {
      if (!entries.length) { window.alert('Belum ada entri untuk diekspor.'); return; }
      var csv = entriesToCsv(entries, settings);
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'logsheet-cooling-water.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });

    $('btnPrint').addEventListener('click', function () {
      if (!entries.length) { window.alert('Belum ada entri untuk dicetak.'); return; }
      window.print();
    });

    /* ----- Grafik tren (SVG digambar manual) ----- */
    var PARAM_LABEL = {
      tInCW: 'T Inlet CW (°C)', tOutCW: 'T Outlet CW (°C)', dtCW: 'ΔT CW (°C)',
      tInCCW: 'T Inlet CCW (°C)', tOutCCW: 'T Outlet CCW (°C)', dtCCW: 'ΔT CCW (°C)',
      flow: 'Flow Rate (m3/jam)', pLaut: 'Pressure Air Laut (MPa)',
      pInletLaut: 'Pressure Inlet Air Laut (MPa)', pOutletLaut: 'Pressure Outlet Air Laut (MPa)',
      beban: 'Beban (MW)', pDemin: 'Pressure Air Demin (MPa)',
      pInletDemin: 'Pressure Inlet Air Demin (MPa)', pOutletDemin: 'Pressure Outlet Air Demin (MPa)'
    };
    function paramValue(e, key) {
      var d = computeDerived(e);
      if (key === 'dtCW') return d.dtCW;
      if (key === 'dtCCW') return d.dtCCW;
      return e[key];
    }

    function drawChart(evaluasi) {
      var svg = $('chart');
      var key = $('chartParam').value;
      var sorted = sortEntries(entries);
      /* Entri lama yang belum punya nilai parameter ini dilewati dari grafik */
      var data = sorted.filter(function (e) {
        var v = paramValue(e, key);
        return typeof v === 'number' && !isNaN(v);
      });
      $('chartEmpty').style.display = data.length >= 2 ? 'none' : '';
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      /* Lebar grafik mengikuti lebar kartu; di layar kecil grafik dibuat lebih tinggi */
      var wrapW = (svg.parentElement && svg.parentElement.clientWidth) || 720;
      var W = Math.max(300, wrapW);
      var narrow = W < 560;
      var H = narrow ? 360 : 300;
      svg.style.display = data.length >= 2 ? '' : 'none';
      if (data.length < 2) { svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); return; }

      var padL = 56, padR = 14, padT = 16, padB = narrow ? 56 : 38;
      var iw = W - padL - padR, ih = H - padT - padB;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

      var vals = data.map(function (e) { return paramValue(e, key); });
      var min = Math.min.apply(null, vals);
      var max = Math.max.apply(null, vals);
      if (min === max) { min -= 1; max += 1; }
      var span = max - min;
      min -= span * 0.08; max += span * 0.08;

      function X(i) { return padL + (iw * i) / (data.length - 1); }
      function Y(v) { return padT + ih - ((v - min) / (max - min)) * ih; }
      function el(name, attrs) {
        var n = document.createElementNS('http://www.w3.org/2000/svg', name);
        for (var a in attrs) n.setAttribute(a, attrs[a]);
        return n;
      }

      var ticks = 4;
      for (var t = 0; t <= ticks; t++) {
        var v = min + ((max - min) * t) / ticks;
        var y = Y(v);
        svg.appendChild(el('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: '#cfdce8', 'stroke-width': 1 }));
        var txt = el('text', { x: padL - 6, y: y + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#5a6b7a' });
        txt.textContent = fmt(Math.round(v * 10) / 10);
        svg.appendChild(txt);
      }
      var pts = vals.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
      svg.appendChild(el('polyline', { points: pts, fill: 'none', stroke: '#1565a8', 'stroke-width': 2 }));

      var maxLabels = Math.max(2, Math.floor(iw / 80));
      var labelStep = Math.max(1, Math.ceil(data.length / maxLabels));
      data.forEach(function (e, i) {
        var st = evaluasi[e.id] ? evaluasi[e.id].status : 'ok';
        var color = st === 'bad' ? '#c62828' : (st === 'warn' ? '#e6a700' : '#1565a8');
        var c = el('circle', { cx: X(i), cy: Y(paramValue(e, key)), r: st === 'ok' ? 3.5 : 5, fill: color, stroke: '#fff', 'stroke-width': 1.5 });
        var title = el('title', {});
        title.textContent = e.tanggal + ' ' + e.waktu + ' | ' + PARAM_LABEL[key] + ': ' + fmt(paramValue(e, key)) + ' | Status: ' + statusLabel[st];
        c.appendChild(title);
        svg.appendChild(c);
        if (i % labelStep === 0 || i === data.length - 1) {
          var labelY = H - padB + 18;
          var lAttrs = { x: X(i), y: labelY, 'text-anchor': narrow ? 'end' : 'middle', 'font-size': 12, fill: '#5a6b7a' };
          if (narrow) lAttrs.transform = 'rotate(-30 ' + X(i) + ' ' + labelY + ')';
          var lx = el('text', lAttrs);
          lx.textContent = e.tanggal.slice(5) + ' ' + e.waktu;
          svg.appendChild(lx);
        }
      });
    }
    $('chartParam').addEventListener('change', render);
    window.addEventListener('resize', render);

    /* ----- Pengaturan ----- */
    function buildSettingsForm() {
      var grid = $('settingsGrid');
      grid.innerHTML = '';
      NUM_FIELDS.forEach(function (f) {
        var r = settings.ranges[f.key];
        var wrap = document.createElement('div');
        wrap.className = 'field';
        wrap.innerHTML = '<span>' + f.label + ' (' + f.unit + ') min s.d. maks</span>' +
          '<span style="display:flex;gap:6px;">' +
          '<input type="number" step="any" id="sMin-' + f.key + '" value="' + r.min + '" aria-label="Minimum ' + f.label + '">' +
          '<input type="number" step="any" id="sMax-' + f.key + '" value="' + r.max + '" aria-label="Maksimum ' + f.label + '">' +
          '</span>';
        grid.appendChild(wrap);
      });
      $('sJump').value = settings.jumpThreshold;
      $('sJudul').value = typeof settings.judulLogsheet === 'string' ? settings.judulLogsheet : '';
    }
    buildSettingsForm();

    /* Judul berubah langsung tampil di bawah tabel dan tersimpan, tanpa memuat ulang */
    $('sJudul').addEventListener('input', function () {
      settings.judulLogsheet = $('sJudul').value;
      saveSettings();
      renderTitle();
    });

    $('settingsForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ok = true;
      NUM_FIELDS.forEach(function (f) {
        var mn = parseFloat($('sMin-' + f.key).value);
        var mx = parseFloat($('sMax-' + f.key).value);
        if (isNaN(mn) || isNaN(mx) || mn > mx) ok = false;
        else settings.ranges[f.key] = { min: mn, max: mx };
      });
      var j = parseFloat($('sJump').value);
      if (isNaN(j) || j < 0) ok = false; else settings.jumpThreshold = j;
      settings.judulLogsheet = $('sJudul').value;
      $('settingsOk').textContent = ok ? 'Pengaturan tersimpan.' : 'Ada isian yang tidak benar. Periksa kembali angka minimum, maksimum, dan ambang.';
      if (ok) { saveSettings(); render(); }
    });

    $('btnResetSettings').addEventListener('click', function () {
      var keepDisplay = settings.tampilkanKolomHitungan;
      var keepJudul = settings.judulLogsheet;
      settings = defaultSettings();
      settings.tampilkanKolomHitungan = keepDisplay;
      settings.judulLogsheet = keepJudul;
      saveSettings();
      buildSettingsForm();
      $('settingsOk').textContent = 'Pengaturan dikembalikan ke nilai bawaan.';
      render();
    });

    render();
  })();
}
