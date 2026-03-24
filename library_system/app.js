/* ═══════════════════════════════════════════
   LIBRVM — Application Logic
   ═══════════════════════════════════════════ */

const API = 'api';
let allBooks = [], allMembers = [], allBorrows = [];
let confirmCallback = null;
let currentPage = 'dashboard';

// ── Clock ──
function updateClock() {
  const now = new Date();
  const t = now.toLocaleTimeString('en-US', { hour12: false });
  const d = now.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  document.getElementById('sysTime').textContent = t;
  document.getElementById('sysDate').textContent = d;
}
setInterval(updateClock, 1000);
updateClock();

// ── Navigation ──
function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  const titles = { dashboard:'Dashboard', books:'Books', members:'Members', borrows:'Transactions', overdue:'Overdue Books' };
  document.getElementById('pageTitle').textContent = titles[page] || page;
  const loaders = { dashboard: loadDashboard, books: loadBooks, members: loadMembers, borrows: loadBorrows, overdue: loadOverdue };
  if (loaders[page]) loaders[page]();
  if (window.innerWidth < 900) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ── API Helpers ──
async function apiGet(endpoint) {
  const res = await fetch(`${API}/${endpoint}`);
  return res.json();
}
async function apiPost(endpoint, data) {
  const res = await fetch(`${API}/${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return res.json();
}
async function apiPut(endpoint, data) {
  const res = await fetch(`${API}/${endpoint}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return res.json();
}
async function apiDelete(endpoint) {
  const res = await fetch(`${API}/${endpoint}`, { method: 'DELETE' });
  return res.json();
}

// ── Toast ──
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ── Confirm ──
function showConfirm(title, msg, cb) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMsg').textContent = msg;
  document.getElementById('confirmDialog').classList.add('open');
  confirmCallback = cb;
}
function closeConfirm() {
  document.getElementById('confirmDialog').classList.remove('open');
  confirmCallback = null;
}
document.getElementById('confirmBtn').onclick = () => {
  if (confirmCallback) confirmCallback();
  closeConfirm();
};

// ── Modal ──
function openModal(type, data = null) {
  closeModal();
  document.getElementById('modalOverlay').classList.add('open');
  const modal = document.getElementById(`modal-${type}`);
  modal.classList.add('open');

  if (type === 'book') {
    document.getElementById('bookModalTitle').textContent = data ? 'Edit Book' : 'Add New Book';
    document.getElementById('book-id').value = data?.id || '';
    document.getElementById('book-title').value = data?.title || '';
    document.getElementById('book-author').value = data?.author || '';
    document.getElementById('book-isbn').value = data?.isbn || '';
    document.getElementById('book-genre').value = data?.genre || '';
    document.getElementById('book-publisher').value = data?.publisher || '';
    document.getElementById('book-year').value = data?.year || '';
    document.getElementById('book-copies').value = data?.total_copies || 1;
    document.getElementById('book-color').value = data?.cover_color || '#1a1a2e';
    document.getElementById('book-description').value = data?.description || '';
  }
  if (type === 'member') {
    document.getElementById('memberModalTitle').textContent = data ? 'Edit Member' : 'Add New Member';
    document.getElementById('member-id').value = data?.id || '';
    document.getElementById('member-name').value = data?.name || '';
    document.getElementById('member-email').value = data?.email || '';
    document.getElementById('member-phone').value = data?.phone || '';
    document.getElementById('member-address').value = data?.address || '';
    document.getElementById('member-status').value = data?.status || 'active';
  }
  if (type === 'borrow') {
    const today = new Date().toISOString().split('T')[0];
    const due = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
    document.getElementById('borrow-date').value = today;
    document.getElementById('borrow-due').value = due;
    document.getElementById('borrow-due').min = today;
    populateBorrowSelects();
  }
}
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  document.querySelectorAll('.modal').forEach(m => m.classList.remove('open'));
}

async function populateBorrowSelects() {
  const books = await apiGet('books.php');
  const members = await apiGet('members.php');
  const bookSel = document.getElementById('borrow-book');
  const memSel = document.getElementById('borrow-member');
  bookSel.innerHTML = '<option value="">Choose available book...</option>';
  books.filter(b => b.available_copies > 0).forEach(b => {
    bookSel.innerHTML += `<option value="${b.id}">${b.title} (${b.available_copies} available)</option>`;
  });
  memSel.innerHTML = '<option value="">Choose member...</option>';
  members.filter(m => m.status === 'active').forEach(m => {
    memSel.innerHTML += `<option value="${m.id}">${m.name} — ${m.email}</option>`;
  });
}

// ── DASHBOARD ──
async function loadDashboard() {
  try {
    const stats = await apiGet('stats.php');
    document.getElementById('stat-books').textContent = stats.total_books;
    document.getElementById('stat-copies').textContent = `${stats.total_copies} copies`;
    document.getElementById('stat-members').textContent = stats.active_members;
    document.getElementById('stat-borrows').textContent = stats.active_borrows;
    document.getElementById('stat-overdue').textContent = stats.overdue_books;
    document.getElementById('stat-fines').textContent = `₹${stats.total_fines.toFixed(2)} in fines`;

    // Update nav badge
    if (stats.overdue_books > 0) {
      document.getElementById('nb-overdue').textContent = stats.overdue_books;
      document.getElementById('topBadge').textContent = stats.overdue_books;
    }

    // Activity
    const al = document.getElementById('activityList');
    if (!stats.recent_activity.length) {
      al.innerHTML = '<div class="empty-state"><div class="empty-icon">◎</div>No activity yet</div>';
    } else {
      al.innerHTML = stats.recent_activity.map(a => `
        <div class="activity-item">
          <div class="act-dot ${a.status}"></div>
          <div class="act-info">
            <div class="act-title">${esc(a.book_title)}</div>
            <div class="act-sub">${esc(a.member_name)} · ${a.status}</div>
          </div>
          <div class="act-date">${formatDate(a.borrow_date)}</div>
        </div>`).join('');
    }

    // Genre chart
    const gc = document.getElementById('genreChart');
    const max = stats.genres[0]?.count || 1;
    gc.innerHTML = stats.genres.map(g => `
      <div class="genre-row">
        <div class="genre-name">${esc(g.genre || 'Unknown')}</div>
        <div class="genre-bar-wrap">
          <div class="genre-bar" style="width:${(g.count/max*100).toFixed(1)}%"></div>
        </div>
        <div class="genre-count">${g.count}</div>
      </div>`).join('') || '<div style="padding:16px;color:var(--text-dim)">No data</div>';

    // Popular books
    const pb = document.getElementById('popularBooks');
    pb.innerHTML = stats.popular_books.map(b => `
      <div class="pop-book">
        <div class="pop-cover" style="background:${b.cover_color}">
        </div>
        <div class="pop-title">${esc(b.title)}</div>
        <div class="pop-count">▲ ${b.borrow_count} borrows</div>
      </div>`).join('') || '<div style="padding:16px;color:var(--text-dim)">No data</div>';

  } catch(e) { console.error(e); showToast('Failed to load dashboard', 'error'); }
}

// ── BOOKS ──
async function loadBooks() {
  const grid = document.getElementById('booksGrid');
  grid.innerHTML = '<div class="loading"><div class="spinner"></div>Loading...</div>';
  try {
    allBooks = await apiGet('books.php');
    renderBooks(allBooks);
  } catch(e) { grid.innerHTML = '<div class="empty-state">Failed to load books</div>'; }
}

function renderBooks(books) {
  const grid = document.getElementById('booksGrid');
  if (!books.length) {
    grid.innerHTML = '<div class="empty-state"><div class="empty-icon">◫</div>No books found</div>';
    return;
  }
  grid.innerHTML = books.map(b => {
    const avail = parseInt(b.available_copies);
    const total = parseInt(b.total_copies);
    let cls = avail === 0 ? 'none' : avail < 2 ? 'low' : 'ok';
    let label = avail === 0 ? 'Unavailable' : `${avail}/${total} avail`;
    return `<div class="book-card">
      <div class="book-spine" style="background:${b.cover_color}">
        <span class="book-avail ${cls}">${label}</span>
      </div>
      <div class="book-info">
        <div class="book-title">${esc(b.title)}</div>
        <div class="book-author">${esc(b.author)}</div>
        <div class="book-genre">${esc(b.genre || '—')}</div>
      </div>
      <div class="book-actions">
        <button class="btn-sm" onclick="editBook(${b.id})">Edit</button>
        <button class="btn-sm del" onclick="deleteBook(${b.id}, '${esc(b.title)}')">Del</button>
      </div>
    </div>`;
  }).join('');
}

function filterBooks() {
  const s = document.getElementById('bookSearch').value.toLowerCase();
  const g = document.getElementById('genreFilter').value;
  renderBooks(allBooks.filter(b =>
    (!s || b.title.toLowerCase().includes(s) || b.author.toLowerCase().includes(s) || (b.isbn||'').includes(s)) &&
    (!g || b.genre === g)
  ));
}

async function saveBook(e) {
  e.preventDefault();
  const id = document.getElementById('book-id').value;
  const data = {
    id: id || undefined,
    title: document.getElementById('book-title').value,
    author: document.getElementById('book-author').value,
    isbn: document.getElementById('book-isbn').value,
    genre: document.getElementById('book-genre').value,
    publisher: document.getElementById('book-publisher').value,
    year: document.getElementById('book-year').value,
    total_copies: document.getElementById('book-copies').value,
    cover_color: document.getElementById('book-color').value,
    description: document.getElementById('book-description').value,
  };
  try {
    const res = id ? await apiPut('books.php', data) : await apiPost('books.php', data);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast(id ? 'Book updated!' : 'Book added!');
    closeModal(); loadBooks();
  } catch(e) { showToast('Failed to save book', 'error'); }
}

async function editBook(id) {
  const book = allBooks.find(b => b.id == id);
  if (book) openModal('book', book);
}

function deleteBook(id, title) {
  showConfirm('Delete Book', `Delete "${title}"? This cannot be undone.`, async () => {
    const res = await apiDelete(`books.php?id=${id}`);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast('Book deleted');
    loadBooks();
  });
}

// ── MEMBERS ──
async function loadMembers() {
  const tbody = document.getElementById('membersTable');
  tbody.innerHTML = '<tr><td colspan="7" class="loading"><div class="spinner"></div>Loading...</td></tr>';
  try {
    allMembers = await apiGet('members.php');
    renderMembers(allMembers);
  } catch(e) { tbody.innerHTML = '<tr><td colspan="7" class="empty-state">Failed to load members</td></tr>'; }
}

function renderMembers(members) {
  const tbody = document.getElementById('membersTable');
  if (!members.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><div class="empty-icon">◈</div>No members found</td></tr>';
    return;
  }
  tbody.innerHTML = members.map(m => `
    <tr>
      <td><strong>${esc(m.name)}</strong></td>
      <td style="color:var(--text-mid)">${esc(m.email)}</td>
      <td style="font-family:'Share Tech Mono',monospace;font-size:0.8rem">${esc(m.phone || '—')}</td>
      <td style="color:var(--text-dim);font-size:0.8rem">${formatDate(m.membership_date)}</td>
      <td style="font-family:'Share Tech Mono',monospace">
        ${m.active_borrows > 0 ? `<span style="color:var(--accent2)">${m.active_borrows} active</span>` : '—'}
        ${m.overdue_count > 0 ? ` <span style="color:var(--danger)">${m.overdue_count} overdue</span>` : ''}
      </td>
      <td><span class="badge badge-${m.status}">${m.status}</span></td>
      <td>
        <div style="display:flex;gap:6px">
          <button class="btn-sm" onclick="editMember(${m.id})">Edit</button>
          <button class="btn-sm del" onclick="deleteMember(${m.id}, '${esc(m.name)}')">Del</button>
        </div>
      </td>
    </tr>`).join('');
}

function filterMembers() {
  const s = document.getElementById('memberSearch').value.toLowerCase();
  renderMembers(allMembers.filter(m =>
    m.name.toLowerCase().includes(s) || m.email.toLowerCase().includes(s)
  ));
}

async function saveMember(e) {
  e.preventDefault();
  const id = document.getElementById('member-id').value;
  const data = {
    id: id || undefined,
    name: document.getElementById('member-name').value,
    email: document.getElementById('member-email').value,
    phone: document.getElementById('member-phone').value,
    address: document.getElementById('member-address').value,
    status: document.getElementById('member-status').value,
  };
  try {
    const res = id ? await apiPut('members.php', data) : await apiPost('members.php', data);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast(id ? 'Member updated!' : 'Member added!');
    closeModal(); loadMembers();
  } catch(e) { showToast('Failed to save member', 'error'); }
}

function editMember(id) {
  const member = allMembers.find(m => m.id == id);
  if (member) openModal('member', member);
}

function deleteMember(id, name) {
  showConfirm('Delete Member', `Delete "${name}"? This cannot be undone.`, async () => {
    const res = await apiDelete(`members.php?id=${id}`);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast('Member deleted');
    loadMembers();
  });
}

// ── BORROWS ──
async function loadBorrows() {
  const tbody = document.getElementById('borrowsTable');
  tbody.innerHTML = '<tr><td colspan="8" class="loading"><div class="spinner"></div>Loading...</td></tr>';
  try {
    allBorrows = await apiGet('borrows.php');
    renderBorrows(allBorrows);
  } catch(e) { tbody.innerHTML = '<tr><td colspan="8">Failed</td></tr>'; }
}

function renderBorrows(borrows) {
  const tbody = document.getElementById('borrowsTable');
  if (!borrows.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No transactions found</td></tr>';
    return;
  }
  tbody.innerHTML = borrows.map(b => `
    <tr>
      <td>
        <div class="book-cell">
          <div class="book-mini" style="background:${b.cover_color}"></div>
          <div>
            <div style="font-weight:600">${esc(b.book_title)}</div>
            <div style="font-size:0.75rem;color:var(--text-dim)">${esc(b.author)}</div>
          </div>
        </div>
      </td>
      <td>
        <div>${esc(b.member_name)}</div>
        <div style="font-size:0.75rem;color:var(--text-dim)">${esc(b.member_email)}</div>
      </td>
      <td style="font-size:0.8rem;color:var(--text-dim)">${formatDate(b.borrow_date)}</td>
      <td style="font-size:0.8rem">${formatDate(b.due_date)}</td>
      <td style="font-size:0.8rem;color:var(--text-dim)">${b.return_date ? formatDate(b.return_date) : '—'}</td>
      <td><span class="badge badge-${b.status}">${b.status}</span></td>
      <td class="fine-cell ${b.fine > 0 ? '' : 'no-fine'}">${b.fine > 0 ? '₹'+parseFloat(b.fine).toFixed(2) : '—'}</td>
      <td>
        ${b.status !== 'returned' ? `<button class="btn-sm ret" onclick="returnBook(${b.id})">Return</button>` : '<span style="color:var(--text-dim);font-size:0.8rem">Done</span>'}
      </td>
    </tr>`).join('');
}

function filterBorrows() {
  const s = document.getElementById('borrowSearch').value.toLowerCase();
  const st = document.getElementById('borrowStatus').value;
  renderBorrows(allBorrows.filter(b =>
    (!s || b.book_title.toLowerCase().includes(s) || b.member_name.toLowerCase().includes(s)) &&
    (!st || b.status === st)
  ));
}

async function saveBorrow(e) {
  e.preventDefault();
  const data = {
    book_id: document.getElementById('borrow-book').value,
    member_id: document.getElementById('borrow-member').value,
    due_date: document.getElementById('borrow-due').value,
  };
  try {
    const res = await apiPost('borrows.php', data);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast('Book issued successfully!');
    closeModal(); loadBorrows();
    if (currentPage === 'dashboard') loadDashboard();
  } catch(e) { showToast('Failed to issue book', 'error'); }
}

function returnBook(id) {
  showConfirm('Return Book', 'Mark this book as returned? Any applicable fine will be calculated.', async () => {
    const res = await apiPut('borrows.php', { id });
    if (res.error) { showToast(res.error, 'error'); return; }
    if (res.fine > 0) {
      showToast(`Book returned. Fine: ₹${res.fine.toFixed(2)}`, 'error');
    } else {
      showToast('Book returned successfully!');
    }
    loadBorrows();
    if (currentPage === 'overdue') loadOverdue();
  });
}

// ── OVERDUE ──
async function loadOverdue() {
  const tbody = document.getElementById('overdueTable');
  tbody.innerHTML = '<tr><td colspan="7" class="loading"><div class="spinner"></div>Loading...</td></tr>';
  try {
    const borrows = await apiGet('borrows.php?status=overdue');
    document.getElementById('overdueCount').textContent = borrows.length;
    document.getElementById('topBadge').textContent = borrows.length;
    if (borrows.length > 0) {
      document.getElementById('nb-overdue').textContent = borrows.length;
    } else {
      document.getElementById('nb-overdue').textContent = '';
    }

    if (!borrows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><div class="empty-icon">✓</div>No overdue books!</td></tr>';
      return;
    }
    tbody.innerHTML = borrows.map(b => `
      <tr>
        <td>
          <div class="book-cell">
            <div class="book-mini" style="background:${b.cover_color}"></div>
            <strong>${esc(b.book_title)}</strong>
          </div>
        </td>
        <td>${esc(b.member_name)}</td>
        <td style="font-size:0.8rem;color:var(--text-dim)">${esc(b.member_email)}</td>
        <td style="color:var(--danger)">${formatDate(b.due_date)}</td>
        <td>
          <span style="color:var(--danger);font-family:'Share Tech Mono',monospace;font-weight:bold">
            ${b.days_overdue} days
          </span>
        </td>
        <td class="fine-cell">₹${(b.days_overdue * 1).toFixed(2)}</td>
        <td><button class="btn-sm ret" onclick="returnBook(${b.id})">Return</button></td>
      </tr>`).join('');
  } catch(e) { tbody.innerHTML = '<tr><td colspan="7">Failed to load</td></tr>'; }
}

// ── GLOBAL SEARCH ──
function globalSearchHandler(q) {
  if (!q) return;
  q = q.toLowerCase();
  if (currentPage === 'books') {
    document.getElementById('bookSearch').value = q;
    filterBooks();
  } else if (currentPage === 'members') {
    document.getElementById('memberSearch').value = q;
    filterMembers();
  } else if (currentPage === 'borrows') {
    document.getElementById('borrowSearch').value = q;
    filterBorrows();
  }
}

// ── Helpers ──
function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Init ──
loadDashboard();

