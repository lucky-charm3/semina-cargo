CREATE TABLE users (
    username VARCHAR(50) PRIMARY KEY,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL
);

CREATE TABLE cargos (
    id VARCHAR(50) PRIMARY KEY,
    listno VARCHAR(50),
    truck VARCHAR(50),
    supervisor VARCHAR(100),
    driver VARCHAR(100),
    date DATE,
    status VARCHAR(20),
    notes TEXT
);

CREATE TABLE shipments (
    id VARCHAR(50) PRIMARY KEY,
    parent_id VARCHAR(50),
    waybill VARCHAR(50),
    customer VARCHAR(100),
    phone VARCHAR(20),
    cargodetails TEXT,
    qty INTEGER,
    weight VARCHAR(20),
    freight NUMERIC(10,2),
    payment NUMERIC(10,2),
    balance NUMERIC(10,2),
    payment_status VARCHAR(20),
    booking DATE,
    delivery DATE,
    status VARCHAR(20),
    notes TEXT,
    edits JSONB DEFAULT '[]'
);

CREATE TABLE feedback (
    id SERIAL PRIMARY KEY,
    text TEXT,
    by_user VARCHAR(50),
    when_date TIMESTAMP
);

CREATE TABLE kv_store (
    key_name VARCHAR(100) PRIMARY KEY,
    value_data JSONB
);
