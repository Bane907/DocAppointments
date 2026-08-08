(function () {
    const API_URL = '/api/queue';
    let queueState = [];
    let activeFilter = 'all';
    let searchTerm = '';

    // DOM Elements
    const dateLine = document.getElementById('dateLine');
    const dayStats = document.getElementById('dayStats');
    const addForm = document.getElementById('addForm');
    const nameInput = document.getElementById('patientName');
    const phoneInput = document.getElementById('patientPhone');
    const noteInput = document.getElementById('patientNote');
    const lastTokenNum = document.getElementById('lastTokenNum');
    const lastTokenName = document.getElementById('lastTokenName');
    const lastTokenTime = document.getElementById('lastTokenTime');
    const queueList = document.getElementById('queueList');
    const emptyState = document.getElementById('emptyState');
    const searchBox = document.getElementById('searchBox');
    const tabs = document.getElementById('tabs');
    const refreshBtn = document.getElementById('refreshBtn');
    const deleteAllBtn = document.getElementById('deleteAllBtn');
    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalText = document.getElementById('modalText');
    const modalCancel = document.getElementById('modalCancel');
    const modalConfirm = document.getElementById('modalConfirm');
    const toastEl = document.getElementById('toast');

    // ---------- Helpers ----------
    function fmtDate() {
        return new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
    function fmtTime(ts) {
        return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
    }
    function toast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastEl._t);
        toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
    }
    function confirmAction(message, onConfirm) {
        modalText.textContent = message;
        modalBackdrop.classList.add('open');
        const cleanup = () => {
            modalBackdrop.classList.remove('open');
            modalConfirm.removeEventListener('click', onOk);
            modalCancel.removeEventListener('click', onCancel);
        };
        const onOk = () => { cleanup(); onConfirm(); };
        const onCancel = () => cleanup();
        modalConfirm.addEventListener('click', onOk);
        modalCancel.addEventListener('click', onCancel);
    }
    function statusLabel(s) {
        return { waiting: 'Waiting', progress: 'In room', done: 'Done', cancelled: 'Cancelled' }[s] || s;
    }

    // ---------- API Calls ----------
    async function fetchQueue() {
        try {
            const res = await fetch(API_URL);
            if (!res.ok) throw new Error('API Error');
            queueState = await res.json();
            render();
        } catch (err) {
            toast('Failed to load queue from .NET server');
        }
    }

    async function addPatient(name, phone, note) {
        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, phone, note })
            });
            if (!res.ok) throw new Error('Failed to save');
            const created = await res.json();
            addForm.reset();
            nameInput.focus();
            toast(`Token #${created.token} generated for ${created.name}`);
            await fetchQueue();
        } catch (err) {
            toast('Error saving patient data');
        }
    }

    async function setStatus(id, status) {
        try {
            const res = await fetch(`${API_URL}/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            if (res.ok) await fetchQueue();
        } catch (err) {
            toast('Failed to update status');
        }
    }

    async function deleteEntry(id) {
        try {
            const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
            if (res.ok) {
                toast('Entry deleted');
                await fetchQueue();
            }
        } catch (err) {
            toast('Failed to delete entry');
        }
    }

    async function deleteAllEntries() {
        try {
            const res = await fetch(API_URL, { method: 'DELETE' });
            if (res.ok) {
                toast('All entries cleared');
                await fetchQueue();
            } else {
                toast('Failed to delete all entries');
            }
        } catch (err) {
            toast('Failed to delete all entries');
        }
    }

    // ---------- Render UI ----------
    function render() {
        dateLine.textContent = fmtDate();

        const waiting = queueState.filter(q => q.status === 'waiting').length;
        const progress = queueState.filter(q => q.status === 'progress').length;
        const done = queueState.filter(q => q.status === 'done').length;

        dayStats.innerHTML = `
      <div class="stat-pill waiting"><b>${waiting}</b><span>Waiting</span></div>
      <div class="stat-pill progress"><b>${progress}</b><span>In room</span></div>
      <div class="stat-pill done"><b>${done}</b><span>Done</span></div>
      <div class="stat-pill"><b>${queueState.length}</b><span>Total</span></div>
    `;

        // Queue comes sorted DESC from C# backend
        const last = queueState[0];
        if (last) {
            lastTokenNum.textContent = '#' + last.token;
            lastTokenName.textContent = last.name;
            lastTokenTime.textContent = 'Issued at ' + fmtTime(last.addedAt);
        } else {
            lastTokenNum.textContent = '—';
            lastTokenName.textContent = 'Waiting for the first patient';
            lastTokenTime.textContent = '';
        }

        let items = queueState.slice();
        if (activeFilter !== 'all') {
            items = items.filter(q => q.status === activeFilter);
        }
        if (searchTerm.trim()) {
            const t = searchTerm.trim().toLowerCase();
            items = items.filter(q => q.name.toLowerCase().includes(t) || String(q.token).includes(t));
        }

        queueList.innerHTML = '';
        emptyState.style.display = items.length ? 'none' : 'block';
        emptyState.textContent = queueState.length === 0
            ? 'No patients yet today. Add the first one on the left.'
            : 'No tokens match this filter or search.';

        items.forEach(q => {
            const li = document.createElement('li');
            li.className = 'queue-item';

            let actions = '';
            if (q.status === 'waiting') {
                actions = `
          <button class="btn btn-small btn-primary" data-action="progress" data-id="${q.id}">Call in</button>
          <button class="btn btn-small btn-ghost" data-action="cancelled" data-id="${q.id}">Cancel</button>`;
            } else if (q.status === 'progress') {
                actions = `
          <button class="btn btn-small btn-primary" data-action="done" data-id="${q.id}">Mark done</button>
          <button class="btn btn-small btn-ghost" data-action="waiting" data-id="${q.id}">Back to waiting</button>`;
            } else if (q.status === 'done' || q.status === 'cancelled') {
                actions = `
          <button class="btn btn-small btn-ghost" data-action="waiting" data-id="${q.id}">Reopen</button>
          <button class="btn btn-small btn-ghost" data-action="delete" data-id="${q.id}">Delete</button>`;
            }

            li.innerHTML = `
        <div class="qi-token">#${q.token}</div>
        <div class="qi-main">
          <div class="qi-name">${escapeHtml(q.name)}</div>
          <div class="qi-meta">
            <span class="badge ${q.status}">${statusLabel(q.status)}</span>
            <span>${fmtTime(q.addedAt)}</span>
            ${q.phone ? `<span>${escapeHtml(q.phone)}</span>` : ''}
            ${q.note ? `<span>${escapeHtml(q.note)}</span>` : ''}
          </div>
        </div>
        <div class="qi-actions">${actions}</div>
      `;
            queueList.appendChild(li);
        });
    }

    // ---------- Event Listeners ----------
    addForm.addEventListener('submit', e => {
        e.preventDefault();
        if (!nameInput.value.trim()) return;
        addPatient(nameInput.value, phoneInput.value, noteInput.value);
    });

    queueList.addEventListener('click', e => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        const entry = queueState.find(q => q.id === id);
        if (!entry) return;

        if (action === 'cancelled') {
            confirmAction(`Cancel token #${entry.token} for ${entry.name}?`, () => setStatus(id, 'cancelled'));
        } else if (action === 'delete') {
            confirmAction(`Permanently delete token #${entry.token} for ${entry.name}?`, () => deleteEntry(id));
        } else {
            setStatus(id, action);
        }
    });

    tabs.addEventListener('click', e => {
        const btn = e.target.closest('button[data-filter]');
        if (!btn) return;
        activeFilter = btn.dataset.filter;
        [...tabs.children].forEach(c => c.classList.toggle('active', c === btn));
        render();
    });

    searchBox.addEventListener('input', e => {
        searchTerm = e.target.value;
        render();
    });

    refreshBtn.addEventListener('click', fetchQueue);

    deleteAllBtn.addEventListener('click', () => {
        if (queueState.length === 0) {
            toast('Queue is already empty');
            return;
        }
        confirmAction('Are you sure you want to PERMANENTLY delete ALL tokens in the queue?', deleteAllEntries);
    });

    // Initial load
    fetchQueue();
})();