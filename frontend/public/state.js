export const state = {
    user: null,
    role: null,
    cargos: [],
    shipments: [],
    users: [],
    kv: {},
    acctTemplates: {
        cargo: ['Cargo ID','Cargo Name','Route','Estimated Cost','Actual Cost','Difference','Comment']
    }
};

export function updateState(newData) {
    Object.assign(state, newData);
}