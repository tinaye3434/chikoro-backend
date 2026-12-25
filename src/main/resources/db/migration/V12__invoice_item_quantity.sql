ALTER TABLE invoice_items ADD COLUMN quantity INTEGER NOT NULL DEFAULT 1;
ALTER TABLE invoice_items ADD CONSTRAINT ck_invoice_item_quantity CHECK (quantity > 0);
