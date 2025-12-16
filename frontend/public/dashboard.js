import { state } from './state.js';
import { fmtMoney, escStr } from './utils.js';

let revChart = null;

export function renderDashboard(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Safety check for data
    const cargos = state.cargos || [];
    const shipments = state.shipments || [];

    const totalRev = shipments.reduce((acc, s) => acc + (Number(s.freight) || 0), 0);
    const recent = shipments.slice(-5).reverse();

    container.innerHTML = `
        <h3>Dashboard</h3>
        
        <div class="summary-grid">
            <div class="summary-box">
                <div class="small">Active Batches</div>
                <div class="summary-value">${cargos.length}</div>
            </div>
             <div class="summary-box">
                <div class="small">Total Shipments</div>
                <div class="summary-value">${shipments.length}</div>
            </div>
             <div class="summary-box">
                <div class="small">Total Revenue</div>
                <div class="summary-value" style="color:#0b66b2">${fmtMoney(totalRev)}</div>
            </div>
        </div>

        <div class="two-col" style="margin-top:20px;">
            <div class="card">
                <h4>Recent Activity</h4>
                <table style="width:100%; border-collapse:collapse; margin-top:10px;">
                    <thead><tr style="background:#f4f8fb; text-align:left;"><th style="padding:8px;">Waybill</th><th style="padding:8px;">Customer</th><th style="padding:8px;">Amount</th></tr></thead>
                    <tbody>
                        ${recent.map(s => `
                            <tr>
                                <td style="padding:8px; border-bottom:1px solid #eee;">${escStr(s.waybill)}</td>
                                <td style="padding:8px; border-bottom:1px solid #eee;">${escStr(s.customer)}</td>
                                <td style="padding:8px; border-bottom:1px solid #eee;">${fmtMoney(s.freight)}</td>
                            </tr>
                        `).join('')}
                        ${recent.length === 0 ? '<tr><td colspan="3" style="padding:10px;">No activity yet.</td></tr>' : ''}
                    </tbody>
                </table>
            </div>

            <div class="card">
                <h4>Revenue by Batch</h4>
                <div style="position:relative; height:200px;">
                    <canvas id="revChart"></canvas>
                </div>
            </div>
        </div>
    `;

    renderChart(shipments, cargos);
}

function renderChart(shipments, cargos) {
    const ctx = document.getElementById('revChart');
    if (!ctx) return;

    // Aggregate Data
    const dataMap = {};
    shipments.forEach(s => {
        if (!s.parentId) return;
        const c = cargos.find(x => x.id === s.parentId);
        const name = c ? c.listno : 'Unassigned';
        dataMap[name] = (dataMap[name] || 0) + Number(s.freight || 0);
    });

    const labels = Object.keys(dataMap).slice(0, 10); // Top 10 only
    const data = labels.map(l => dataMap[l]);

    if (revChart) revChart.destroy();

    revChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{ label: 'Revenue', data: data, backgroundColor: '#0b66b2', borderRadius: 4 }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
        }
    });
}