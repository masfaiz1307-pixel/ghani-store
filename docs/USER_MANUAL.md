# Ghani Store — User Manual

## 1. Customer instructions

### Browse products
1. Open the Ghani Store website.
2. Browse the product catalog on the home page.
3. Open a product to read its details.
4. Select the quantity and add the product to the cart.

### Place an order
1. Open **Keranjang** (cart).
2. Review the selected products and quantities.
3. Continue to checkout.
4. Enter the requested customer and contact information.
5. Choose pickup or delivery. For delivery, enter the delivery address.
6. Review the order and submit it.
7. Keep the order code shown after submission.

### Track an order
1. Open the **Pesanan** page.
2. Enter the order code.
3. Select **Cek Status**.
4. Use **Segarkan Status** to check for updates.

The tracking page shows the order status, item summary, and total. Do not share an order code publicly.

## 2. Store administrator instructions

### Sign in
1. Open `/admin/login`.
2. Sign in using the administrator account created in Supabase Auth and registered in the `profiles` table with the admin role.
3. Use the dashboard navigation to open the required management page.

### Manage products and categories
1. Open **Produk** to add or edit product information, price, category, availability, and stock details.
2. Open **Kategori** to manage product categories.
3. Check the storefront after changes to confirm the catalog displays correctly.

### Process an order
1. Open **Pesanan**.
2. Review a pending order.
3. Select the confirmation action to confirm the order. The system checks stock and deducts the ordered quantities as one database operation.
4. Move the order through the available workflow: confirmed → preparing → ready → completed.
5. If a pending order cannot be accepted, reject it.

The database rejects unsupported status transitions. A rejected or completed order cannot be moved back through the normal workflow.

### Manage inventory
1. Open **Inventaris**.
2. Select a product.
3. Choose stock-in or stock-out.
4. Enter a positive whole-number quantity and an optional note.
5. Save the change and check the transaction history.

Stock cannot become negative. Confirming a customer order also deducts stock automatically.

### View sales reports
1. Open **Laporan**.
2. Review today's, last seven days', current month's, and all-time sales summaries.
3. Review the best-selling products and recent valid orders.

The report counts confirmed, preparing, ready, and completed orders. Pending and rejected orders are excluded. Calendar periods use Western Indonesia Time (WIB).

### Update store settings
1. Open **Pengaturan**.
2. Update the store name, tagline, WhatsApp number, address, opening hours, and delivery fee.
3. Set the store open/closed switch.
4. Save and verify the storefront reflects the changes.

## 3. Troubleshooting

- If the admin login fails, confirm that the account exists in Supabase Auth and has a matching admin profile.
- If a page cannot load data, check the Supabase project URL/key, database availability, and Row Level Security policies.
- If order confirmation fails, verify that enough stock is available.
- If stock adjustment fails, confirm the quantity is a positive whole number and the product exists.
- If the health endpoint reports `degraded`, check the application environment variables and Supabase connection.

## 4. Administrator safety notes

- Never publish `.env.local` or private credentials.
- Do not give administrator access to customers.
- Keep database backups before applying migrations.
- Test database migrations in a separate development project before production.
- Do not share customer contact details or delivery addresses outside the business process.
