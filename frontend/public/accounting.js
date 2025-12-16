import { state } from './state.js';
import { post } from './api.js';
import { showToast, debounce, fmtMoney } from './utils.js';

let currentSheetName = '';
let currentSheetKey = ''; 

const debouncedSave = debounce(() => {
    performSave();
}, 1000);

export function renderAccounting(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
        <div class="flex-space">
            <h3>Accounting Sheets</h3>
            <div id="saveStatus" class="small" style="color:#6b7785; font-style:italic;">All changes saved</div>
        </div>
        
        <div class="row" style="margin-top:10px; flex-wrap:nowrap;">
          <select id="acctSheetSelect" style="min-width:200px; padding:8px; border-radius:6px; border:1px solid #ddd;"></select>
          <button class="ghost" id="btnNewSheet" title="Create New Sheet">+ New</button>
          
          <div style="flex:1"></div>
          
          <!-- Import/Export Controls -->
          <input type="file" id="xlsUpload" accept=".csv, .xlsx, .xls" style="display:none;" />
          <button class="ghost" id="btnImportSheet" title="Upload Excel/CSV">Import</button>
          <button class="ghost" id="btnAcctDownloadCSV" title="Download CSV">CSV</button>
          <button class="ghost" id="btnAcctDownloadXLSX" title="Download Excel">XLSX</button>
        </div>

        <div id="acctSheetControls" class="sheet-controls hidden" style="margin-top:10px; padding: 10px; background: #f4f8fb; border-radius: 8px; display:flex; gap:10px; align-items:center;">
           <button id="btnAddRow" class="ghost">+ Row</button>
           <button id="btnDelRow" class="ghost">Del Row</button>
           <div style="width:1px; height:20px; background:#ccc; margin:0 5px;"></div>
           <button id="btnAddCol" class="ghost">+ Col</button>
           <button id="btnDelCol" class="ghost">Del Col</button>
           
           <span style="font-size:12px; color:#666; margin-left:auto;">(Auto-saves)</span>
        </div>

        <div style="overflow:auto; height:calc(100vh - 250px); margin-top:10px; border:1px solid #e1eef9; border-radius:8px; background:white;">
          <table id="acctSheetTable" style="width:100%; border-collapse: collapse; min-width:800px;">
            <thead style="position:sticky; top:0; background:#f9fbfd; z-index:10; box-shadow:0 1px 2px rgba(0,0,0,0.05);"></thead>
            <tbody></tbody>
            <tfoot style="position:sticky; bottom:0; background:#f9fbfd; z-index:10; font-weight:bold; border-top:2px solid #ddd;"></tfoot>
          </table>
        </div>
    `;

    bindEvents();
    populateSelect();
}

function bindEvents() {
    document.getElementById('acctSheetSelect').addEventListener('change', (e) => loadSheet(e.target.value));
    document.getElementById('btnNewSheet').addEventListener('click', createNewSheet);
    
    document.getElementById('btnAddRow').addEventListener('click', () => addRow([], true));
    document.getElementById('btnDelRow').addEventListener('click', deleteRow);
    document.getElementById('btnAddCol').addEventListener('click', addColumn);
    document.getElementById('btnDelCol').addEventListener('click', deleteColumn);
    
    document.getElementById('btnAcctDownloadCSV').addEventListener('click', downloadCSV);
    document.getElementById('btnAcctDownloadXLSX').addEventListener('click', downloadXLSX);
    
    const importBtn = document.getElementById('btnImportSheet');
    const fileInput = document.getElementById('xlsUpload');
    
    importBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleImport);
}

function populateSelect() {
    const select = document.getElementById('acctSheetSelect');
    select.innerHTML = '';
    
    if (!state.acctTemplates || Object.keys(state.acctTemplates).length === 0) {
        state.acctTemplates = { 'General Expenses': ['Date', 'Description', 'Debit', 'Credit', 'Balance'] };
        post('/kv', { key: 'sc_accountant_templates_v1', value: state.acctTemplates });
    }
    
    const sheets = Object.keys(state.acctTemplates);
    sheets.forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.innerText = name;
        select.appendChild(opt);
    });

    if (sheets.length > 0) {
        loadSheet(sheets[0]);
    } else {
        document.getElementById('acctSheetControls').classList.add('hidden');
    }
}

function loadSheet(name) {
    if (!name) return;
    currentSheetName = name;
    currentSheetKey = 'accountant_' + name;
    
    document.getElementById('acctSheetControls').classList.remove('hidden');
    
    renderTableStructure(name);

    const sheetDataObj = state.kv[currentSheetKey] || { data: [] };
    const rows = sheetDataObj.data || [];

    const tbody = document.querySelector('#acctSheetTable tbody');
    tbody.innerHTML = '';

    if (rows.length === 0) {
        for (let i = 0; i < 10; i++) addRow([], false);
    } else {
        rows.forEach(r => addRow(r, false));
    }
    
    updateTotalsRow();
}

function renderTableStructure(name) {
    const table = document.getElementById('acctSheetTable');
    const thead = table.querySelector('thead');
    thead.innerHTML = '';
    
    const trHead = document.createElement('tr');
    state.acctTemplates[name].forEach(h => {
        const th = document.createElement('th');
        th.innerText = h;
        th.style.padding = '10px';
        th.style.border = '1px solid #dcebf7';
        th.style.textAlign = 'left';
        th.style.fontSize = '13px';
        th.style.color = '#444';
        trHead.appendChild(th);
    });
    thead.appendChild(trHead);
}

function addRow(values = [], triggerSave = false) {
    const tbody = document.querySelector('#acctSheetTable tbody');
    const cols = state.acctTemplates[currentSheetName].length;
    const tr = document.createElement('tr');

    for (let i = 0; i < cols; i++) {
        const td = document.createElement('td');
        td.style.border = '1px solid #e9f2fb';
        td.style.padding = '0';
        
        const input = document.createElement('input');
        input.className = 'cell-input';
        input.style.width = '100%';
        input.style.border = 'none';
        input.style.padding = '8px 10px';
        input.style.outline = 'none';
        input.style.fontSize = '13px';
        input.style.background = 'transparent';
        
        input.value = values[i] || '';

        input.addEventListener('input', () => {
            document.getElementById('saveStatus').innerText = "Unsaved changes...";
            document.getElementById('saveStatus').style.color = "#d1342a";
            
            handleMath(tr);
            updateTotalsRow();
            debouncedSave(); 
        });

        input.addEventListener('keydown', (e) => {
            if(e.key === 'Enter') {
                e.preventDefault();
                const nextRow = tr.nextElementSibling;
                if(nextRow) nextRow.cells[i].querySelector('input').focus();
            }
        });

        td.appendChild(input);
        tr.appendChild(td);
    }
    tbody.appendChild(tr);
    
    if(!triggerSave) handleMath(tr);

    if(triggerSave) performSave();
}

function createNewSheet() {
    const name = prompt("Enter a unique name for the new sheet:");
    if (!name) return;
    
    if (state.acctTemplates[name]) {
        showToast("A sheet with this name already exists", "error");
        return;
    }
    
    const colsRaw = prompt("Enter column names separated by comma:", "Date, Description, Amount, Notes");
    if (!colsRaw) return;
    
    const cols = colsRaw.split(',').map(c => c.trim()).filter(Boolean);
    if (cols.length === 0) return showToast("At least one column is required", "error");
    
    state.acctTemplates[name] = cols;
    
    post('/kv', { key: 'sc_accountant_templates_v1', value: state.acctTemplates })
        .then(() => {
            populateSelect();
            document.getElementById('acctSheetSelect').value = name;
            loadSheet(name);
            showToast("Sheet created", "success");
        })
        .catch(err => showToast("Failed to create sheet", "error"));
}

function deleteRow() {
    const tbody = document.querySelector('#acctSheetTable tbody');
    if (tbody.rows.length === 0) return;
    tbody.removeChild(tbody.lastElementChild);
    updateTotalsRow();
    performSave();
}

function addColumn() {
    const name = prompt("Enter new column header name:");
    if (!name) return;
    
    state.acctTemplates[currentSheetName].push(name);
    
    const th = document.createElement('th');
    th.innerText = name;
    th.style.padding = '10px';
    th.style.border = '1px solid #dcebf7';
    document.querySelector('#acctSheetTable thead tr').appendChild(th);
    
    const tbody = document.querySelector('#acctSheetTable tbody');
    for (let row of tbody.rows) {
        const td = document.createElement('td');
        td.style.border = '1px solid #e9f2fb';
        const input = document.createElement('input');
        input.className = 'cell-input';
        input.style.width = '100%';
        input.style.border = 'none';
        input.style.padding = '8px 10px';
        input.addEventListener('input', () => {
             document.getElementById('saveStatus').innerText = "Unsaved changes...";
             debouncedSave();
        });
        td.appendChild(input);
        row.appendChild(td);
    }
    
    post('/kv', { key: 'sc_accountant_templates_v1', value: state.acctTemplates })
    performSave();
}

function deleteColumn() {
    const headers = state.acctTemplates[currentSheetName];
    const indexStr = prompt(`Enter column number to delete (1 to ${headers.length}):`);
    const index = parseInt(indexStr) - 1;
    
    if (isNaN(index) || index < 0 || index >= headers.length) return showToast("Invalid column", "error");
    if (headers.length <= 1) return showToast("Cannot delete the last column", "error");
    

    state.acctTemplates[currentSheetName].splice(index, 1);
    

    const table = document.getElementById('acctSheetTable');
    table.rows[0].deleteCell(index); 
    const tbody = table.querySelector('tbody');
    for (let row of tbody.rows) {
        row.deleteCell(index);
    }
    

    post('/kv', { key: 'sc_accountant_templates_v1', value: state.acctTemplates });
    performSave();
    updateTotalsRow();
}

function handleMath(tr) {
    const headers = state.acctTemplates[currentSheetName].map(h => h.toLowerCase().trim());
    const inputs = tr.querySelectorAll('input');
    
   
    if (headers.includes('debit') && headers.includes('credit') && headers.includes('balance')) {
        recalculateRunningBalance(headers);
        return;
    }

    // Logic 2: Actual - Estimated = Difference
    const estIdx = headers.indexOf('estimated cost');
    const actIdx = headers.indexOf('actual cost');
    const diffIdx = headers.indexOf('difference');
    
    if (estIdx > -1 && actIdx > -1 && diffIdx > -1) {
        const est = parseFloat(inputs[estIdx].value) || 0;
        const act = parseFloat(inputs[actIdx].value) || 0;
        inputs[diffIdx].value = (act - est).toFixed(2);
    }
}

function recalculateRunningBalance(headers) {
    const dIdx = headers.indexOf('debit');
    const cIdx = headers.indexOf('credit');
    const bIdx = headers.indexOf('balance');
    
    let runningTotal = 0;
    const tbody = document.querySelector('#acctSheetTable tbody');
    
    for (let row of tbody.rows) {
        const inputs = row.querySelectorAll('input');
        const d = parseFloat(inputs[dIdx].value) || 0;
        const c = parseFloat(inputs[cIdx].value) || 0;
        runningTotal = runningTotal + d - c;
        if (inputs[bIdx]) {
            inputs[bIdx].value = runningTotal.toFixed(2);
        }
    }
}

function updateTotalsRow() {
    const table = document.getElementById('acctSheetTable');
    const tbody = table.querySelector('tbody');
    const tfoot = table.querySelector('tfoot');
    tfoot.innerHTML = '';
    
    if (tbody.rows.length === 0) return;
    
    const tr = document.createElement('tr');
    const colCount = table.rows[0].cells.length;
    
    for (let c = 0; c < colCount; c++) {
        const td = document.createElement('td');
        td.style.padding = '10px';
        
        if (c === 0) {
            td.innerText = "TOTALS";
        } else {
            let sum = 0;
            let hasNumbers = false;
            
            for (let r = 0; r < tbody.rows.length; r++) {
                const val = tbody.rows[r].cells[c].querySelector('input').value;
                if (val && !isNaN(parseFloat(val))) {
                    sum += parseFloat(val);
                    hasNumbers = true;
                }
            }
            if (hasNumbers) td.innerText = fmtMoney(sum);
        }
        tr.appendChild(td);
    }
    tfoot.appendChild(tr);
}

// --- Data Persistence ---
async function performSave() {
    const status = document.getElementById('saveStatus');
    status.innerText = "Saving...";
    status.style.color = "#d1342a";
    
    const tbody = document.querySelector('#acctSheetTable tbody');
    const data = [];
    
    for (const row of tbody.rows) {
        const rowData = [];
        const inputs = row.querySelectorAll('input');
        inputs.forEach(inp => rowData.push(inp.value));
        data.push(rowData);
    }

    const payload = { data, lastUpdated: new Date() };
    
    // Optimistic Update
    state.kv[currentSheetKey] = payload;

    try {
        await post('/kv', { key: currentSheetKey, value: payload });
        status.innerText = "All changes saved";
        status.style.color = "#28a745";
    } catch (e) {
        console.error(e);
        status.innerText = "Error saving changes";
        showToast("Save failed. Check connection.", "error");
    }
}

// --- EXPORT LOGIC ---
function getExportData() {
    const headers = state.acctTemplates[currentSheetName] || [];
    const tbody = document.querySelector('#acctSheetTable tbody');
    const rows = [];
    
    for (const row of tbody.rows) {
        const rowData = [];
        const inputs = row.querySelectorAll('input');
        inputs.forEach(inp => rowData.push(inp.value));
        rows.push(rowData);
    }
    return { headers, rows };
}

function downloadCSV() {
    if (!currentSheetName) return;
    const { headers, rows } = getExportData();
    
    const csvRows = [];
    csvRows.push(headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','));
    
    rows.forEach(r => {
        csvRows.push(r.map(c => `"${c.replace(/"/g, '""')}"`).join(','));
    });
    
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentSheetName}_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
}

function downloadXLSX() {
    if (!currentSheetName) return;
    if (typeof XLSX === 'undefined') {
        showToast("Excel library not loaded.", "error");
        return;
    }
    
    const { headers, rows } = getExportData();
    const data = [headers, ...rows];
    
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    XLSX.writeFile(wb, `${currentSheetName}_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// --- IMPORT LOGIC ---
function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    
    reader.onload = (evt) => {
        const data = evt.target.result;
        let importedData = [];
        let headers = [];
        
        try {
            if (file.name.endsWith('.csv')) {
                // Parse CSV text
                const text = new TextDecoder().decode(new Uint8Array(data));
                const lines = text.split(/\r?\n/).filter(l => l.trim());
                if (lines.length > 0) {
                    // Simple CSV parser (accounts for basic quotes)
                    headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
                    for (let i = 1; i < lines.length; i++) {
                        const row = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim());
                        importedData.push(row);
                    }
                }
            } else {
                // Parse Excel (ArrayBuffer)
                if (typeof XLSX === 'undefined') throw new Error("Library missing");
                const wb = XLSX.read(new Uint8Array(data), { type: 'array' });
                const firstSheetName = wb.SheetNames[0];
                const ws = wb.Sheets[firstSheetName];
                // Get data as array of arrays
                const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
                if (json.length > 0) {
                    headers = json[0].map(String);
                    importedData = json.slice(1).map(row => row.map(String));
                }
            }

            if (headers.length === 0) throw new Error("No data found");

            // Create New Sheet from Import
            const newName = file.name.split('.')[0].replace(/[^a-zA-Z0-9]/g, '_');
            
            // Check conflicts
            if(state.acctTemplates[newName]) {
                if(!confirm(`Sheet "${newName}" exists. Overwrite?`)) return;
            }

            // Update State
            state.acctTemplates[newName] = headers;
            const payload = { data: importedData, lastUpdated: new Date() };
            state.kv['accountant_' + newName] = payload;

            // Save Template
            post('/kv', { key: 'sc_accountant_templates_v1', value: state.acctTemplates });
            // Save Data
            post('/kv', { key: 'accountant_' + newName, value: payload });
            
            showToast("Import successful!", "success");
            populateSelect();
            document.getElementById('acctSheetSelect').value = newName;
            loadSheet(newName);
            
        } catch (err) {
            console.error(err);
            showToast("Import failed: " + err.message, "error");
        }
    };

    if (file.name.endsWith('.csv')) {
        // Read CSV as ArrayBuffer then decode to handle encoding issues better, 
        // or just use readAsArrayBuffer for consistency if logic supports it.
        reader.readAsArrayBuffer(file);
    } else {
        reader.readAsArrayBuffer(file);
    }
    
    // Reset input so same file can be selected again
    e.target.value = '';
}