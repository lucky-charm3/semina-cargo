import { API_URL } from './config.js';

export async function post(endpoint, data) {
    const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
}

export async function get(endpoint) {
    const res = await fetch(`${API_URL}${endpoint}`);
    return res.json();
}

export async function del(endpoint) {
    await fetch(`${API_URL}${endpoint}`, { method: 'DELETE' });
}