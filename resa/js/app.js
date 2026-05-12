  
(function () {
  'use strict';


  var SOGLIA_MINIMA = 92.01;
  var SOGLIA_95 = 95.0;
  const CHIAVE_MEMORIA = 'resaConsegne.giornate.v1';

  const ids = {
    sede: 'sede',
    volConsegnabile: 'vol_consegnabile',
    dataReport: 'data_report',
    causaliBody: 'causali_body',
    excludedBody: 'excluded_body',
    volNonConsegnatoDisplay: 'vol_non_consegnato_display',
    volNonConsegnatoPct: 'vol_non_consegnato_pct',
    resaValue: 'resa_value',
    summaryTable: 'summary_table',
    target100Text: 'target_100_text',
    target100Status: 'target_100_status',
    targetMinText: 'target_min_text',
    targetMinStatus: 'target_min_status',
    target95Text: 'target_95_text',
    target95Status: 'target_95_status',
    fileImport: 'file_import',
    spedizioniShop: 'spedizioni_shop',
    calendarioData: 'calendario_data',
    btnSalvaGiornata: 'btn_salva_giornata',
    btnEliminaGiornata: 'btn_elimina_giornata',
    btnSvuotaMemoria: 'btn_svuota_memoria',
    memoriaStatus: 'memoria_status',
    memoriaSettimana: 'memoria_settimana',
    memoriaMediaSettimanale: 'memoria_media_settimanale',
    memoriaGiorniSettimana: 'memoria_giorni_settimana',
    memoriaVolumeSettimana: 'memoria_volume_settimana',
    memoriaTrend: 'memoria_trend',
    calendarioWeekBody: 'calendario_week_body',
    storicoBody: 'storico_body'
  };

  var causaliData = [];
  var excludedData = [];

  var CAUSALI_ORDER = [];
  var CAUSALI_WHITELIST = [];
  var CAUSALI_BLACKLIST = /$^/;
  var CAUSALI_OMIT = /$^/;
  var DEFAULT_CAUSALI = [];

  function compileRegex(pattern, fallback) {
    if (typeof pattern !== 'string' || !pattern.trim()) return fallback;
    try {
      return new RegExp(pattern, 'i');
    } catch (e) {
      return fallback;
    }
  }

  function applyConfig(config) {
    var source = config || {};
    var thresholds = source.thresholds || {};

    SOGLIA_MINIMA = Number(thresholds.min);
    if (!isFinite(SOGLIA_MINIMA)) throw new Error('thresholds.min non valido nel JSON');

    SOGLIA_95 = Number(thresholds.target95);
    if (!isFinite(SOGLIA_95)) throw new Error('thresholds.target95 non valido nel JSON');

    if (!Array.isArray(source.causaliOrder) || source.causaliOrder.length === 0) {
      throw new Error('causaliOrder mancante o vuoto nel JSON');
    }
    var order = source.causaliOrder;
    CAUSALI_ORDER = order.slice();

    if (!Array.isArray(source.causaliWhitelist) || source.causaliWhitelist.length === 0) {
      throw new Error('causaliWhitelist mancante o vuota nel JSON');
    }
    var whitelist = source.causaliWhitelist;
    CAUSALI_WHITELIST = whitelist.map(function (item) {
      var rawWeight = Number(item.weight);
      var weight = isFinite(rawWeight) && rawWeight >= 0 ? rawWeight : 1;
      return {
        std: item.std,
        match: compileRegex(item.match, /$^/),
        weight: weight
      };
    }).filter(function (item) {
      return !!item.std;
    });
    if (CAUSALI_WHITELIST.length === 0) throw new Error('causaliWhitelist non valida nel JSON');

    if (typeof source.causaliBlacklist !== 'string') throw new Error('causaliBlacklist mancante nel JSON');
    if (typeof source.causaliOmit !== 'string') throw new Error('causaliOmit mancante nel JSON');
    CAUSALI_BLACKLIST = compileRegex(source.causaliBlacklist, /$^/);
    CAUSALI_OMIT = compileRegex(source.causaliOmit, /$^/);

    if (!Array.isArray(source.defaultCausali) || source.defaultCausali.length === 0) {
      throw new Error('defaultCausali mancante o vuoto nel JSON');
    }
    var defaultCausali = source.defaultCausali;
    DEFAULT_CAUSALI = defaultCausali.map(function (item) {
      return {
        label: String(item.label || ''),
        value: Number(item.value) || 0
      };
    }).filter(function (item) {
      return item.label;
    });

    if (causaliData.length === 0) {
      causaliData = getDefaultCausali();
    }
  }

  function loadConfig() {
    return new Promise(function (resolve, reject) {
      if (window.KPI_CONFIG && typeof window.KPI_CONFIG === 'object') {
        try {
          applyConfig(window.KPI_CONFIG);
          resolve();
        } catch (err) {
          reject(err);
        }
      } else {
        reject(new Error('window.KPI_CONFIG non definito: verifica che config/kpi-config.js sia incluso in index.html.'));
      }
    });
  }

  function matchCausaleToStandard(label) {
    // Regola pratica: prima tolgo quello che non va contato, poi provo a mappare.
    if (CAUSALI_OMIT.test(label)) return null;
    if (CAUSALI_BLACKLIST.test(label)) return null;
    for (var i = 0; i < CAUSALI_WHITELIST.length; i++) {
      if (CAUSALI_WHITELIST[i].match.test(label)) {
        return { std: CAUSALI_WHITELIST[i].std, weight: CAUSALI_WHITELIST[i].weight };
      }
    }
    return null;
  }

  function getStdWeight(label) {
    for (var i = 0; i < CAUSALI_WHITELIST.length; i++) {
      if (CAUSALI_WHITELIST[i].std === label) return CAUSALI_WHITELIST[i].weight;
    }
    return 1;
  }

  function getDefaultCausali() {
    if (DEFAULT_CAUSALI.length > 0) {
      return DEFAULT_CAUSALI.map(function (c) {
        return { label: c.label, value: Number(c.value) || 0 };
      });
    }
    return [];
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setHtml(id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  function setValue(id, value) {
    var el = document.getElementById(id);
    if (el) el.value = String(value);
  }

  function getInt(id, fallback) {
    var el = document.getElementById(id);
    var raw = el ? String(el.value || '') : '';
    var normalized = raw.trim().replace(/\s/g, '').replace(/\./g, '');
    if (normalized.indexOf(',') !== -1) {
      normalized = normalized.split(',')[0];
    }
    var val = parseInt(normalized, 10);
    return isNaN(val) ? (fallback || 0) : val;
  }

  function formatNum(n) {
    return Number(n).toLocaleString('it');
  }

  function getCausaliValues() {
    if (causaliData.length === 0) return { volNonConsegnato: 0 };
    var rows = document.querySelectorAll('#causali_body tr[data-index]');
    var volNonConsegnato = 0;
    rows.forEach(function (tr) {
      var input = tr.querySelector('input[type="number"]');
      var val = input ? (parseInt(input.value, 10) || 0) : 0;
      var weight = parseFloat(tr.getAttribute('data-weight'));
      if (!isFinite(weight) || weight < 0) weight = 1;
      volNonConsegnato += val * weight;
    });
    return { volNonConsegnato: volNonConsegnato };
  }

  function renderCausaliTable() {
    var tbody = document.getElementById(ids.causaliBody);
    if (!tbody) return;
    var html = '';
    causaliData.forEach(function (c, i) {
      var weight = getStdWeight(c.label);
      var weightBadge = (weight !== 1)
        ? ' <span class="weight-badge" title="Questa causale impatta sul KPI solo per il ' + Math.round(weight * 100) + '%">conta al ' + Math.round(weight * 100) + '%</span>'
        : '';
      html += '<tr class="causale-row" data-index="' + i + '" data-label="' + escapeHtml(c.label) + '" data-weight="' + weight + '">' +
        '<td>' + escapeHtml(c.label) + weightBadge + '</td>' +
        '<td class="col-num"><input type="number" min="0" step="1" value="' + c.value + '" data-causale-input></td>' +
        '<td class="col-num causale-pct" data-pct>' + (c.value > 0 ? '' : '0%') + '</td></tr>';
    });
    tbody.innerHTML = html;
    tbody.querySelectorAll('input[data-causale-input]').forEach(function (inp) {
      inp.addEventListener('input', calcolaResa);
    });
    calcolaResa();
  }

  function renderExcludedTable() {
    var tbody = document.getElementById(ids.excludedBody);
    if (!tbody) return;
    if (!excludedData.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="3">Nessuna esclusione rilevata.</td></tr>';
      return;
    }

    var total = 0;
    var html = '';
    excludedData.forEach(function (item) {
      total += item.value;
      html += '<tr>' +
        '<td>' + escapeHtml(item.label) + '</td>' +
        '<td>' + escapeHtml(item.category) + '</td>' +
        '<td class="col-num">' + formatNum(item.value) + '</td>' +
        '</tr>';
    });
    html += '<tr class="row-tot">' +
      '<td colspan="2">Totale esclusioni</td>' +
      '<td class="col-num">' + formatNum(total) + '</td>' +
      '</tr>';
    tbody.innerHTML = html;
  }

  function escapeHtml(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function formatPct(n) {
    return (Number(n) || 0).toFixed(2).replace('.', ',');
  }

  function getCurrentMetrics() {
    var volConsegnabile = getInt(ids.volConsegnabile, 0);
    var denom = Math.max(0, volConsegnabile);
    var cv = getCausaliValues();
    var volNonConsegnato = cv.volNonConsegnato;
    // Consegne effettive = volume consegnabile − non consegnate KPI; resa = incidenza sul consegnabile (%).
    var consegnateEffettive = denom - volNonConsegnato;
    var resa = denom > 0 ? (consegnateEffettive / denom) * 100 : 0;

    return {
      volConsegnabile: volConsegnabile,
      denom: denom,
      volNonConsegnato: volNonConsegnato,
      consegnateEffettive: consegnateEffettive,
      resa: resa
    };
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseISODate(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) return null;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return isNaN(d.getTime()) ? null : d;
  }

  function formatISOToIT(iso) {
    var d = parseISODate(iso);
    if (!d) return '—';
    return pad2(d.getDate()) + '-' + pad2(d.getMonth() + 1) + '-' + d.getFullYear();
  }

  function parseReportDateToISO(value) {
    var m = String(value || '').trim().match(/^(\d{2})-(\d{2})-(\d{2}|\d{4})$/);
    if (!m) return '';
    var year = m[3].length === 2 ? Number('20' + m[3]) : Number(m[3]);
    var d = new Date(year, Number(m[2]) - 1, Number(m[1]));
    return isNaN(d.getTime()) ? '' : toISODate(d);
  }

  function getMemoryDate() {
    var dateEl = document.getElementById(ids.calendarioData);
    if (dateEl && dateEl.value) return dateEl.value;
    var reportEl = document.getElementById(ids.dataReport);
    var fromReport = reportEl ? parseReportDateToISO(reportEl.value) : '';
    return fromReport || toISODate(new Date());
  }

  function setMemoryDateIfEmpty(iso) {
    var dateEl = document.getElementById(ids.calendarioData);
    if (dateEl && !dateEl.value && iso) {
      dateEl.value = iso;
    }
  }

  function getWeekStart(date) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var day = d.getDay() || 7;
    d.setDate(d.getDate() - day + 1);
    return d;
  }

  function addDays(date, days) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + days);
    return d;
  }

  function readMemory() {
    try {
      // Se localStorage e` bloccato dal browser, torno array vuoto, Show must go on.
      var raw = window.localStorage.getItem(CHIAVE_MEMORIA);
      var data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function writeMemory(entries) {
    try {
      window.localStorage.setItem(CHIAVE_MEMORIA, JSON.stringify(entries));
      return true;
    } catch (e) {
      return false;
    }
  }

  function setMemoryStatus(text) {
    setText(ids.memoriaStatus, text || '');
  }
    // Funzione centrale: aggiorna numeri, stato target, tabelle e memoria.
  function calcolaResa() {
    var metriche = getCurrentMetrics();
    var volConsegnabile = metriche.volConsegnabile;
    var basePerformance = metriche.denom;
    var volNonConsegnato = metriche.volNonConsegnato;
    var consegnateEffettive = metriche.consegnateEffettive;
    var resa = metriche.resa;

    setText(ids.volNonConsegnatoDisplay, formatNum(volNonConsegnato));
    var pctTot = volConsegnabile > 0 ? formatPct((volNonConsegnato / volConsegnabile) * 100) + '%' : '—';
    setText(ids.volNonConsegnatoPct, pctTot);

    var rows = document.querySelectorAll('#causali_body tr[data-index]');
    rows.forEach(function (tr) {
      var input = tr.querySelector('input[type="number"]');
      var pctCell = tr.querySelector('[data-pct]');
      var val = input ? (parseInt(input.value, 10) || 0) : 0;
      var weight = parseFloat(tr.getAttribute('data-weight'));
      if (!isFinite(weight) || weight < 0) weight = 1;
      var weighted = val * weight;
      var pct = volConsegnabile > 0 ? formatPct((weighted / volConsegnabile) * 100) : '0';
      if (pctCell) pctCell.textContent = pct + '%';
    });

    var resaEl = document.getElementById(ids.resaValue);
    if (resaEl) {
      resaEl.textContent = formatPct(resa) + '%';
      resaEl.className = 'resa-value ' + (resa >= SOGLIA_95 ? 'ok' : resa >= SOGLIA_MINIMA ? 'warn' : 'fail');
    }

    var mancante100Pct = basePerformance > 0 ? Math.max(0, 100 - resa) : 0;
    var spedizioniPer100 = basePerformance > 0 ? Math.max(0, Math.ceil(basePerformance - consegnateEffettive)) : 0;
    var consegnePer95 = basePerformance > 0 ? Math.max(0, Math.ceil((basePerformance * (SOGLIA_95 / 100)) - consegnateEffettive)) : 0;
    var consegnePerMin = basePerformance > 0 ? Math.max(0, Math.ceil((basePerformance * (SOGLIA_MINIMA / 100)) - consegnateEffettive)) : 0;

    setHtml(
      ids.summaryTable,
      '<tr><td>Volume consegnabile</td><td>' + formatNum(volConsegnabile) + '</td></tr>' +
        '<tr><td>Non consegnate KPI</td><td>' + formatNum(volNonConsegnato) + '</td></tr>' +
        '<tr class="row-tot"><td>Consegne effettive</td><td>' + formatNum(consegnateEffettive) + '</td></tr>' +
        (basePerformance > 0 ? '<tr class="row-highlight"><td>Gap a piena performance</td><td>' + formatPct(mancante100Pct) + '% (' + spedizioniPer100 + ' spedizioni)</td></tr>' : '')
    );

    setText(ids.target100Text, basePerformance > 0 ? formatPct(mancante100Pct) + '%' : '—');
    setText(ids.target100Status, basePerformance > 0 ? (spedizioniPer100 > 0 ? spedizioniPer100 + ' spedizioni mancanti' : '100% raggiunto') : '');
    var target100El = document.getElementById(ids.target100Status);
    if (target100El) target100El.className = 'status ' + (spedizioniPer100 === 0 ? 'reached' : 'missing');

    var sogliaMinimaRaggiunta = resa >= SOGLIA_MINIMA;
    var soglia95Raggiunta = resa >= SOGLIA_95;

    setText(ids.targetMinText, sogliaMinimaRaggiunta ? 'Target raggiunto' : consegnePerMin + ' consegne in più');
    setText(ids.targetMinStatus, sogliaMinimaRaggiunta ? 'Soglia rispettata' : 'Mancano ' + consegnePerMin + ' consegne');
    var minStatusEl = document.getElementById(ids.targetMinStatus);
    if (minStatusEl) minStatusEl.className = 'status ' + (sogliaMinimaRaggiunta ? 'reached' : 'missing');

    setText(ids.target95Text, soglia95Raggiunta ? 'Target raggiunto' : consegnePer95 + ' spedizioni in più');
    setText(ids.target95Status, soglia95Raggiunta ? 'Obiettivo 95% raggiunto' : 'Mancano ' + consegnePer95 + ' spedizioni per il 95%');
    var status95El = document.getElementById(ids.target95Status);
    if (status95El) status95El.className = 'status ' + (soglia95Raggiunta ? 'reached' : 'missing');

    renderMemory();
  }

  
  function parseNONCONSEGNATExlsx(sheet) {
    var causali = [];
    var sede = '';
    var dataReport = '';

    function getCell(r, c) {
      var addr = XLSX.utils.encode_cell({ r: r, c: c });
      var cell = sheet[addr];
      if (!cell) return '';
      var v = cell.v;
      if (v == null) return '';
      return String(v).trim();
    }

    function getNum(r, c) {
      var addr = XLSX.utils.encode_cell({ r: r, c: c });
      var cell = sheet[addr];
      if (!cell) return NaN;
      var v = cell.v;
      if (typeof v === 'number') return v;
      var s = String(v).replace(/\s/g, '').replace(/\./g, '');
      return parseInt(s, 10) || NaN;
    }

    function excelDateToDDMMYY(serial) {
      if (typeof serial !== 'number' || serial < 1) return '';
      var d, day, month, year;
      if (XLSX.SSF && typeof XLSX.SSF.parse_date_code === 'function') {
        d = XLSX.SSF.parse_date_code(serial);
        if (d && d.y && d.m && d.d) {
          day = String(d.d).padStart(2, '0');
          month = String(d.m).padStart(2, '0');
          year = String(d.y).slice(-2);
          return day + '-' + month + '-' + year;
        }
      }
      var jsDate = new Date((serial - 25569) * 86400 * 1000);
      if (isNaN(jsDate.getTime())) return '';
      day = String(jsDate.getDate()).padStart(2, '0');
      month = String(jsDate.getMonth() + 1).padStart(2, '0');
      year = String(jsDate.getFullYear()).slice(-2);
      return day + '-' + month + '-' + year;
    }

    var a1 = sheet['A1'];
    if (a1 && typeof a1.v === 'number') {
      dataReport = excelDateToDDMMYY(a1.v);
    }
    sede = getCell(0, 1) || '';

    var skipLabels = /TOTALE\s*ARRIVI|TOTALE\s*NON\s*CONSEGNATE|^$|^\s*$/i;
    var fromExcel = {};
    var excludedFromExcel = {};
    var shopTotal = 0;

    function addExcluded(label, tot, category) {
      var key = label + '|' + category;
      if (excludedFromExcel[key] === undefined) {
        excludedFromExcel[key] = { label: label, category: category, value: 0 };
      }
      excludedFromExcel[key].value += tot;
    }

    //TODO: Intervallo righe del file atteso: se cambia il tracciato Excel, questo e` il primo punto da rivedere, forse le altri sedi hanno codici diversi, magari lo possiamo rendere scalabile se sappiamo che codici usano.
    for (var r = 3; r <= 50; r++) {
      var label = getCell(r, 0);
      var tot = getNum(r, 1);
      if (skipLabels.test(label)) continue;
      if (!label || isNaN(tot) || tot < 0) continue;
      if (CAUSALI_OMIT.test(label)) {
        shopTotal += tot;
        addExcluded(label, tot, 'Shop');
        continue;
      }
      if (CAUSALI_BLACKLIST.test(label)) {
        addExcluded(label, tot, 'Esclusa da KPI');
        continue;
      }
      var matched = matchCausaleToStandard(label);
      if (!matched) {
        addExcluded(label, tot, 'Non mappata');
        continue;
      }
      if (fromExcel[matched.std] === undefined) {
        fromExcel[matched.std] = { value: 0 };
      }
      fromExcel[matched.std].value += tot;
    }

    for (var i = 0; i < CAUSALI_ORDER.length; i++) {
      var std = CAUSALI_ORDER[i];
      var data = fromExcel[std];
      causali.push({
        label: std,
        value: data ? data.value : 0
      });
    }

    var excluded = Object.keys(excludedFromExcel).map(function (key) {
      return excludedFromExcel[key];
    }).sort(function (a, b) {
      return b.value - a.value || a.label.localeCompare(b.label);
    });

    return { causali: causali, excluded: excluded, sede: sede, dataReport: dataReport, shop: shopTotal };
  }

  function parseXLSX(data) {
    if (typeof XLSX === 'undefined') return null;
    try {
      var wb = XLSX.read(data, { type: 'array' });
      var firstSheet = wb.SheetNames[0];
      var sheet = wb.Sheets[firstSheet];
      return parseNONCONSEGNATExlsx(sheet);
    } catch (e) {
      return null;
    }
  }

  function onFileImport(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var name = (file.name || '').toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) return;

    var reader = new FileReader();
    reader.onload = function (ev) {
      // Se il parser non trova causali valide, show must go on.
      var raw = ev.target && ev.target.result;
      var data = raw ? parseXLSX(raw) : null;
      if (data && data.causali && data.causali.length > 0) {
        causaliData = data.causali;
        excludedData = data.excluded || [];
        if (data.sede) setValue(ids.sede, data.sede);
        if (data.dataReport) {
          setValue(ids.dataReport, data.dataReport);
          var importedDate = parseReportDateToISO(data.dataReport);
          var calendarEl = document.getElementById(ids.calendarioData);
          if (calendarEl && importedDate) calendarEl.value = importedDate;
        }
        if (data.shop != null && data.shop > 0) setValue(ids.spedizioniShop, data.shop);
        renderExcludedTable();
        renderCausaliTable();
      }
      e.target.value = '';
    };
    reader.readAsArrayBuffer(file);
  }

  function saveCurrentDay() {
    var date = getMemoryDate();
    var metriche = getCurrentMetrics();
    if (metriche.denom <= 0) {
      setMemoryStatus('Inserisci almeno un volume consegnabile valido prima di salvare la giornata.');
      return;
    }

    var sedeEl = document.getElementById(ids.sede);
    var dataReportEl = document.getElementById(ids.dataReport);
    var entries = readMemory().filter(function (entry) {
      return entry.date !== date;
    });

    entries.push({
      date: date,
      savedAt: new Date().toISOString(),
      sede: sedeEl && sedeEl.value.trim() ? sedeEl.value.trim() : '',
      dataReport: dataReportEl && dataReportEl.value.trim() ? dataReportEl.value.trim() : '',
      volConsegnabile: metriche.volConsegnabile,
      denom: metriche.denom,
      volNonConsegnato: metriche.volNonConsegnato,
      consegnateEffettive: metriche.consegnateEffettive,
      resa: metriche.resa
    });

    entries.sort(function (a, b) {
      return a.date.localeCompare(b.date);
    });

    if (!writeMemory(entries)) {
      setMemoryStatus('Memoria browser non disponibile: impossibile salvare la giornata.');
      return;
    }

    setMemoryStatus('Giornata del ' + formatISOToIT(date) + ' salvata.');
    renderMemory();
  }

  function deleteCurrentDay() {
    var date = getMemoryDate();
    var before = readMemory();
    var after = before.filter(function (entry) {
      return entry.date !== date;
    });
    if (after.length === before.length) {
      setMemoryStatus('Nessuna giornata salvata per il ' + formatISOToIT(date) + '.');
      return;
    }
    writeMemory(after);
    setMemoryStatus('Giornata del ' + formatISOToIT(date) + ' eliminata.');
    renderMemory();
  }

  function clearMemory() {
    if (!window.confirm('Vuoi eliminare tutto lo storico salvato?')) return;
    writeMemory([]);
    setMemoryStatus('Memoria svuotata.');
    renderMemory();
  }

  function renderMemory() {
    var dateEl = document.getElementById(ids.calendarioData);
    if (!dateEl) return;

    var selectedDate = parseISODate(getMemoryDate()) || new Date();
    var weekStart = getWeekStart(selectedDate);
    var weekEnd = addDays(weekStart, 6);
    var entries = readMemory();
    var byDate = {};
    entries.forEach(function (entry) {
      byDate[entry.date] = entry;
    });

    setText(ids.memoriaSettimana, formatISOToIT(toISODate(weekStart)) + ' / ' + formatISOToIT(toISODate(weekEnd)));

    //  settimana corrente + storico recente.
    var weekEntries = [];
    var weekVolume = 0;
    var weekDenom = 0;
    var weekConsegnate = 0;
    var weekBody = '';
    var dayNames = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
    for (var i = 0; i < 7; i++) {
      var day = addDays(weekStart, i);
      var iso = toISODate(day);
      var entry = byDate[iso];
      if (entry) {
        weekEntries.push(entry);
        weekVolume += Number(entry.volConsegnabile) || 0;
        weekDenom += Number(entry.denom) || 0;
        weekConsegnate += Number(entry.consegnateEffettive) || 0;
        weekBody += '<tr class="saved-row"><td>' + dayNames[i] + '</td><td>' + formatISOToIT(iso) + '</td><td class="col-num">' + formatPct(entry.resa) + '%</td><td class="col-num">' + formatNum(entry.volConsegnabile) + '</td><td class="col-num">' + formatNum(entry.volNonConsegnato) + '</td></tr>';
      } else {
        weekBody += '<tr class="empty-row"><td>' + dayNames[i] + '</td><td>' + formatISOToIT(iso) + '</td><td class="col-num">—</td><td class="col-num">—</td><td class="col-num">—</td></tr>';
      }
    }
    setHtml(ids.calendarioWeekBody, weekBody);

    var weeklyAvg = 0;
    if (weekDenom > 0) {
      weeklyAvg = (weekConsegnate / weekDenom) * 100;
    }
    setText(ids.memoriaMediaSettimanale, weekDenom > 0 ? formatPct(weeklyAvg) + '%' : '—');
    setText(ids.memoriaGiorniSettimana, weekEntries.length + ' giornate salvate');
    setText(ids.memoriaVolumeSettimana, weekEntries.length > 0 ? formatNum(weekVolume) : '—');
    setText(ids.memoriaTrend, weekEntries.length > 0 ? (weeklyAvg >= SOGLIA_95 ? 'Sopra target 95%' : weeklyAvg >= SOGLIA_MINIMA ? 'Sopra target minimo' : 'Sotto target') : 'Nessun dato');

    var recent = entries.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date);
    }).slice(0, 12);
    var historyBody = recent.map(function (entry) {
      return '<tr><td>' + formatISOToIT(entry.date) + '</td><td>' + escapeHtml(entry.sede || '—') + '</td><td class="col-num">' + formatPct(entry.resa) + '%</td><td class="col-num">' + formatNum(entry.denom) + '</td><td class="col-num">' + formatNum(entry.volNonConsegnato) + '</td></tr>';
    }).join('');
    if (!historyBody) {
      historyBody = '<tr class="empty-row"><td colspan="5">Nessuna giornata salvata.</td></tr>';
    }
    setHtml(ids.storicoBody, historyBody);
  }
   // Funzione ricarlca automatico.
  function bindInputs() {
    [ids.volConsegnabile, ids.dataReport, ids.sede].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', calcolaResa);
    });
    var fileEl = document.getElementById(ids.fileImport);
    if (fileEl) fileEl.addEventListener('change', onFileImport);
    var calendarEl = document.getElementById(ids.calendarioData);
    if (calendarEl) calendarEl.addEventListener('input', renderMemory);
    var btnSalva = document.getElementById(ids.btnSalvaGiornata);
    if (btnSalva) btnSalva.addEventListener('click', saveCurrentDay);
    var btnElimina = document.getElementById(ids.btnEliminaGiornata);
    if (btnElimina) btnElimina.addEventListener('click', deleteCurrentDay);
    var btnSvuota = document.getElementById(ids.btnSvuotaMemoria);
    if (btnSvuota) btnSvuota.addEventListener('click', clearMemory);
  }

  function bindTabs() {
    var buttons = document.querySelectorAll('[data-tab-target]');
    var panels = document.querySelectorAll('[data-tab-panel]');
      // Se l'hash e` sporco? Show must go on.
    function showPage(target, updateHash) {

      var hasTarget = false;
      panels.forEach(function (panel) {
        if (panel.getAttribute('data-tab-panel') === target) hasTarget = true;
      });
      if (!hasTarget) target = 'dashboard';

      buttons.forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-tab-target') === target);
      });
      panels.forEach(function (panel) {
        panel.classList.toggle('active', panel.getAttribute('data-tab-panel') === target);
      });

      if (updateHash && window.location.hash !== '#' + target) {
        window.history.pushState(null, '', '#' + target);
      }
    }

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        showPage(button.getAttribute('data-tab-target'), true);
      });
    });

    window.addEventListener('hashchange', function () {
      showPage((window.location.hash || '#dashboard').replace('#', ''), false);
    });

    showPage((window.location.hash || '#dashboard').replace('#', ''), false);
  }

  function init() {
    bindInputs();
    bindTabs();
    loadConfig().then(function () {
      setMemoryDateIfEmpty(parseReportDateToISO((document.getElementById(ids.dataReport) || {}).value) || toISODate(new Date()));
      if (causaliData.length > 0) renderCausaliTable(); else calcolaResa();
      renderExcludedTable();
      renderMemory();
    }).catch(function (err) {
      var message = 'Errore caricamento configurazione (config/kpi-config.js).';
      setMemoryStatus(message + ' Verifica file e struttura.');
      window.alert(message + '\nDettaglio: ' + (err && err.message ? err.message : 'errore sconosciuto'));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.calcolaResa = calcolaResa;
})();
