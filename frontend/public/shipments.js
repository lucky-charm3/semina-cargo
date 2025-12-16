import { state } from './state.js';
import { post, del } from './api.js';
import { showToast, escStr, fmtMoney, debounce } from './utils.js';

let currentCargoId = null;
let editingShipmentId = null;
let editingCargoId = null;
let currentPage = 1;
const ITEMS_PER_PAGE = 20;

// Filter state
let searchQuery = '';
let statusFilter = '';

export function renderShipments(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
        <div class="flex-space">
          <h3>Shipment Management</h3>
          <div class="row">
            <input id="shipSearch" placeholder="Search waybill/customer..." style="padding:8px; width:250px;">
            <select id="shipStatusFilter" style="padding:8px;">
                <option value="">All Status</option>
                <option>Pending</option>
                <option>In Transit</option>
                <option>Delivered</option>
            </select>
            <button class="btn" id="btnNewCargo">Add Cargo List</button>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 300px 1fr; gap:20px; margin-top:15px; height:calc(100vh - 150px);">
            <!-- Left: Cargo Lists -->
            <div class="card" style="display:flex; flex-direction:column; overflow:hidden;">
                <h4 style="padding-bottom:10px; border-bottom:1px solid #eee;">Cargo Lists</h4>
                <div id="cargoListScroll" style="overflow-y:auto; flex:1;"></div>
            </div>

            <!-- Right: Shipments -->
            <div class="card" style="display:flex; flex-direction:column; overflow:hidden;">
                <div class="flex-space" style="margin-bottom:10px;">
                    <h4 id="activeCargoTitle">Select a Cargo List</h4>
                    <button class="btn hidden" id="btnAddShipment">Add Shipment</button>
                </div>
                
                <div style="overflow-y:auto; flex:1;">
                    <table style="width:100%; border-collapse:collapse; font-size:13px;" id="shipmentTable">
                        <thead style="position:sticky; top:0; background:#f4f8fb;">
                            <tr>
                                <th style="padding:8px;">Waybill</th>
                                <th style="padding:8px;">Customer</th>
                                <th style="padding:8px;">Freight</th>
                                <th style="padding:8px;">Status</th>
                                <th style="padding:8px;">Action</th>
                            </tr>
                        </thead>
                        <tbody id="shipmentTableBody"></tbody>
                    </table>
                </div>
                <!-- Pagination -->
                <div id="shipPagination" class="row hidden" style="justify-content:center; padding-top:10px; border-top:1px solid #eee;">
                    <button class="ghost" id="btnPrevPage">Previous</button>
                    <span id="pageIndicator" style="margin:0 10px;">Page 1</span>
                    <button class="ghost" id="btnNextPage">Next</button>
                </div>
            </div>
        </div>
        
        <!-- MODAL OVERLAY (Fixed: Removed inline display:flex) -->
        <div id="modalOverlay" class="hidden" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:1000; justify-content:center; align-items:center;">
            <div id="modalContent" class="card" style="width:500px; max-width:95%; background:white; padding:20px; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.2);"></div>
        </div>
    `;

    bindEvents();
    renderCargoList();
}

function bindEvents() {
    // Debounced Search
    document.getElementById('shipSearch').addEventListener('input', debounce((e) => {
        searchQuery = e.target.value.toLowerCase();
        currentPage = 1;
        renderShipmentTable();
    }, 300));

    document.getElementById('shipStatusFilter').addEventListener('change', (e) => {
        statusFilter = e.target.value;
        currentPage = 1;
        renderShipmentTable();
    });

    document.getElementById('btnNewCargo').addEventListener('click', () => openCargoModal());
    document.getElementById('btnAddShipment').addEventListener('click', () => openShipmentModal());
    
    document.getElementById('btnPrevPage').addEventListener('click', () => changePage(-1));
    document.getElementById('btnNextPage').addEventListener('click', () => changePage(1));
    
    // Close Modal on Overlay Click
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
        if(e.target.id === 'modalOverlay') closeModal();
    });
}

// --- RENDER LOGIC ---

function renderCargoList() {
    const div = document.getElementById('cargoListScroll');
    div.innerHTML = '';
    
    state.cargos.forEach(c => {
        const item = document.createElement('div');
        // Styling to look clickable
        item.style.cssText = "padding:12px; border-bottom:1px solid #eee; cursor:pointer; transition:background 0.2s;";
        item.onmouseover = () => item.style.background = "#f4f8fb";
        item.onmouseout = () => item.style.background = "transparent";
        
        // Highlight active
        if(currentCargoId === c.id) item.style.background = "#e1eef9";

        item.innerHTML = `
            <div style="display:flex; justify-content:space-between;">
                <span style="font-weight:600; color:#0b66b2;">${escStr(c.listno)}</span>
                <span style="font-size:11px; background:#eee; padding:2px 6px; border-radius:4px;">${escStr(c.status)}</span>
            </div>
            <div class="small" style="color:#666; margin-top:4px;">${escStr(c.truck)} • ${c.date ? c.date.slice(0,10) : ''}</div>
        `;
        
        // Left click to select, Right click (or button) to edit
        const editBtn = document.createElement('button');
        editBtn.className = "ghost small";
        editBtn.innerText = "Edit";
        editBtn.style.marginTop = "5px";
        editBtn.onclick = (e) => { e.stopPropagation(); openCargoModal(c); };

        item.appendChild(editBtn);
        item.onclick = () => selectCargo(c);
        div.appendChild(item);
    });
}

function selectCargo(c) {
    currentCargoId = c.id;
    document.getElementById('activeCargoTitle').innerText = `${c.listno} (${c.truck})`;
    document.getElementById('btnAddShipment').classList.remove('hidden');
    document.getElementById('shipPagination').classList.remove('hidden');
    currentPage = 1;
    renderCargoList(); // Re-render to show highlight
    renderShipmentTable();
}

function renderShipmentTable() {
    if (!currentCargoId) return;
    
    const tbody = document.getElementById('shipmentTableBody');
    tbody.innerHTML = '';
    
    // 1. Filter
    let filtered = state.shipments.filter(s => s.parentId === currentCargoId);
    
    if (searchQuery) {
        filtered = filtered.filter(s => 
            (s.waybill && s.waybill.toLowerCase().includes(searchQuery)) || 
            (s.customer && s.customer.toLowerCase().includes(searchQuery))
        );
    }
    
    if (statusFilter) {
        filtered = filtered.filter(s => s.status === statusFilter);
    }

    // 2. Pagination
    const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const pagedItems = filtered.slice(start, start + ITEMS_PER_PAGE);

    document.getElementById('pageIndicator').innerText = `Page ${currentPage} of ${totalPages || 1}`;
    document.getElementById('btnPrevPage').disabled = currentPage === 1;
    document.getElementById('btnNextPage').disabled = currentPage >= totalPages;

    if (pagedItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="padding:20px; text-align:center;">No shipments found</td></tr>';
        return;
    }

    // 3. Render Rows
    pagedItems.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="padding:8px; border-bottom:1px solid #eee;">${escStr(s.waybill)}</td>
            <td style="padding:8px; border-bottom:1px solid #eee;">${escStr(s.customer)}</td>
            <td style="padding:8px; border-bottom:1px solid #eee;">${fmtMoney(s.freight)}</td>
            <td style="padding:8px; border-bottom:1px solid #eee;"><span style="padding:2px 6px; background:#eee; border-radius:4px; font-size:11px;">${escStr(s.status)}</span></td>
            <td style="padding:8px; border-bottom:1px solid #eee;">
                <button class="ghost small btn-edit">Edit</button>
            </td>
        `;
        tr.querySelector('.btn-edit').onclick = () => openShipmentModal(s);
        tbody.appendChild(tr);
    });
}

function changePage(dir) {
    currentPage += dir;
    renderShipmentTable();
}

// --- MODAL & FORM LOGIC ---

function closeModal() {
    const el = document.getElementById('modalOverlay');
    el.style.display = 'none'; // Explicitly hide
    el.classList.add('hidden');
}

function openModalHTML(html) {
    const el = document.getElementById('modalOverlay');
    const content = document.getElementById('modalContent');
    content.innerHTML = html;
    
    el.classList.remove('hidden');
    el.style.display = 'flex'; // Explicitly show flex to center
}

// --- CARGO FORM ---

function openCargoModal(c = null) {
    editingCargoId = c ? c.id : null;
    const title = c ? 'Edit Cargo List' : 'New Cargo List';
    const listno = c ? c.listno : 'CL-' + Math.floor(Math.random()*100000);
    const truck = c ? c.truck : '';
    const date = c ? (c.date ? c.date.slice(0,10) : '') : new Date().toISOString().slice(0,10);
    
    const html = `
        <h3>${title}</h3>
        <div class="row" style="margin-top:15px">
            <input id="mc_listno" placeholder="List Number" value="${listno}" style="flex:1">
            <input id="mc_truck" placeholder="Truck Plate" value="${truck}" style="flex:1">
        </div>
        <div class="row" style="margin-top:10px">
            <input id="mc_supervisor" placeholder="Supervisor" value="${c?c.supervisor:''}" style="flex:1">
            <input id="mc_driver" placeholder="Driver" value="${c?c.driver:''}" style="flex:1">
        </div>
        <div class="row" style="margin-top:10px">
            <input type="date" id="mc_date" value="${date}" style="flex:1">
            <select id="mc_status" style="flex:1">
                <option ${c && c.status==='Pending'?'selected':''}>Pending</option>
                <option ${c && c.status==='In Transit'?'selected':''}>In Transit</option>
                <option ${c && c.status==='Delivered'?'selected':''}>Delivered</option>
            </select>
        </div>
        <div style="margin-top:20px; text-align:right;">
            <button class="ghost" id="btnCancelModal">Cancel</button>
            <button class="btn" id="btnSaveCargoModal">Save Cargo</button>
        </div>
    `;
    
    openModalHTML(html);
    
    document.getElementById('btnCancelModal').onclick = closeModal;
    document.getElementById('btnSaveCargoModal').onclick = saveCargoFromModal;
}

async function saveCargoFromModal() {
    const id = editingCargoId || ('C' + Date.now());
    const payload = {
        id: id,
        listno: document.getElementById('mc_listno').value,
        truck: document.getElementById('mc_truck').value,
        supervisor: document.getElementById('mc_supervisor').value,
        driver: document.getElementById('mc_driver').value,
        date: document.getElementById('mc_date').value,
        status: document.getElementById('mc_status').value,
        notes: ''
    };

    if(!payload.listno) return showToast("List Number required", "error");

    try {
        await post('/cargos', payload);
        
        // Update Local State
        const idx = state.cargos.findIndex(x => x.id === id);
        if (idx > -1) state.cargos[idx] = payload;
        else state.cargos.unshift(payload); // Add to top
        
        showToast("Cargo Saved", "success");
        closeModal();
        renderCargoList();
    } catch(e) {
        showToast(e.message, "error");
    }
}

// --- SHIPMENT FORM ---

function openShipmentModal(s = null) {
    editingShipmentId = s ? s.id : null;
    const title = s ? 'Edit Shipment' : 'New Shipment';
    
    const html = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <h3>${title}</h3>
            ${s ? `<button class="danger small" id="btnDelShipment">Delete</button>` : ''}
        </div>
        
        <div class="row" style="margin-top:15px">
            <input id="ms_waybill" placeholder="Waybill No" value="${s?s.waybill:''}" style="flex:1">
            <input id="ms_customer" placeholder="Customer Name" value="${s?s.customer:''}" style="flex:1">
        </div>
        <div class="row" style="margin-top:10px">
            <input id="ms_phone" placeholder="Phone" value="${s?s.phone:''}" style="width:150px">
            <input id="ms_details" placeholder="Cargo Details (e.g. Box of Shoes)" value="${s?s.cargodetails:''}" style="flex:2">
        </div>
        <div class="row" style="margin-top:10px">
             <input type="number" id="ms_qty" placeholder="Qty" value="${s?s.qty:''}" style="width:80px">
             <input type="number" id="ms_freight" placeholder="Freight Cost" value="${s?s.freight:''}" style="flex:1">
             <input type="number" id="ms_payment" placeholder="Amount Paid" value="${s?s.payment:''}" style="flex:1">
        </div>
        <div class="row" style="margin-top:10px">
            <select id="ms_status" style="flex:1">
                <option ${s && s.status==='Pending'?'selected':''}>Pending</option>
                <option ${s && s.status==='In Transit'?'selected':''}>In Transit</option>
                <option ${s && s.status==='Delivered'?'selected':''}>Delivered</option>
            </select>
            <input id="ms_notes" placeholder="Notes" value="${s?s.notes:''}" style="flex:2">
        </div>

        <div style="margin-top:20px; text-align:right;">
            <button class="ghost" id="btnCancelModal">Cancel</button>
            <button class="btn" id="btnSaveShipmentModal">Save Shipment</button>
        </div>
    `;

    openModalHTML(html);

    document.getElementById('btnCancelModal').onclick = closeModal;
    document.getElementById('btnSaveShipmentModal').onclick = saveShipmentFromModal;
    
    if(s) {
        document.getElementById('btnDelShipment').onclick = () => deleteShipmentFromModal(s.id);
    }
}

async function saveShipmentFromModal() {
    const id = editingShipmentId || ('S' + Date.now());
    const freight = parseFloat(document.getElementById('ms_freight').value) || 0;
    const payment = parseFloat(document.getElementById('ms_payment').value) || 0;

    const payload = {
        id: id,
        parentId: currentCargoId, // Important: Link to active cargo
        waybill: document.getElementById('ms_waybill').value,
        customer: document.getElementById('ms_customer').value,
        phone: document.getElementById('ms_phone').value,
        cargodetails: document.getElementById('ms_details').value,
        qty: document.getElementById('ms_qty').value,
        freight: freight,
        payment: payment,
        balance: freight - payment,
        status: document.getElementById('ms_status').value,
        notes: document.getElementById('ms_notes').value,
        booking: new Date().toISOString(),
        weight: '',
        paymentStatus: (freight - payment) <= 0 ? 'Paid' : 'Partial'
    };

    if(!payload.waybill) return showToast("Waybill required", "error");

    try {
        await post('/shipments', payload);
        
        // Update Local State
        const idx = state.shipments.findIndex(x => x.id === id);
        if (idx > -1) state.shipments[idx] = payload;
        else state.shipments.unshift(payload);
        
        showToast("Shipment Saved", "success");
        closeModal();
        renderShipmentTable();
    } catch(e) {
        showToast(e.message, "error");
    }
}

async function deleteShipmentFromModal(id) {
    if(!confirm("Delete shipment?")) return;
    try {
        await del(`/shipments/${id}`);
        state.shipments = state.shipments.filter(s => s.id !== id);
        showToast("Deleted", "success");
        closeModal();
        renderShipmentTable();
    } catch(e) {
        showToast(e.message, "error");
    }
}