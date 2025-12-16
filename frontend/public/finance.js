import { state } from './state.js';

export function renderFinance(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
        <h3>Finance</h3>
        <div class="row">
          <button class="btn" id="btnComputeTotals">Compute Totals</button>
          <button class="ghost" id="btnExportFinance">Export CSV</button>
        </div>
        <div style="margin-top:12px">
          <div><strong>Daily (Today)</strong>: <span id="dailyTotals">0 / 0 / 0</span></div>
          <div style="margin-top:8px"><strong>Monthly (This Month)</strong>: <span id="monthlyTotals">0 / 0 / 0</span></div>
          <div class="small" style="color:#666; margin-top:4px;">Format: Freight / Paid / Balance</div>
        </div>
        <div style="margin-top:12px">
            <h4>Ledger</h4>
            <div style="overflow:auto; max-height:500px;">
                <table style="width:100%; border-collapse:collapse; font-size:13px;">
                    <thead>
                        <tr style="background:linear-gradient(180deg,#0b66b2,#2b92d9); color:white;">
                            <th style="padding:8px;">Waybill</th>
                            <th style="padding:8px;">Freight</th>
                            <th style="padding:8px;">Paid</th>
                            <th style="padding:8px;">Balance</th>
                            <th style="padding:8px;">Date</th>
                        </tr>
                    </thead>
                    <tbody id="financeTableBody"></tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('btnComputeTotals').addEventListener('click', calculateTotals);
    document.getElementById('btnExportFinance').addEventListener('click', exportFinanceCSV);
    
    renderLedger();
}

function renderLedger() {
    const tbody = document.getElementById('financeTableBody');
    tbody.innerHTML = '';
    
    // Show all shipments in ledger
    state.shipments.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="padding:8px; border:1px solid #e9f2fb;">${s.waybill}</td>
            <td style="padding:8px; border:1px solid #e9f2fb;">${Number(s.freight||0).toLocaleString()}</td>
            <td style="padding:8px; border:1px solid #e9f2fb;">${Number(s.payment||0).toLocaleString()}</td>
            <td style="padding:8px; border:1px solid #e9f2fb;">${Number(s.balance||0).toLocaleString()}</td>
            <td style="padding:8px; border:1px solid #e9f2fb;">${s.booking ? s.booking.slice(0,10) : '-'}</td>
        `;
        tbody.appendChild(tr);
    });
}

function calculateTotals() {
    const today = new Date().toISOString().slice(0,10);
    const month = today.slice(0,7);
    
    let dF=0, dP=0, dB=0; // Daily
    let mF=0, mP=0, mB=0; // Monthly
    
    state.shipments.forEach(s => {
        const date = s.booking ? s.booking.slice(0,10) : '';
        const f = Number(s.freight) || 0;
        const p = Number(s.payment) || 0;
        const b = Number(s.balance) || 0;
        
        // Check Daily
        if (date === today) {
            dF += f; dP += p; dB += b;
        }
        
        // Check Monthly
        if (date.startsWith(month)) {
            mF += f; mP += p; mB += b;
        }
    });

    const fmt = (n) => n.toLocaleString();
    
    document.getElementById('dailyTotals').innerText = `${fmt(dF)} / ${fmt(dP)} / ${fmt(dB)}`;
    document.getElementById('monthlyTotals').innerText = `${fmt(mF)} / ${fmt(mP)} / ${fmt(mB)}`;
}

function exportFinanceCSV() {
    const rows = [['Waybill','Freight','Paid','Balance','Date']];
    state.shipments.forEach(s => {
        rows.push([
            s.waybill,
            s.freight,
            s.payment,
            s.balance,
            s.booking
        ]);
    });
    
    const csvContent = rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finance_ledger.csv';
    a.click();
}