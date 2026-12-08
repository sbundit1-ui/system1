(() => {
  const CSV_PATH = 'enrollment.csv';
  const BACHELOR_NORMAL_LEVEL = 'ปริญญาตรี หลักสูตรปกติ';

  let allRows = [];
  let yearChartInstance = null;
  let facultyChartInstance = null;

  const els = {
    facultyFilter: document.getElementById('facultyFilter'),
    levelFilter: document.getElementById('levelFilter'),
    resetFilters: document.getElementById('resetFilters'),
    filterStatus: document.getElementById('filterStatus'),
    errorBanner: document.getElementById('errorBanner'),
    kpiTotalStudents: document.getElementById('kpiTotalStudents'),
    kpiTotalSub: document.getElementById('kpiTotalSub'),
    kpi2569Students: document.getElementById('kpi2569Students'),
    kpi2569Sub: document.getElementById('kpi2569Sub'),
    kpiYoYChange: document.getElementById('kpiYoYChange'),
    kpiYoYSub: document.getElementById('kpiYoYSub'),
    kpiBachelorShare: document.getElementById('kpiBachelorShare'),
    kpiBachelorSub: document.getElementById('kpiBachelorSub'),
    yearCanvas: document.getElementById('yearChart'),
    facultyCanvas: document.getElementById('facultyChart')
  };

  function formatNumber(n) {
    return Number(n).toLocaleString('th-TH');
  }

  function formatPercent(n, withSign = false) {
    const fixed = n.toLocaleString('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    if (withSign && n > 0) return `+${fixed}%`;
    return `${fixed}%`;
  }

  function showError(message) {
    els.errorBanner.textContent = message;
    els.errorBanner.hidden = false;
  }

  function populateFilterOptions(rows) {
    const faculties = Array.from(new Set(rows.map((r) => r.faculty).filter(Boolean)));
    const levels = Array.from(new Set(rows.map((r) => r.level).filter(Boolean)));

    faculties.forEach((faculty) => {
      const opt = document.createElement('option');
      opt.value = faculty;
      opt.textContent = faculty;
      els.facultyFilter.appendChild(opt);
    });

    levels.forEach((level) => {
      const opt = document.createElement('option');
      opt.value = level;
      opt.textContent = level;
      els.levelFilter.appendChild(opt);
    });
  }

  function getFilteredRows() {
    const selectedFaculty = els.facultyFilter.value;
    const selectedLevel = els.levelFilter.value;

    return allRows.filter((row) => {
      const matchFaculty = selectedFaculty === 'ALL' || row.faculty === selectedFaculty;
      const matchLevel = selectedLevel === 'ALL' || row.level === selectedLevel;
      return matchFaculty && matchLevel;
    });
  }

  function sumStudents(rows) {
    return rows.reduce((acc, r) => acc + r.students, 0);
  }

  function updateKPIs(filtered) {
    const totalAll = sumStudents(filtered);
    const rows2568 = filtered.filter((r) => r.academic_year === '2568');
    const rows2569 = filtered.filter((r) => r.academic_year === '2569');

    const total2568 = sumStudents(rows2568);
    const total2569 = sumStudents(rows2569);
    const bachelorNormal2569 = sumStudents(
      rows2569.filter((r) => r.level === BACHELOR_NORMAL_LEVEL)
    );

    // 1. ผู้รายงานตัวรวม
    els.kpiTotalStudents.textContent = `${formatNumber(totalAll)} คน`;
    els.kpiTotalSub.textContent = `จาก ${formatNumber(filtered.length)} แถวข้อมูล`;

    // 2. ผู้รายงานตัวปีการศึกษา 2569
    els.kpi2569Students.textContent = `${formatNumber(total2569)} คน`;
    els.kpi2569Sub.textContent =
      totalAll > 0
        ? `คิดเป็น ${formatPercent((total2569 / totalAll) * 100)} ของยอดรวมตามตัวกรอง`
        : 'ไม่มีข้อมูลในเงื่อนไขที่เลือก';

    // 3. ร้อยละการเปลี่ยนแปลงจากปี 2568
    els.kpiYoYChange.classList.remove('is-positive', 'is-negative');
    if (total2568 > 0) {
      const yoyPct = ((total2569 - total2568) / total2568) * 100;
      const diff = total2569 - total2568;
      const diffSign = diff > 0 ? '+' : '';
      els.kpiYoYChange.textContent = formatPercent(yoyPct, true);
      if (yoyPct > 0) els.kpiYoYChange.classList.add('is-positive');
      else if (yoyPct < 0) els.kpiYoYChange.classList.add('is-negative');
      els.kpiYoYSub.textContent = `${diffSign}${formatNumber(diff)} คน (ปี 2568 มี ${formatNumber(total2568)} คน)`;
    } else {
      els.kpiYoYChange.textContent = '–';
      els.kpiYoYSub.textContent = 'ไม่มีข้อมูลปี 2568 สำหรับเปรียบเทียบ';
    }

    // 4. สัดส่วนปริญญาตรีหลักสูตรปกติของปี 2569
    if (total2569 > 0) {
      const share = (bachelorNormal2569 / total2569) * 100;
      els.kpiBachelorShare.textContent = formatPercent(share);
      els.kpiBachelorSub.textContent = `${formatNumber(bachelorNormal2569)} จาก ${formatNumber(total2569)} คน`;
    } else {
      els.kpiBachelorShare.textContent = '–';
      els.kpiBachelorSub.textContent = 'ไม่มีผู้รายงานตัวปี 2569 ในเงื่อนไขที่เลือก';
    }
  }

  function renderYearChart(filtered) {
    const years = Array.from(new Set(allRows.map((r) => r.academic_year))).sort();
    const totals = years.map((yr) =>
      sumStudents(filtered.filter((r) => r.academic_year === yr))
    );
    const labels = years.map((yr) => (yr === '2570' ? `ปี ${yr} (เปิดรับอยู่)` : `ปี ${yr}`));
    const colors = years.map((yr) => {
      if (yr === '2569') return '#6a3fd4';
      if (yr === '2570') return '#f59e0b';
      return '#94a3b8';
    });

    if (yearChartInstance) yearChartInstance.destroy();

    yearChartInstance = new Chart(els.yearCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ผู้รายงานตัว (คน)',
            data: totals,
            backgroundColor: colors,
            borderRadius: 8,
            maxBarThickness: 56
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${formatNumber(ctx.parsed.y)} คน`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12, weight: '600' }
            }
          },
          y: {
            beginAtZero: true,
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12 },
              callback: (val) => formatNumber(val)
            },
            grid: { color: '#eef2f7' }
          }
        }
      }
    });
  }

  function renderFacultyChart(filtered) {
    const facultyTotals = new Map();
    const facultyByYear = new Map();

    filtered.forEach((r) => {
      facultyTotals.set(r.faculty, (facultyTotals.get(r.faculty) || 0) + r.students);
      if (!facultyByYear.has(r.faculty)) facultyByYear.set(r.faculty, {});
      const yrMap = facultyByYear.get(r.faculty);
      yrMap[r.academic_year] = (yrMap[r.academic_year] || 0) + r.students;
    });

    const sorted = Array.from(facultyTotals.entries()).sort((a, b) => b[1] - a[1]);
    const labels = sorted.map(([fac]) => fac);
    const values = sorted.map(([, total]) => total);

    const palette = ['#6a3fd4', '#7c55dc', '#4f46e5', '#0ea5e9', '#10b981', '#8b5cf6'];
    const barColors = labels.map((_, i) => palette[i % palette.length]);

    if (facultyChartInstance) facultyChartInstance.destroy();

    facultyChartInstance = new Chart(els.facultyCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ผู้รายงานตัวรวม (คน)',
            data: values,
            backgroundColor: barColors,
            borderRadius: 8,
            maxBarThickness: 32
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` รวม ${formatNumber(ctx.parsed.x)} คน`,
              afterLabel: (ctx) => {
                const fac = ctx.label;
                const yrMap = facultyByYear.get(fac) || {};
                const years = Object.keys(yrMap).sort();
                return years.map((yr) => `  • ปี ${yr}: ${formatNumber(yrMap[yr])} คน`);
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12 },
              callback: (val) => formatNumber(val)
            },
            grid: { color: '#eef2f7' }
          },
          y: {
            grid: { display: false },
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12, weight: '500' }
            }
          }
        }
      }
    });
  }

  function updateDashboard() {
    const filtered = getFilteredRows();
    els.filterStatus.textContent = `แสดง ${formatNumber(filtered.length)} จาก ${formatNumber(allRows.length)} แถวข้อมูล`;
    updateKPIs(filtered);
    renderYearChart(filtered);
    renderFacultyChart(filtered);
  }

  function bindEvents() {
    els.facultyFilter.addEventListener('change', updateDashboard);
    els.levelFilter.addEventListener('change', updateDashboard);
    els.resetFilters.addEventListener('click', () => {
      els.facultyFilter.value = 'ALL';
      els.levelFilter.value = 'ALL';
      updateDashboard();
    });
  }

  function init() {
    if (typeof Papa === 'undefined' || typeof Chart === 'undefined') {
      showError('ไม่สามารถโหลดไลบรารี PapaParse หรือ Chart.js จาก CDN ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
      return;
    }

    Chart.defaults.font.family = "'Noto Sans Thai', 'Sarabun', 'Tahoma', sans-serif";
    Chart.defaults.color = '#334155';

    Papa.parse(CSV_PATH, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          showError('ไม่พบข้อมูลในไฟล์ enrollment.csv');
          return;
        }

        allRows = results.data
          .map((row) => ({
            academic_year: String(row.academic_year || '').trim(),
            as_of_date: String(row.as_of_date || '').trim(),
            faculty: String(row.faculty || '').trim(),
            level: String(row.level || '').trim(),
            session: String(row.session || '').trim(),
            program: String(row.program || '').trim(),
            students: Number.parseInt(row.students, 10) || 0
          }))
          .filter((row) => row.academic_year !== '' && row.faculty !== '');

        populateFilterOptions(allRows);
        bindEvents();
        updateDashboard();
      },
      error: (err) => {
        showError(`เกิดข้อผิดพลาดในการอ่านไฟล์ enrollment.csv: ${err.message || err}`);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
