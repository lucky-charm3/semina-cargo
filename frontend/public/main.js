import { post, get } from './api.js';
import { state, updateState } from './state.js';
import { ROLES } from './config.js';

import { renderAccounting } from './accounting.js';
import { renderDashboard } from './dashboard.js';
import { renderShipments } from './shipments.js';
import { renderFinance } from './finance.js';
import { renderUsers } from './users.js';

async function init() {
    const session = localStorage.getItem('amis_session');
    
    if (session) {
        try {
            const s = JSON.parse(session);
            state.user = s.user;
            state.role = s.role;
            
            await loadData();
            
            showApp();
        } catch (e) {
            console.error("Session expired or invalid:", e);
            logout(); 
        }
    }

    const btnLogin = document.getElementById('btnLogin');
    if(btnLogin) btnLogin.addEventListener('click', handleLogin);
}

async function handleLogin() {
    const u = document.getElementById('loginUser').value;
    const p = document.getElementById('loginPass').value;
    const errBox = document.getElementById('loginError');
    
    if (!u || !p) {
        errBox.innerText = "Please enter username and password";
        return;
    }

    errBox.innerText = "Logging in...";

    try {
        const res = await post('/auth/login', { username: u, password: p });
        
        state.user = res.username;
        state.role = res.role;
        
        localStorage.setItem('amis_session', JSON.stringify({
            user: res.username, 
            role: res.role
        }));

        await loadData();
        showApp();
        
    } catch(e) {
        errBox.innerText = "Login Failed: " + (e.message || "Invalid credentials");
    }
}

function logout() {
    localStorage.removeItem('amis_session');
    window.location.reload();
}

async function loadData() {
    try {
        const data = await get('/sync');
        
        updateState({
            cargos: data.cargos || [],
            shipments: data.shipments || [],
            kv: data.kv || {},
            users: [] 
        });
        
        if (data.kv && data.kv['sc_accountant_templates_v1']) {
            state.acctTemplates = data.kv['sc_accountant_templates_v1'];
        }

    } catch (e) {
        console.error("Data Sync Error:", e);

        if(e.message && e.message.includes('401')) {
            logout();
        } else {
            alert("Could not load data. Server might be offline.");
        }
    }
}

function showApp() {
    document.getElementById('loginCard').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    
    document.getElementById('welcomeUser').innerText = state.user;
    document.getElementById('welcomeRole').innerText = state.role;
    
    buildNavigation();
    
    if (state.role === ROLES.CUSTOMER) {
        document.getElementById('pages').innerHTML = "<h3>Customer Tracking Portal</h3><p>Search feature coming soon.</p>";
    } else if (state.role === ROLES.CASHIER) {
        showPage('finance');
    } else {
        showPage('dashboard');
    }
}

function buildNavigation() {
    const nav = document.getElementById('topButtons');
    nav.innerHTML = '';
    
    const pages = [
        { id: 'dashboard', label: 'Dashboard', roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CEO] },
        { id: 'shipments', label: 'Shipments', roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CEO] },
        { id: 'finance', label: 'Finance', roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CEO, ROLES.ACCOUNTANT, ROLES.CASHIER] },
        { id: 'accounting', label: 'Accounting', roles: [ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.CEO] },
        { id: 'users', label: 'Users', roles: [ROLES.ADMIN] }
    ];

    pages.forEach(p => {
        if (p.roles.includes(state.role)) {
            const btn = document.createElement('button');
            btn.className = 'btn';
            btn.innerText = p.label;
            btn.style.marginRight = '5px';
            btn.onclick = () => showPage(p.id);
            nav.appendChild(btn);
        }
    });

    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'ghost';
    logoutBtn.innerText = 'Logout';
    logoutBtn.onclick = logout;
    nav.appendChild(logoutBtn);
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(el => el.classList.add('hidden'));
    
    const el = document.getElementById(`page_${pageId}`);
    if (el) el.classList.remove('hidden');
    

    switch(pageId) {
        case 'dashboard': renderDashboard(`page_${pageId}`); break;
        case 'shipments': renderShipments(`page_${pageId}`); break;
        case 'finance':   renderFinance(`page_${pageId}`); break;
        case 'accounting':renderAccounting(`page_${pageId}`); break;
        case 'users':     renderUsers(`page_${pageId}`); break;
        default: console.warn("Unknown page:", pageId);
    }
}

init();