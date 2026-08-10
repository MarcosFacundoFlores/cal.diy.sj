-- Make MercadoPago the only enabled payment app for this instance.
-- Only `enabled`/`updatedAt` are touched on conflict so existing app
-- configuration (keys, categories, dirName) is never clobbered; rows
-- that don't exist yet get created with sane defaults.

INSERT INTO "App" ("slug", "dirName", "categories", "enabled", "createdAt", "updatedAt")
VALUES ('mercadopago', 'mercadopago', ARRAY['payment']::"AppCategories"[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO UPDATE SET "enabled" = true, "updatedAt" = CURRENT_TIMESTAMP;

INSERT INTO "App" ("slug", "dirName", "categories", "enabled", "createdAt", "updatedAt")
VALUES
  ('stripe', 'stripepayment', ARRAY['payment']::"AppCategories"[], false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('paypal', 'paypal', ARRAY['payment']::"AppCategories"[], false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('alby', 'alby', ARRAY['payment']::"AppCategories"[], false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('btcpayserver', 'btcpayserver', ARRAY['payment']::"AppCategories"[], false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('hitpay', 'hitpay', ARRAY['payment']::"AppCategories"[], false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('mock-payment-app', 'mock-payment-app', ARRAY['payment']::"AppCategories"[], false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO UPDATE SET "enabled" = false, "updatedAt" = CURRENT_TIMESTAMP;
