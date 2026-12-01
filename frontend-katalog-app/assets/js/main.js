import {
  fetchResource as fetchPpkl,
  createResource as createPpkl,
  updateResource as updatePpkl,
  deleteResource as deletePpkl,
  sendActivityLog as logPpkl
} from './api_service_ppkl.js';

import {
  fetchResource as fetchAnalisis,
  createResource as createAnalisis,
  updateResource as updateAnalisis,
  deleteResource as deleteAnalisis
} from './api_service_analisisdata.js';

import {
  fetchResource as fetchAdm,
  createResource as createAdm,
  updateResource as updateAdm,
  deleteResource as deleteAdm
} from './api_service_administrasi.js';

// Normalisasi respons JSON Envelope dari backend AgriManage (baik paginated maupun array list)
const normalizeEnvelope = (envelope, listKey, state) => {
  const rawList = Array.isArray(envelope.data)
    ? envelope.data
    : (envelope.data?.[listKey] || []);

  if (envelope.pagination) {
    return { items: rawList, meta: envelope.pagination };
  }

  // Fallback filter & pagination jika endpoint backend masih mengembalikan seluruh list
  const filtered = state.search
    ? rawList.filter((row) =>
        JSON.stringify(row).toLowerCase().includes(state.search.toLowerCase())
      )
    : rawList;

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / state.perPage));
  if (state.page > totalPages) state.page = totalPages;

  const start = (state.page - 1) * state.perPage;
  const sliced = filtered.slice(start, start + state.perPage);

  return {
    items: sliced,
    meta: {
      current_page: state.page,
      per_page: state.perPage,
      total_items: totalItems,
      total_pages: totalPages
    }
  };
};

const renderPaginationControls = (meta, infoEl, prevBtn, nextBtn) => {
  infoEl.textContent = `Halaman ${meta.current_page} dari ${meta.total_pages} (Total: ${meta.total_items} item)`;
  prevBtn.disabled = meta.current_page <= 1;
  nextBtn.disabled = meta.current_page >= meta.total_pages;
};

// ==========================================
// 1. HALAMAN USER BIASA (READ-ONLY)
// ==========================================
const userState = { page: 1, perPage: 5, search: '', endpoint: 'lahans' };

const getUserFetcher = (endpoint) => {
  if (endpoint === 'lahans') return fetchPpkl;
  if (endpoint === 'tanamans') return fetchAnalisis;
  return fetchAdm;
};

const loadUserCatalog = () => {
  const thead = document.getElementById('user-thead');
  const tbody = document.getElementById('user-tbody');
  const fetcher = getUserFetcher(userState.endpoint);

  fetcher(userState.endpoint, userState)
    .then((envelope) => {
      const { items, meta } = normalizeEnvelope(envelope, userState.endpoint, userState);

      if (userState.endpoint === 'lahans') {
        thead.innerHTML = '<tr><th>ID</th><th>Nama Lahan</th><th>Lokasi</th><th>Luas / Keterangan</th></tr>';
        tbody.innerHTML = items.length
          ? items.map((i) => `<tr><td>#${i.id}</td><td>${i.name ?? i.nama_lahan ?? '-'}</td><td>${i.location ?? i.lokasi ?? '-'}</td><td>${i.desc ?? i.luas_lahan ?? i.luas ?? '-'}</td></tr>`).join('')
          : '<tr><td colspan="4">Tidak ada data lahan.</td></tr>';
      } else if (userState.endpoint === 'tanamans') {
        thead.innerHTML = '<tr><th>ID</th><th>ID Lahan</th><th>Nama Tanaman</th><th>Status Pertumbuhan</th></tr>';
        tbody.innerHTML = items.length
          ? items.map((i) => `<tr><td>#${i.id}</td><td><span class="badge">Lahan #${i.lahan_id ?? '-'}</span></td><td>${i.nama_tanaman || '-'}</td><td>${i.status_pertumbuhan || '-'}</td></tr>`).join('')
          : '<tr><td colspan="4">Tidak ada data tanaman.</td></tr>';
      } else {
        thead.innerHTML = '<tr><th>ID</th><th>Nama Pengelola</th><th>Kontak</th><th>Keterangan</th></tr>';
        tbody.innerHTML = items.length
          ? items.map((i) => `<tr><td>#${i.id}</td><td>${i.nama_pengelola || i.nama || '-'}</td><td>${i.kontak || '-'}</td><td>${i.jabatan || i.keterangan || '-'}</td></tr>`).join('')
          : '<tr><td colspan="4">Tidak ada data administrasi.</td></tr>';
      }

      renderPaginationControls(
        meta,
        document.getElementById('user-page-info'),
        document.getElementById('user-btn-prev'),
        document.getElementById('user-btn-next')
      );
    })
    .catch((err) => {
      tbody.innerHTML = `<tr><td colspan="4" style="color:red;">Gagal terhubung ke API: ${err.message}</td></tr>`;
    });
};

document.getElementById('user-btn-search').addEventListener('click', () => {
  userState.endpoint = document.getElementById('user-modul').value;
  userState.search = document.getElementById('user-search').value;
  userState.page = 1;
  loadUserCatalog();
});

document.getElementById('user-btn-reset').addEventListener('click', () => {
  document.getElementById('user-search').value = '';
  userState.search = '';
  userState.page = 1;
  loadUserCatalog();
});

document.getElementById('user-btn-prev').addEventListener('click', () => {
  if (userState.page > 1) { userState.page--; loadUserCatalog(); }
});
document.getElementById('user-btn-next').addEventListener('click', () => {
  userState.page++; loadUserCatalog();
});

// ==========================================
// 2. ADMIN PPKL (/api/v1/lahans)
// ==========================================
const ppklState = { page: 1, perPage: 5, search: '' };
const tbodyPpkl = document.getElementById('tbody-ppkl');
const feedbackPpkl = document.getElementById('feedback-ppkl');

const loadPpkl = () => {
  fetchPpkl('lahans', ppklState)
    .then((envelope) => {
      const { items, meta } = normalizeEnvelope(envelope, 'lahans', ppklState);
      tbodyPpkl.innerHTML = items.length
        ? items.map((item) => {
            const namaLahan = item.name ?? item.nama_lahan ?? '-';
            const lokasiLahan = item.location ?? item.lokasi ?? '-';
            const ketLahan = item.desc ?? item.luas_lahan ?? item.luas ?? '-';
            return `
              <tr>
                <td>#${item.id}</td>
                <td>${namaLahan}</td>
                <td>${lokasiLahan}</td>
                <td>${ketLahan}</td>
                <td>
                  <button type="button" class="btn-warn" data-act="edit" data-id="${item.id}" data-nama="${namaLahan}" data-lokasi="${lokasiLahan}">Edit Lokasi</button>
                  <button type="button" class="btn-del" data-act="delete" data-id="${item.id}">Hapus</button>
                </td>
              </tr>
            `;
          }).join('')
        : '<tr><td colspan="5">Belum ada data lahan PPKL.</td></tr>';

      renderPaginationControls(
        meta,
        document.getElementById('info-ppkl'),
        document.getElementById('prev-ppkl'),
        document.getElementById('next-ppkl')
      );
    })
    .catch((err) => {
      tbodyPpkl.innerHTML = `<tr><td colspan="5" style="color:red;">Error: ${err.message}</td></tr>`;
    });
};

document.getElementById('form-ppkl').addEventListener('submit', (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('ppkl-nama').value.trim(),
    location: document.getElementById('ppkl-lokasi').value.trim(),
    desc: String(document.getElementById('ppkl-luas').value).trim()
  };

  createPpkl('lahans', payload)
    .then((res) => {
      feedbackPpkl.style.color = '#15803d';
      feedbackPpkl.textContent = `✔ ${res.message}`;
      e.target.reset();
      ppklState.page = 1;
      loadPpkl();
      return logPpkl('CREATE_LAHAN', { module: 'PPKL', ...payload });
    })
    .catch((err) => {
      feedbackPpkl.style.color = '#dc2626';
      feedbackPpkl.textContent = `✖ ${err.message}`;
    });
});

tbodyPpkl.addEventListener('click', (e) => {
  const act = e.target.getAttribute('data-act');
  const id = e.target.getAttribute('data-id');
  if (!act || !id) return;

  if (act === 'edit') {
    const lokasiBaru = prompt('Masukkan lokasi baru:', e.target.getAttribute('data-lokasi'));
    if (lokasiBaru && lokasiBaru.trim()) {
      updatePpkl('lahans', id, {
        name: e.target.getAttribute('data-nama'),
        location: lokasiBaru.trim()
      })
        .then(() => {
          loadPpkl();
          return logPpkl('UPDATE_LAHAN', { module: 'PPKL', lahan_id: Number(id), location: lokasiBaru.trim() });
        })
        .catch((err) => alert(err.message));
    }
  } else if (act === 'delete' && confirm(`Hapus lahan ID #${id}?`)) {
    deletePpkl('lahans', id)
      .then(() => {
        loadPpkl();
        return logPpkl('DELETE_LAHAN', { module: 'PPKL', lahan_id: Number(id) });
      })
      .catch((err) => alert(err.message));
  }
});

document.getElementById('btn-search-ppkl').addEventListener('click', () => {
  ppklState.search = document.getElementById('search-ppkl').value;
  ppklState.page = 1;
  loadPpkl();
});
document.getElementById('prev-ppkl').addEventListener('click', () => { if (ppklState.page > 1) { ppklState.page--; loadPpkl(); } });
document.getElementById('next-ppkl').addEventListener('click', () => { ppklState.page++; loadPpkl(); });

// ==========================================
// 3. ADMIN ANALISIS DATA (/api/v1/analisisdata)
// ==========================================
const analisisState = { page: 1, perPage: 5, search: '' };
const tbodyAnalisis = document.getElementById('tbody-analisis');
const feedbackAnalisis = document.getElementById('feedback-analisis');

const populateLahanDropdown = () => {
  const selectEl = document.getElementById('analisis-lahan-id');
  fetchPpkl('lahans', { page: 1, perPage: 100 })
    .then((envelope) => {
      const lahans = Array.isArray(envelope.data) ? envelope.data : (envelope.data?.lahans || []);
      selectEl.innerHTML = '<option value="">-- Pilih Lahan (Relasi 1:N) --</option>' +
        lahans.map((l) => `<option value="${l.id}">#${l.id} - ${l.name ?? l.nama_lahan} (${l.location ?? l.lokasi})</option>`).join('');
    })
    .catch(() => {});
};

const loadAnalisis = () => {
  populateLahanDropdown();
  fetchAnalisis('tanamans', analisisState)
    .then((envelope) => {
      const { items, meta } = normalizeEnvelope(envelope, 'tanamans', analisisState);
      tbodyAnalisis.innerHTML = items.length
        ? items.map((item) => `
            <tr>
              <td>#${item.id}</td>
              <td><span class="badge">Lahan #${item.lahan_id}</span></td>
              <td>${item.nama_tanaman}</td>
              <td>${item.status_pertumbuhan}</td>
              <td>
                <button type="button" class="btn-warn" data-act="status" data-id="${item.id}" data-nama="${item.nama_tanaman}" data-lahan="${item.lahan_id}" data-status="${item.status_pertumbuhan}">Ubah Status</button>
                <button type="button" class="btn-del" data-act="delete" data-id="${item.id}">Hapus</button>
              </td>
            </tr>
          `).join('')
        : '<tr><td colspan="5">Belum ada data tanaman.</td></tr>';

      renderPaginationControls(
        meta,
        document.getElementById('info-analisis'),
        document.getElementById('prev-analisis'),
        document.getElementById('next-analisis')
      );
    })
    .catch((err) => {
      tbodyAnalisis.innerHTML = `<tr><td colspan="5" style="color:red;">Error: ${err.message}</td></tr>`;
    });
};

document.getElementById('form-analisis').addEventListener('submit', (e) => {
  e.preventDefault();
  const payload = {
    lahan_id: Number(document.getElementById('analisis-lahan-id').value),
    nama_tanaman: document.getElementById('analisis-nama').value.trim(),
    status_pertumbuhan: document.getElementById('analisis-status').value
  };

  createAnalisis('tanamans', payload)
    .then((res) => {
      feedbackAnalisis.style.color = '#15803d';
      feedbackAnalisis.textContent = `✔ ${res.message}`;
      e.target.reset();
      analisisState.page = 1;
      loadAnalisis();
      return logPpkl('CREATE_TANAMAN', { module: 'Analisis Data', ...payload });
    })
    .catch((err) => {
      feedbackAnalisis.style.color = '#dc2626';
      feedbackAnalisis.textContent = `✖ ${err.message}`;
    });
});

tbodyAnalisis.addEventListener('click', (e) => {
  const act = e.target.getAttribute('data-act');
  const id = e.target.getAttribute('data-id');
  if (!act || !id) return;

  if (act === 'status') {
    const cur = e.target.getAttribute('data-status');
    const next = cur === 'Sehat' ? 'Siap Panen' : 'Sehat';
    updateAnalisis('tanamans', id, {
      lahan_id: Number(e.target.getAttribute('data-lahan')),
      nama_tanaman: e.target.getAttribute('data-nama'),
      status_pertumbuhan: next
    })
      .then(() => {
        loadAnalisis();
        return logPpkl('UPDATE_TANAMAN', { module: 'Analisis Data', tanaman_id: Number(id), status_pertumbuhan: next });
      })
      .catch((err) => alert(err.message));
  } else if (act === 'delete' && confirm(`Hapus tanaman ID #${id}?`)) {
    deleteAnalisis('tanamans', id)
      .then(() => {
        loadAnalisis();
        return logPpkl('DELETE_TANAMAN', { module: 'Analisis Data', tanaman_id: Number(id) });
      })
      .catch((err) => alert(err.message));
  }
});

document.getElementById('btn-search-analisis').addEventListener('click', () => {
  analisisState.search = document.getElementById('search-analisis').value;
  analisisState.page = 1;
  loadAnalisis();
});
document.getElementById('prev-analisis').addEventListener('click', () => { if (analisisState.page > 1) { analisisState.page--; loadAnalisis(); } });
document.getElementById('next-analisis').addEventListener('click', () => { analisisState.page++; loadAnalisis(); });

// ==========================================
// 4. ADMIN ADMINISTRASI (/api/v1/administrasi)
// ==========================================
const admState = { page: 1, perPage: 5, search: '' };
const tbodyAdm = document.getElementById('tbody-adm');
const feedbackAdm = document.getElementById('feedback-adm');

const loadAdm = () => {
  fetchAdm('administrasi', admState)
    .then((envelope) => {
      const { items, meta } = normalizeEnvelope(envelope, 'administrasi', admState);
      tbodyAdm.innerHTML = items.length
        ? items.map((item) => `
            <tr>
              <td>#${item.id}</td>
              <td>${item.nama_pengelola || item.nama || '-'}</td>
              <td>${item.kontak || '-'}</td>
              <td>${item.jabatan || item.keterangan || '-'}</td>
              <td>
                <button type="button" class="btn-warn" data-act="edit" data-id="${item.id}" data-nama="${item.nama_pengelola || item.nama}" data-kontak="${item.kontak}">Edit Kontak</button>
                <button type="button" class="btn-del" data-act="delete" data-id="${item.id}">Hapus</button>
              </td>
            </tr>
          `).join('')
        : '<tr><td colspan="5">Belum ada data administrasi.</td></tr>';

      renderPaginationControls(
        meta,
        document.getElementById('info-adm'),
        document.getElementById('prev-adm'),
        document.getElementById('next-adm')
      );
    })
    .catch((err) => {
      tbodyAdm.innerHTML = `<tr><td colspan="5" style="color:red;">Error: ${err.message}</td></tr>`;
    });
};

document.getElementById('form-adm').addEventListener('submit', (e) => {
  e.preventDefault();
  const payload = {
    nama_pengelola: document.getElementById('adm-nama').value.trim(),
    kontak: document.getElementById('adm-kontak').value.trim()
  };

  createAdm('administrasi', payload)
    .then((res) => {
      feedbackAdm.style.color = '#15803d';
      feedbackAdm.textContent = `✔ ${res.message}`;
      e.target.reset();
      admState.page = 1;
      loadAdm();
      return logPpkl('CREATE_ADMINISTRASI', { module: 'Administrasi', ...payload });
    })
    .catch((err) => {
      feedbackAdm.style.color = '#dc2626';
      feedbackAdm.textContent = `✖ ${err.message}`;
    });
});

tbodyAdm.addEventListener('click', (e) => {
  const act = e.target.getAttribute('data-act');
  const id = e.target.getAttribute('data-id');
  if (!act || !id) return;

  if (act === 'edit') {
    const kontakBaru = prompt('Masukkan nomor kontak baru:', e.target.getAttribute('data-kontak'));
    if (kontakBaru && kontakBaru.trim()) {
      updateAdm('administrasi', id, {
        nama_pengelola: e.target.getAttribute('data-nama'),
        kontak: kontakBaru.trim()
      })
        .then(() => {
          loadAdm();
          return logPpkl('UPDATE_ADMINISTRASI', { module: 'Administrasi', admin_id: Number(id), kontak: kontakBaru.trim() });
        })
        .catch((err) => alert(err.message));
    }
  } else if (act === 'delete' && confirm(`Hapus data administrasi ID #${id}?`)) {
    deleteAdm('administrasi', id)
      .then(() => {
        loadAdm();
        return logPpkl('DELETE_ADMINISTRASI', { module: 'Administrasi', admin_id: Number(id) });
      })
      .catch((err) => alert(err.message));
  }
});

document.getElementById('btn-search-adm').addEventListener('click', () => {
  admState.search = document.getElementById('search-adm').value;
  admState.page = 1;
  loadAdm();
});
document.getElementById('prev-adm').addEventListener('click', () => { if (admState.page > 1) { admState.page--; loadAdm(); } });
document.getElementById('next-adm').addEventListener('click', () => { admState.page++; loadAdm(); });

// ==========================================
// 5. NAVIGASI TAB & MUAT AWAL
// ==========================================
const loaders = {
  'view-user': loadUserCatalog,
  'view-ppkl': loadPpkl,
  'view-analisis': loadAnalisis,
  'view-administrasi': loadAdm
};

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-target');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.view-section').forEach((s) => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(target).classList.add('active');
    if (loaders[target]) loaders[target]();
  });
});

document.addEventListener('DOMContentLoaded', loadUserCatalog);