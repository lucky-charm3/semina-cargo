import { state } from './state.js';
import { post, del, get } from './api.js';
import { showToast, escStr } from './utils.js';

export function renderUsers(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (state.role !== 'Admin') {
        container.innerHTML = `<div style="padding:20px; text-align:center; color:#666;">⛔ Access Denied. Admin only.</div>`;
        return;
    }

    container.innerHTML = `
        <h3>User Management</h3>
        <div class="card" style="margin-bottom:20px; background:#f9fbfd;">
            <h4>Create New User</h4>
            <div class="row">
                <input id="u_name" placeholder="Username" style="width:150px">
                <input id="u_pass" placeholder="Password" style="width:150px">
                <select id="u_role">
                    <option>Manager</option>
                    <option>Accountant</option>
                    <option>Cashier</option>
                    <option>CEO</option>
                    <option>Customer</option>
                </select>
                <button class="btn" id="btnCreateUser">Create</button>
            </div>
        </div>

        <div class="card">
            <table style="width:100%; border-collapse:collapse;">
                <thead>
                    <tr style="background:#eee; text-align:left;">
                        <th style="padding:10px;">User</th>
                        <th style="padding:10px;">Role</th>
                        <th style="padding:10px;">Action</th>
                    </tr>
                </thead>
                <tbody id="userTableBody">
                    <tr><td colspan="3" style="padding:20px;">Loading users...</td></tr>
                </tbody>
            </table>
        </div>
    `;

    document.getElementById('btnCreateUser').addEventListener('click', createUser);
    fetchAndRenderUsers();
}

async function fetchAndRenderUsers() {
    const tbody = document.getElementById('userTableBody');
    try {
        const users = await get('/auth'); // Assuming GET /auth returns list for admins
        tbody.innerHTML = '';
        
        users.forEach(u => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="padding:10px; border-bottom:1px solid #eee;">${escStr(u.username)}</td>
                <td style="padding:10px; border-bottom:1px solid #eee;"><span class="muted-pill">${escStr(u.role)}</span></td>
                <td style="padding:10px; border-bottom:1px solid #eee;">
                    ${u.username === 'admin' ? '' : '<button class="danger small btn-del">Delete</button>'}
                </td>
            `;
            const btn = tr.querySelector('.btn-del');
            if(btn) btn.onclick = () => deleteUser(u.username);
            tbody.appendChild(tr);
        });
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="3" style="color:red; padding:10px;">Error loading users: ${e.message}</td></tr>`;
    }
}

async function createUser() {
    const u = document.getElementById('u_name').value.trim();
    const p = document.getElementById('u_pass').value;
    const r = document.getElementById('u_role').value;

    if (!u || !p) return showToast('Please fill all fields', 'error');

    try {
        await post('/auth/create', { username: u, password: p, role: r });
        showToast(`User ${u} created`, 'success');
        document.getElementById('u_name').value = '';
        document.getElementById('u_pass').value = '';
        fetchAndRenderUsers();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

async function deleteUser(username) {
    if (!confirm(`Are you sure you want to delete ${username}? This cannot be undone.`)) return;
    try {
        await del(`/auth/${username}`);
        showToast('User deleted', 'success');
        fetchAndRenderUsers();
    } catch (e) {
        showToast(e.message, 'error');
    }
}