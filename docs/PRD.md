# Craftoria PRD

Personal craft management: yarn and material prices, crochet products, selling prices and customer orders.

This is a private management tool for a crafting business. It is not a website for selling paintings, and customers do not use it.

- **Version:** 1.49 (ready for coding)
- **Date:** 2026-12-22
- **Users:** several crafters, each with their own separate data. There is no public storefront. Crafters sign up themselves; visitors can try a shared demo account.

## 1. Goals

1. Keep one price list of yarn and materials, so a price changed once updates every product.
2. Get a correct selling price for every product.
3. Record orders, with optional shipping, an estimated send date and a note (for example the colors).
4. No stock is kept: yarn and materials are bought per project, and one product can be made in several colors.

## 2. Features

### F1. Login, sign-up and demo
- `/login`: email and password login with empty fields. Every page except login, sign-up and demo requires it.
- **Time limit:** 12 hours after signing in (`SESSION_HOURS`), the next page opens `/login` with "Sesi Anda sudah berakhir. Silakan masuk lagi.", however active the user was. It counts from the sign-in time in the login token and signs out only that browser, so other people on the shared demo account stay signed in. The public catalog (F11) is not affected.
- Several users. Each user sees and changes only their own yarn, materials, shipping services, products, orders and files.
- `/daftar` (sign-up): business name, WhatsApp number, email, password (at least 8 characters, typed twice). Business name (any letter case), WhatsApp number and email must not be used by another account. When email confirmation is on in Supabase, the user opens the link in the email first; the link comes back to `/auth/callback`.
- `/demo`: shows the demo email (read-only, `DEMO_EMAIL`, default demo@craftoria.test) and one **Masuk sebagai demo** button. There is no password field: the server signs in with `DEMO_PASSWORD`, so the password never reaches the browser. Links: **Daftar akun** and **Masuk dengan akun**. If `DEMO_PASSWORD` is not set, the button shows "Demo sedang tidak bisa dipakai." While signed in with the demo role, a bar on every page offers **Daftar** (sign out and go to sign-up) and **Keluar** (sign out).
- WhatsApp numbers may be typed as 0812…, +62 812… or 812…; they are stored as 62812….
- **Roles:** every account has one of three roles.
  - **user**: a crafter. Everyone who signs up gets this role.
  - **demo**: the shared demo account (demo@craftoria.test). It can use all features with the sample data, and from the demo bar it can sign out or go to sign-up to make a real account. It cannot change its business profile, email or password, and cannot be deleted. This is also enforced in the database, so it holds even outside the app.
  - **admin**: manages users only (F10). The menu shows just Pengguna and Akun, and signing in opens Pengguna. An admin has no craft data of their own.
  - The role is set only by the owner, with SQL or the Supabase dashboard (`app_metadata.role`). Users cannot choose or change their own role. No role means user.
- In the demo account, Akun becomes **Buat akun** (desktop profile menu and the Lainnya page on phones). It shows the sign-up form. After a successful sign-up the demo is signed out and the login page opens with "Akun sudah dibuat. Silakan masuk." (or, when email confirmation is on, a note to open the confirmation link first).

### F2. Yarn price list
- Add, edit, delete and list yarns in a pop-up (like Ongkir): type, brand (merk), weight per roll and price per roll. No color, code, photo or stock: one entry stands for that yarn in any color ("Katun susu", Milky); the colors of an order go in its note.
- A product counts its yarn in rolls (gulung); parts of a roll are allowed (0.5 gulung). The weight per roll (gram) is only a detail of one roll and is not used in any calculation.
- Yarns are colored tiles in lilac, blush and yellow in turn, two per row on phones and four on desktop: the type, the brand below it, and the price per roll as the big number ("Rp 15.000 per gulung").
- Search finds yarns by type and brand.

### F3. Material price list
- Add, edit, delete and list single-use materials, such as doll eyes and glue: name and price per unit. No stock is kept.
- A product may use part of a unit, such as 0.1 of a bottle of glue.
- Reusable tools, such as needles and hooks, are not recorded here and do not affect the price.
- Materials are colored tiles (blush, sage and yellow in turn, with the yarn-line pattern): the name on top, the price per unit as a big number below.

### F4. Products
- Add, edit, delete and list products: name, one photo, processing time in hours (1.5 = 1 h 30 min), hourly rate, profit percentage.
- Form order: **Foto** first, then name, processing time, hourly rate and profit, then yarns, materials and patterns.
- Select one or more yarns, with the rolls needed for each (parts of a roll allowed, such as 0.2 gulung).
- Select zero or more materials, with the quantity needed for each.
- In the product form's yarn search, each yarn shows as "type (brand)".
- Each yarn and material can be chosen once per product: choices used in another row are greyed out in the list, and the server refuses duplicates ("Ada yang dipilih dua kali.").
- Add zero or more patterns: uploaded JPEG, PNG, WebP or PDF files (several at once), text with line breaks, or links. Buttons under the patterns: **Tambah teks**, **Tambah tautan** and **Upload file**; **Upload file** opens the FilePond box.
- Saved text and link patterns are edited in place: clicking anywhere in the card opens it for editing (clicking the link itself still opens the link); **Batal ubah** drops the change. A changed pattern is saved as a new pattern replacing the old one, so it gets the same checks and moves to the end of the list. File patterns cannot be edited, only removed and uploaded again.
- Any saved pattern can be marked **Hapus** and unmarked with **Batal hapus** before saving.
- Uploads use FilePond (drag and drop or pick, with preview and progress). The product photo accepts JPEG, PNG and WebP; pattern files also accept PDF; anything else is refused with a message. Product photos are shrunk in the browser before upload: longest side at most 1600 px, saved as JPEG at quality 85. Pattern files are uploaded unchanged, so small stitches stay readable. Removing an uploaded file in FilePond also deletes it from storage.
- A saved photo is shown with **Hapus foto**; choosing a new photo replaces it. Save stays off while an upload is running.
- Show the calculated product price and its breakdown. Shipping is not part of it.

### F5. Shipping services
- Add, edit, delete and list services: name, description, price.
- Yarn, material and shipping lists can be searched by name.

### F6. Product gallery
- Show every product with its photo, name and price.
- Search by product name.
- Gallery cards use the same tile as "Produk terlaris" on the dashboard (pink, yellow and green tiles in turn, rounded photo, serif name), showing the product name and price.

### F7. Orders
- Add, edit, delete and list orders: customer name, contact, optional address, one or more products with quantities. The list can be searched by customer name.
- **Daftar / Kalender** switch (Kalender by default). Kalender shows one month of send dates in a grid with thin lines, Monday first: a blush weekday row, weekend dates in rose, days of the months before and after faded grey and not clickable, with arrows for the month before and after and **Hari ini**. Each day shows the customer names (up to 2, then "+n lagi") on desktop, and the number of orders on phones. Picking a day lists that day's order cards below. Search and the status filter apply to both views.
- The view, month and day are kept in the page address (`?tampilan=kalender&bulan=2027-01&tanggal=2027-01-24`). Opening an order carries them along, so **Batal**, **Simpan** and **Hapus** in the order form, and the browser back button, return to the same view, month and day. A wrong or missing value falls back to the calendar on today.
- The order list is sorted by send date, nearest first: today and later soonest first, then past orders, most recent first.
- Order cards follow the dashboard panel style: a lilac send-date tile (short month and day, "Jan 7"), the customer name, the products, the status menu (one neutral color for every status), then the shipping chip ("Tanpa ongkir" when none), the item count and the total. Clicking the card opens the order.
- Each product can be chosen once per order (raise the quantity instead): products used in another row are greyed out, and the server refuses duplicates.
- After creation, products and quantities cannot be changed. Customer details, shipping and the send date can.
- Deleting an order asks to confirm; it cannot be undone.
- In an existing order the **products come first**, above the status: each a row with photo, name, quantity and price. Clicking a product slides a read-only panel in from the right (full screen on phones), like a side peek: that product's big photo, quantity and price, yarn (rolls), materials and patterns (text, links, PDF links, pattern pictures shown whole). It shows the product as it is now, not as it was when ordered. A deleted product shows a note instead. Close with the X, Escape or a click beside the panel.
- **Catatan** (optional, up to 1000 characters) holds anything about the order, for example the yarn colors to use. It can be changed after the order is created.
- Shipping service is optional. Without one, shipping is Rp 0.
- Enter the estimated date the order can be sent to the customer.
- Enter the order date (today by default) and an optional deadline. Working hours per day is not asked: new orders count 1 hour per day; an older order saved with other hours keeps them in its time check.
- Show the estimated work time from the products, the time left until the deadline, and the result: "Lebih cepat", "Pas" or "Lebih lama", with the difference in days. "Lebih lama" is a warning and does not block saving. Without a deadline, only the work time is shown.
- Show product subtotal, shipping and order total.
- Product and shipping names, prices and processing times are copied into the order when they are added. Later changes to a product or service, or deleting it, do not alter existing orders.

### Required and optional fields

Forms mark optional fields with "(opsional)". Every other field is required, and the server checks it again.

| Form | Required | Optional |
|---|---|---|
| Yarn | type, brand, weight per roll, price per roll | none |
| Material | name, price per unit | none |
| Shipping | name, price | description |
| Product | name, processing time, hourly rate, profit %, at least 1 yarn with rolls | photo, materials, patterns |
| Order | customer name, contact, at least 1 product with quantity, estimated send date, order date (today) | address, note, shipping, deadline |

### F8. Dashboard (home page)
- The first page after login. Everything is for the logged-in user only.
- Layout follows [design-sample.html](design-sample.html). Desktop: a greeting row, then a main column and a 300px panel on the right. Mobile: everything in one column, the panel last.
- **Greeting:** "Halo, <business name>" (from Akun). The demo account, which has no profile, shows "Halo, Rajut Demo". An account without a business name yet shows "Halo!" and an **Isi nama usaha →** link to Akun. Under it the date ("Selasa, 22 Desember") and how many orders are to be sent in the next 7 days.
- **Income card** (blush, yarn-line pattern): **Pendapatan <month>** as the big number (order totals including shipping, by order date), a tag with the change from last month ("▲ 17% dari November"; hidden when last month had no income) and a tag with the number of orders this month. Stock problems are not on the dashboard; they show on the Galeri badge and the yarn cards.
- **Income chart** with **1 bln** (default), **6 bln** and **12 bln**. 1 bln: a bar per day of this month up to today, the best day in rose with its amount; days without income are small dots. 6 and 12 bln: a line per month, the current month marked. A dashed line shows the average. The title sums it up ("Desember: Rp 2,45 jt dalam 22 hari", "Rp 18,3 jt dalam 12 bulan"). The numbers are also in a hidden list for screen readers.
- **Income chart on phones** (chart box under 500px): drawn at the real screen width, so all text stays at its normal size. 1 bln shows a bar per week (1–7, 8–14, 15–21, 22–28, 29 to today) with each week's amount on top, and no average line; 12 bln labels every other month, always including the latest.
- **Produk terlaris:** the top 3 products by pieces ordered in the last 6 months (this month included), highest first. Only products still in the catalog count, so each card has its photo (square), name on one line, "N terjual" on the photo, and "<yarn> gulung · <hours> jam". Cards are sand, blush and sage. A yellow **Semua** tile right after the last product (desktop; with fewer than 3 products it fills the free space and reads "Lihat semua di Galeri produk →") and **Lihat galeri →** open the gallery. With no sales: a soft card with the yarn line icon on the yarn-line pattern, "Belum ada produk terjual" and **+ Tambah produk**.
- **Right panel:**
  - **Calendar** of the current month (weeks start on Monday) with ‹ › to change month. Past days are grey, today is a rose square, and a dot marks each day with an order to send (orders in Menunggu or Dikerjakan).
  - **Kirim 7 hari ke depan:** orders in Menunggu or Dikerjakan whose estimated send date is today up to 7 days ahead, soonest first. Each row: a colored date tile (day name and number), the customer, the first product (×quantity, "+N" for more products) and the shipping service. A lilac badge shows the count.
  - **Pesanan diproses:** all orders in Menunggu or Dikerjakan, oldest order date first. Each row: the customer's initial, name and first product, a 4-step bar (Menunggu, Dikerjakan, Dikirim, Selesai), and "Dikerjakan · Dipesan 16 Des". A blush badge shows the count.
  - Every row opens the order. On desktop the panel's top lines up with the income card and its bottom with the product cards, and it never scrolls: when the rows do not fit, rows come off the bottom (Pesanan diproses first, at least one row stays in each list) and **Lihat N lainnya →** (or **Lihat N kiriman lainnya →**) opens Pesanan. At most 5 rows per list.
  - Empty lists show a small soft box with a message and a link: "Tidak ada kiriman" (**Lihat pesanan →**) and "Belum ada pesanan diproses" (**+ Tambah pesanan**). The count badges and calendar dots are hidden then.
- Months and "today" use Indonesian time (WIB).

### F9. Account (`/akun`)
- Change business name and WhatsApp number. A user without a profile (made in the Supabase dashboard) is asked to fill it in.
- Change email: a confirmation link is sent to the new address; the email changes after it is opened.
- Change password: needs the current password.
- Delete account: needs the current password and a second confirmation. Deletes every file of the user, then the account and all its data: profile, yarn, materials, shipping, products, patterns, orders and their rows. Cannot be undone.
- The demo account sees no forms on its account page: only a short note that the shared demo account cannot be changed, and a **Daftar akun** button that signs out and opens sign-up.

### F10. Users (`/pengguna`, admin only)
- Lists every account as a card: role tag (Admin, Pengguna, Demo; "· Anda" on your own), email, business name, WhatsApp, sign-up date and last sign-in. Search by email, business name or WhatsApp.
- Click a card to open a pop-up: change the business name and WhatsApp number (same checks as F9; a name or number used by another account is refused), or **Hapus akun**.
- Deleting asks first, then removes the account's files, then the account and all its data, like F9. It cannot be undone.
- The demo account card opens too: an admin can set its business name and WhatsApp (its Beranda greeting then uses that name). **Hapus akun** is not shown for the demo account, and the database refuses to delete it. An admin cannot delete their own account here.
- For anyone who is not an admin the page does not exist (404), and the database functions refuse them (`NOT_ADMIN`).
- An admin cannot change email, password or role of other accounts here; that stays in the Supabase dashboard.

### F11. Public catalog (`/k/<business-name>`)
- Every account has one public link, made from the business name: lowercase, every run of other characters becomes "-" ("Rajutan Sari" → `/k/rajutan-sari`). Renaming the business changes the link; the old one then shows "not found". If two names give the same link, the older account's catalog opens.
- Anyone with the link can open it, signed in or not. It shows the business name, "Katalog rajutan · n produk", a pink "Cara pesan" box, a search box and every product (newest first) with its photo, name and estimated price (the product price from section 3). Products without a photo show a short colored box with an image icon.
- Layout like Pinterest: photos keep their own shape, placed left to right into columns. Phones: 2 columns, the price as a white label on the photo, the name under it. Desktop: 4 columns, name and "± price" under the photo.
- Buyers never see yarn, materials, hours, profit, patterns or orders: the database works out the price (`public_catalog`) and only product photos are readable without signing in.
- Clicking a product opens a pop-up (a sheet from the bottom on phones) with a preview of the order image, made on the server (`/k/<slug>/gambar/<product id>`, Next.js ImageResponse, then JPEG, about 180 KB; cached 5 minutes) so it looks and works the same in every phone browser: 1080 × 1350 with the photo, name, "Perkiraan harga", the price, the business name and "WA 0812-…".
- **Unduh gambar** downloads that image (.jpg) on every device. On phones that can share files, a second button **Simpan ke galeri atau bagikan** opens the phone's share menu (save to the photo gallery, or send straight to WhatsApp). Under the preview: "Kalau gambar tidak tersimpan, tekan lama gambar di atas, lalu pilih Simpan gambar." **Chat di WhatsApp** opens `wa.me/<number>` with the message "Halo <business>, saya mau pesan <product> (perkiraan Rp …). Gambarnya saya kirim di sini." WhatsApp links cannot carry a picture, so the buyer attaches the saved image.
- Demo account: only **Unduh gambar**; the pop-up says it is a sample catalog, a note says where the WhatsApp button would be, and the image shows "Katalog contoh" instead of a number.
- The owner gets the link in Galeri produk: **Bagikan katalog** (next to Tambah produk) opens a pop-up with the link, **Salin link** and **Buka katalog** (new tab).

### Loading screens
- While a page loads its data, the content area shows a spinner with "Memuat..."; the menu stays usable. This also happens inside a section, e.g. opening an order from the list, a product, or a new-item form.
- While something is saved or deleted, a loading screen covers the whole page so nothing is clicked twice: every add and edit form, deleting a product, order, yarn, material or shipping service, logging in, signing up, saving the account page, and deleting the account.
- Signing out has no loading screen; it takes under a second.

### User flows

Every flow the app supports, step by step. Messages are shown in Indonesian.

**Sign up** (`/daftar`)
1. Fill in business name, WhatsApp number, email, password and the password again, then **Daftar**.
2. Wrong or missing fields get a message under the field. A business name, WhatsApp number or email already used by another account gets "sudah dipakai akun lain" / "Email sudah terdaftar".
3. With email confirmation on: a "Cek email Anda" screen; the user opens the link, lands on the dashboard signed in. A used or expired link goes to `/login` with "Tautan tidak berlaku atau sudah dipakai".
4. With email confirmation off: straight to the dashboard.

**Log in** (`/login`)
1. Enter email and password, then **Masuk**; the dashboard opens.
2. Wrong details: "Email atau kata sandi salah". Email not confirmed yet: a message to open the confirmation link.
3. Links on the page: **Daftar akun baru** (sign-up) and **Coba demo**.
4. A signed-in user who opens `/login`, `/daftar` or `/demo` is sent to the dashboard. A signed-out visitor who opens any other page is sent to `/login`.

**Try the demo** (`/demo`)
1. The demo email is shown, read-only. There is no password field. **Masuk sebagai demo** signs in on the server and opens the dashboard with sample data.
2. If the server has no `DEMO_PASSWORD`, or it does not match the account, the page shows "Demo sedang tidak bisa dipakai. Coba lagi sebentar lagi." and the server log says which of the two it is.
3. Links on the page: **Daftar akun** and **Masuk dengan akun**.
4. A bar on every page says "Mode demo" and offers **Daftar** (sign out, open sign-up) and **Keluar** (sign out, back to `/login`).
5. The account page shows no forms, only a note and **Daftar akun** (sign out, open sign-up).

**Sign out**
- **Keluar** in Lainnya (mobile), in the profile menu at the bottom of the sidebar (desktop), or in the demo bar. Goes to `/login`.

**Add or edit yarn**
1. Bahan > Benang, then **Tambah benang** beside the search box, or click a yarn card. The form opens as its own page.
2. Optional: add a **Foto** of the yarn (cut to a small square). On an edit, **Hapus foto** removes the saved one.
3. Fill in the form, **Simpan**. Errors show under each field; the form keeps what was typed. On success the list opens.
4. **Batal** goes back to the list without saving.

**Add or edit material or shipping** (forms with few fields)
1. Bahan > Bahan or Lainnya > Ongkir, then **Tambah bahan** / **Tambah ongkir**, or click a card. The form opens in a pop-up over the list: a dialog in the center on desktop, a sheet from the bottom on mobile.
2. Fill in the form, **Simpan**. Errors show under each field inside the pop-up, which stays open. On success the pop-up closes and the list shows the change.
3. **Batal**, Escape or clicking outside closes it without saving (not while saving).

**Delete yarn, material or shipping**
1. Open the card's form (click the card), **Hapus** at the bottom (in the pop-up: bottom left; on phones Batal and Simpan share one row and Hapus is red text under them, e.g. "Hapus benang ini"), then confirm. The list opens again.
2. A yarn or material still used by a product is not deleted: "Tidak bisa dihapus karena masih dipakai produk."

**Add or edit a product**
1. Galeri, then **Tambah produk**, or open a product.
2. Fill in name, processing time, hourly rate and profit; pick yarns with rolls and optional materials with amounts. The sale price and its breakdown update while typing.
3. Optional: choose a photo; add patterns as text, links or uploaded files; edit or remove saved patterns.
4. **Simpan**. Errors show under each field. On success the gallery opens.

**Delete a product**
1. On the product page, **Hapus**, then confirm. The product, its patterns and files are deleted; existing orders keep its name and price.

**Create an order**
1. Pesanan, then **Tambah pesanan**.
2. Fill in customer, an optional note (for example the colors), pick products with quantities, optional shipping and dates. Totals and the time check ("Lebih cepat", "Pas", "Lebih lama") update while typing.
3. **Simpan**. On success the order list opens.

**Edit an order**
1. Open the order. Products and quantities are shown but locked; customer details, the note, shipping and dates can change. **Simpan**.

**Change an order's status**
1. Statuses, in order: **Menunggu** (gray, every new order), **Dikerjakan** (blue), **Dikirim** (yellow), **Selesai** (green). Any status can be picked at any time.
2. On the order card: the status pill at the top right is a dropdown; picking one saves at once without opening the order. If saving fails, the old status comes back with a short message under it.
3. In the order form (editing only): the **Status** field, saved with **Simpan**.
4. Changing the status does not change prices or dates.

**Filter orders by status**
1. Above the order cards: **Semua**, **Menunggu**, **Dikerjakan**, **Dikirim**, **Selesai**, each with how many orders it has. The chosen one is filled pink.
2. The filter works together with the search box. On mobile the buttons scroll sideways.

**Share the catalog and order from it**
1. Owner: Galeri produk, **Bagikan katalog**, then **Salin link** and send it (or **Buka katalog** to look first).
2. Buyer: open the link, search or scroll, click a product.
3. Wait for the image preview, **Unduh gambar**, then **Chat di WhatsApp**; WhatsApp opens with the message filled in, and the buyer attaches the image.
4. Demo catalog: steps 1–3 without WhatsApp.

**Delete an order**
1. Open the order (click its card), **Hapus pesanan** under the fields, then confirm with **Hapus** (or **Batal**).

**Change profile, email or password** (`/akun`, from the sidebar profile menu or Lainnya)
1. Each part has its own **Simpan** button and a green message on success.
2. Profile: business name and WhatsApp number; one already used by another account gets a message under the field.
3. Email: a link is sent to the new address; the email changes after it is opened.
4. Password: current password, new password twice. A wrong current password gets "Kata sandi salah".

**Delete the account**
1. On `/akun`, type the current password, **Hapus akun**, then confirm "Ya, hapus akun".
2. A wrong password stops it. Otherwise every file, then the account and all its data are deleted, and `/login` opens with "Akun dan semua data Anda sudah dihapus".
3. If deleting files fails, nothing else is deleted and the user can try again.

**Admin: manage users** (`/pengguna`)
1. Log in as an admin; Pengguna opens. The menu shows only Pengguna and Akun (mobile: plus Keluar).
2. Search by email, business name or WhatsApp. Click a card to open its pop-up.
3. Change business name or WhatsApp, **Simpan**. Errors show in the pop-up; on success it closes and the card shows the change.
4. Or **Hapus akun** (bottom left), then confirm. The account's files, then the account and all its data are deleted, and the card disappears. Not shown for your own account.
5. The demo card opens like the others, to change its business name and WhatsApp; it has no **Hapus akun**.

**Owner: set up accounts and roles** (Supabase dashboard, project craftoria)
1. Create an account in Authentication > Users > Add user (tick Auto Confirm User), or sign up in the app. Passwords are typed there by the owner, never put in code, chat or files.
2. A new account is a user. To make one an admin, run in the SQL Editor: `update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}' where email = '<email>';` The person signs out and in again for it to take effect.
3. To see all roles: `select email, coalesce(raw_app_meta_data ->> 'role', 'user') as role from auth.users order by created_at;` The dashboard has no role field of its own.
4. To set the demo password: in one SQL Editor run, remove the demo role, set the password with `extensions.crypt(...)`, and put the role back (the lock refuses a password change while the role is on). Then put the same password in `DEMO_PASSWORD` in `.env.local` and in Vercel, and restart or redeploy.


## 3. Calculation rules

```
yarn cost      = sum(rolls needed x price per roll)
material cost  = sum(quantity needed x price per unit)
labor cost     = processing hours x hourly rate
product price  = (yarn + material + labor) x (100 + profit %) / 100, then rounded up
order total    = sum(product price x quantity) + shipping price
```

- Money is whole rupiah. Round only the product price, at the end: first to the nearest rupiah, then up to the next Rp 100. A price already on a full Rp 100 stays the same.
- Rounding examples: 57,511 becomes 57,600; 57,500 stays 57,500.
- Shipping is not rounded.
- Profit applies to labor but not to shipping.

**Order time check**

```
work hours     = sum(product processing hours x quantity)
days needed    = work hours / working hours per day, rounded up
days available = deadline - order date
```

| Compare | Result |
|---|---|
| days needed < days available | Lebih cepat (faster) |
| days needed = days available | Pas (fits) |
| days needed > days available | Lebih lama (longer) |

- Every calendar day counts as a working day. The order date itself is not counted.
- Each order is checked on its own; work on other orders is not included.
- Example: 5 dolls x 2 h = 10 h. At 1 h per day that is 10 days. Ordered 4 January: deadline 16 January is 2 days faster, 14 January fits, 13 January is 1 day longer.

**Example**

| Item | Rp |
|---|---:|
| Yarn: 2 rolls at 15,000 per roll | 30,000 |
| Doll eyes: 2 x 500 | 1,000 |
| Labor: 2 h x 10,000 | 20,000 |
| Profit: 30% of 51,000 | 15,300 |
| **Product price** | **66,300** |
| Shipping (optional) | 10,000 |
| **Order total, 1 piece** | **76,300** |

## 4. Data model

Every table has an `id` (bigint) and `created_at`. Login accounts are held by Supabase Auth (`auth.users`): it keeps email unique and stores the password only as a hash. Business details are in `profiles`, one row per user.

`yarns`, `materials`, `shippings`, `products` and `orders` also have `user_id` (uuid): the owner of the row, filled in from the logged-in user and indexed. The other tables belong to the owner of their parent row.

Deleting an account (`delete_my_account()`) deletes the user's orders, then products, then the `auth.users` row; everything else is removed by cascade. Orders and products go first because their usage rows point to yarn and materials and would otherwise block the delete.

**Roles** are kept in `auth.users.raw_app_meta_data ->> 'role'` (`admin`, `demo`, or empty for user), which reaches the app in the login token. `app_role()` reads it in the database. A trigger (`lock_demo_account`) refuses any change of email, password or pending email change for a demo account; to change them, the owner first removes the role with SQL and puts it back afterwards (see the owner flow). Current accounts: demo@craftoria.test (demo), the owner's own account (user) and admin@craftoria.com (admin). Profile rules and `delete_my_account()` refuse the demo role, so the demo user cannot change its own profile; an admin can set it with `admin_save_profile` (since 1.32).

**orders.status**: text, one of `menunggu`, `dikerjakan`, `dikirim`, `selesai`, default `menunggu` (checked by the database).

**profiles**: `id` (uuid, the user's id, primary key), `business_name` (text, 1-100 characters, unique ignoring letter case), `whatsapp` (text, `62` followed by 8-13 digits, unique), `created_at`. Created by the database from the sign-up data in the same step as the account. Users read and change only their own row. `profile_conflicts(name, whatsapp)` tells sign-up and the account page which of the two another user already has, without saying who.

| Table | Column | Type | Notes |
|---|---|---|---|
| `yarns` | type | text | |
| | color | text | optional |
| | code | text | optional |
| | merk | text | |
| | weight_per_ball | int | grams in one roll, > 0; a detail only |
| | price_per_ball | int | per roll, >= 0 |
| | image | text | optional; storage path of the square thumbnail |
| `materials` | name | text | |
| | price | int | per unit, >= 0 |
| `shippings` | name | text | |
| | description | text | optional |
| | price | int | >= 0 |
| `products` | name | text | |
| | image | text | storage path |
| | processing_time | numeric | hours, >= 0 |
| | hour_rate | int | >= 0 |
| | percentage_profit | int | >= 0 |
| `product_yarns` | product_id | bigint | FK, unique with yarn_id |
| | yarn_id | bigint | FK |
| | amount | numeric | rolls per piece, > 0 |
| `product_materials` | product_id | bigint | FK, unique with material_id |
| | material_id | bigint | FK |
| | amount | numeric | > 0 |
| `patterns` | product_id | bigint | FK |
| | type | enum | image, pdf, text, link |
| | pattern | text | storage path, formatted text or URL |
| `orders` | customer_name | text | |
| | customer_contact | text | required |
| | customer_address | text | optional |
| | shipping_id | bigint | FK, optional, emptied if the service is deleted |
| | shipping_name | text | copied from the service, optional |
| | shipping_price | int | copied from the service, default 0 |
| | estimated_send_date | date | |
| | order_date | date | default today |
| | deadline | date | optional, not before order_date |
| | work_hours_per_day | numeric | > 0 and <= 24, default 1; the app always saves 1 (not in the form) |
| | notes | text | optional, up to 1000 characters |
| `order_items` | order_id | bigint | FK |
| | product_id | bigint | FK, emptied if the product is deleted |
| | product_name | text | copied from the product |
| | quantity | int | > 0 |
| | unit_price | int | copied product price |
| | processing_time | numeric | hours per piece, copied from the product |

**Deleting**

- Deleting a product also removes its pattern rows and its yarn and material selections.
- Stored files are deleted when their product or pattern is deleted, or when a photo is replaced.
- Deleting an order removes the order with its items.
- A product or shipping service used by an order can be deleted. The order keeps its copied names and prices.
- A yarn or material used by a product cannot be deleted; the app explains why.

## 5. Design

- **Logo:** a yarn ball. The mark is a cream yarn ball with wine stitch lines and a loose thread, on a wine square (#a00a3f) with round corners. It is the browser tab icon (`src/app/icon.svg`) and the phone home-screen icon (`src/app/apple-icon.tsx`, 180px PNG). Mark plus the name "Craftoria", dark wine (#520521), is the logo on the login, demo and sign-up pages (`Logo` in `src/components/logo.tsx`). The desktop menu shows the light version of the mark (rose ball on a blush square) and links to Beranda. The mobile menu shows no logo.
- **Wide screens:** pages fill the whole width (no maximum width). On the dashboard the chart gets wider but keeps its height, product photos stop growing taller at 256px (wider photos are cropped), and from 1536px the right panel is 340px.
- **Touch screens:** phones and tablets have no hover, so every link and button dims and shrinks a little while it is pressed. This shows the tap was felt. Desktops with a mouse keep their hover styles.
- **Phones:** every page fits the screen width and scrolls only up and down. Only rows meant to swipe, like the status filters on Pesanan, scroll sideways, without a visible scroll bar.
- **Small desktops (1024–1279px):** the whole page shows the 1280px layout scaled down (80% at 1024, in steps of 5%), so the menu, cards and right panel keep the same proportions as at 1280.
- **Sidebar (desktop):** a rose icon rail (design system), 96px wide, rounded, with 18px space around it; it stays in place while the page scrolls. The logo mark at the top, then icon buttons (48px, rounded): Beranda, Pesanan, Galeri produk; a thin line; then Benang, Bahan, Ongkir. An admin sees only Pengguna. The open page is a white button with a rose icon. Each button has its name for screen readers, and the name shows in a small dark label beside it on hover and keyboard focus. At the bottom, the account button opens a menu to the right with the email, **Akun** (**Buat akun** in the demo) and **Keluar**. Beranda (house), Pesanan (page), Galeri produk (four squares) and Benang (yarn ball) use the line icons from the design sample; the others are Remix icons.
- **Cards:** the Tremor Card everywhere, 16px padding on mobile and 24px on desktop (list cards keep their own compact rows).
- **Font:** design system pair, self-hosted with `next/font` (no request to Google from the browser): **DM Serif Display** (one weight, 400) for page and card titles (every h1 and h2), **Nunito Sans** for everything else. Fake bold is turned off, so the serif never looks smeared.
- **Text sizes:** the Tailwind sizes point at these styles, in px. Mobile keeps Apple's iOS sizes; desktop uses the design system's sizes:

| Style | Used for | Mobile (iOS) | Desktop (macOS) |
|---|---|---|---|
| Large Title | Page titles, sale price | 34 / 41 | 34 / 38 |
| Title 1 | Summary numbers, order total | 28 / 34 | 22 / 28 |
| Title 2 | (spare) | 22 / 28 | 20 / 26 |
| Title 3 | Question titles | 20 / 25 | 18 / 24 |
| Body | All other text, fields, buttons | 17 / 22 | 15 / 22 |
| Footnote | Hints, small labels, badges | 13 / 18 | 13 / 18 |

  Size / line height. On mobile, letter spacing follows Apple's tables. The dashboard uses the exact sizes of the design sample.
- **Components:** [Tremor](https://www.tremor.so/) (Tremor Raw, copied into `src/components/tremor`), with Remix icons. The dashboard chart is drawn as its own SVG to match the design sample.
- **Visual reference:** [design-sample.html](design-sample.html) is the design system: rose rail, blush and pastel tiles (sand, sage, lilac), soft rounded cards (tiles 22px, cards 26px), DM Serif Display with Nunito Sans, in light mode only. The dashboard and the menu follow it fully; the other pages pick up its fonts and colors and keep the Tremor layout below. [design-system.html](design-system.html) still shows the layout rules below, but its colors and fonts are out of date.
- **Lists:** always cards, never tables. Clicking anywhere on a card opens its form; there is no menu on cards, and **Hapus** lives in the form. Product cards lead with the photo. Order and user cards have a tag at the top (shipping name, role), small labels above values, and a footer split in two.
- **Price list cards:** yarn and material cards are colored tiles with the price as the big number (F3). Shipping cards (four per row on desktop) are tiles in lilac, sage and yellow in turn: the name and description on top, the price as the big number below.
- **Component style:** Tremor defaults. Features in Tremor examples that are not in this PRD, such as order status, filters and export, are not copied.

One app, the same features and data, with two layouts:

| Part | Mobile, under 1024px | Desktop admin, 1024px and up |
|---|---|---|
| Menu | 5 tabs at the bottom: Beranda, Galeri, Bahan, Pesanan, Lainnya | Sidebar on the left (see Sidebar below) |
| Product cards | 2 per row | 4 per row |
| Yarn, material, shipping and order cards | 1 per row | 3 per row |
| Forms | One column, full screen | Two columns, price always beside them |
| Small forms (material, shipping: 3 fields) | Sheet from the bottom | Dialog in the center, one column, title and a short hint at the top, Batal and Simpan below a line |
| Add button | Under the title and search box, full width | Beside the search box, top right of the list |
| Save button | Fixed at the bottom | Top right, with the page title; stays at the top while scrolling, and the price panel sticks just below it |
| Questions | Sheet from the bottom | Dialog in the center |

| Use | Color |
|---|---|
| Page background | white `#FFFFFF`, side menu `#F9FAFB` (gray-50) |
| Cards | white, border `#E5E7EB` (gray-200) |
| Headings and body text | `#111827` (gray-900) |
| Secondary text | `#6B7280` (gray-500), 4.8:1 on white |
| Accent: primary button (white text), links, desktop menu, focus ring, charts | Rose `#C1446A` (brand-500), 4.9:1 with white; links in small text use Rose dark `#9E2F52` (brand-600), 7.0:1 |
| Dashboard text and tints | Ink `#3B2A30`, muted `#715F64` (4.9:1 or more on every tint), lines `#F0DCD9`, field `#F7EFED`, blush `#FCE3E9`, sand `#FBF1E6`, sage `#E6EDDF`, lilac `#EFE7F6`, yellow tile `#F9D978` |
| Errors | Tremor error (red), always with text |

The accent is a full scale (`brand-50` to `brand-950`) around Rose `#C1446A` (100 is Blush, 200 is Pink), used wherever Tremor uses blue.

**Form details**
- Date fields: a box with a calendar icon showing the date in Indonesian ("Min, 27 Desember 2026") or "Pilih tanggal". Clicking anywhere in the box opens a calendar (react-day-picker) under or over it, with month and year menus, the chosen day in rose, and **Hari ini**; optional dates also get **Kosongkan**. Choosing a day closes it. The form sends YYYY-MM-DD.
- Lists of rows (yarns, materials, order products): the section title and the amount heading ("Jumlah (gulung)", "Jumlah") share one line, lined up with the columns below; each row has no label of its own on screen (screen readers still get one).
- FilePond boxes are compact: about 52px tall when empty, with text at the form's size. The product photo box is at most 384px wide; the pattern file box is full width. On a narrow phone both fill the width.
- Saved pattern cards turn light gray on hover to show they can be clicked.
- Every dropdown (yarn, material, product and shipping) can be searched: typing filters the list by every word in any order ("cokelat katun" finds "Katun susu Cokelat"); "Tidak ada yang cocok." when nothing matches. Choices that cannot be picked stay visible but greyed out. Works with keyboard and screen readers.
- Price fields (yarn price per roll, material price, shipping price, hourly rate) add commas while typing: 30,000 or 100,000. Only whole rupiah; the server removes the commas before checking. Prices shown elsewhere keep the Indonesian format (Rp 30.000).

## 6. Technical plan

- Next.js, TypeScript and Tailwind, hosted on Vercel
- Supabase for Postgres, login and file storage
- Vitest for unit tests

**Security**
- Row Level Security on every table: users read and write only their own rows. A product, order or usage row can only point to yarn, materials, products and shipping of the same user.
- Files are in a private bucket, in a folder named after the user id (`<user id>/<file>`), and shown through temporary links. Users can reach only their own folder.
- Validate all form input on the server.
- Files go directly from the browser to Supabase, so file limits are set on the storage bucket: JPEG, PNG, WebP and PDF only. Product photo: up to 10 MB when picked (then shrunk to a few hundred KB). Pattern files: up to 5 MB each, checked by FilePond and the upload code (`MAX_MB` in `src/lib/supabase/client.ts`); the bucket itself allows 10 MB. The product photo must be an image, not a PDF.
- Pattern text is shown as plain text, so nothing in it can run as code. Accept only `http` and `https` links.
- Secret keys live in environment variables, never in the code. The demo password is a server setting (`DEMO_PASSWORD`) and is never sent to the browser: `/demo` signs in on the server.
- Server settings (`.env.local` locally, Vercel > Settings > Environment Variables live): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DEMO_PASSWORD`, and optionally `DEMO_EMAIL` (default demo@craftoria.test). `.env.example` lists them without values. The Supabase URL and publishable key are public values (the browser receives them anyway), so `src/lib/supabase/env.ts` holds the craftoria project's values as fallbacks: a deploy works without them, and settings on the host override them. `DEMO_PASSWORD` is secret and has no fallback; on Vercel it is added as a Secret variable.
- Changing the password or deleting the account asks for the current password again.
- The role is read only from `app_metadata`, never from `user_metadata`, which users can edit themselves.
- Files are private, except product photos: anyone may open those (F11 catalog). Patterns and other files need the owner's session. The check function for this lives in the `private` schema, which the API does not expose.
- The public catalog function returns only the business name, WhatsApp (not for demo) and product name, photo and price; costs are worked out in the database.
- Every page sends security headers: no framing by other sites (`X-Frame-Options: DENY`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS for 2 years, camera/microphone/location off; `X-Powered-By` is not sent.
- Owner task: turn on leaked password protection in the Supabase dashboard (Authentication > Providers > Email), so passwords found in data leaks are refused.
- File types are checked four times: by the file picker, by FilePond, by the upload code and by the storage bucket.

## 7. Working rules

- Build only the features listed here and follow the design above.
- Update this PRD and its version history whenever a feature is added or changed.
- Write unit tests for each feature. At minimum: product price, order total, copied names and prices, price list cards, and the order time check.
- Never commit or push to git automatically.

## 8. Not in version 1

- Online shop with cart or payment, customer accounts (the public catalog only shows products and leads to WhatsApp)
- Order status, invoices, customer notifications
- Tracking reusable tools
- More than one photo per product
- Resetting a forgotten password from the app (it can be done in the Supabase dashboard)

## 9. Confirmed decisions

1. One order can contain several products.
2. Orders store a customer name, contact and address. The address is optional.
3. The estimated send date is typed in, not calculated from processing time.
4. Screen text is in Indonesian.

**Needed from the owner before coding**

- [ ] Supabase account
- [ ] Vercel account
- [ ] 3-5 real products (photo, yarn, materials, hours, hourly rate, profit) to test the prices

## 10. Version history

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-21 | First draft from the Notion design. Shipping moved from product price to the new Orders feature. |
| 0.2 | 2026-12-21 | Creating an order reduces stock and is refused when stock is short. Order products are locked after creation. Delete rules updated. |
| 0.3 | 2026-12-21 | Deleting an order asks whether to return its yarn and materials to stock. Orders record what they used. |
| 0.4 | 2026-12-21 | Section 9 confirmed. Orders store a required contact and an optional address. |
| 0.5 | 2026-12-21 | Product price rounds up to the next Rp 100. Purpose clarified: craft management, not a painting shop. |
| 1.0 | 2026-12-21 | Orders keep product and shipping names. File types limited and unused files deleted. Unneeded indexes removed. |
| 1.1 | 2026-12-21 | Design system added, with separate mobile and desktop admin layouts. All lists use cards. |
| 1.2 | 2026-12-21 | Orders compare the products' work time with the deadline: faster, fits or longer. |
| 1.3 | 2026-12-21 | Working hours per day default to 1. |
| 1.4 | 2026-12-22 | Several users, each with separate data: `user_id` on yarns, materials, shippings, products and orders; files in a folder per user. |
| 1.5 | 2026-12-22 | System font (San Francisco on iOS) instead of Comic Neue. Required and optional form fields listed. Pattern text is plain text with line breaks. |
| 1.6 | 2026-12-22 | Redesign with Tremor components: white and gray, pink accent, light mode only. New dashboard home page (F8); the gallery moves to its own menu item. |
| 1.7 | 2026-12-22 | Text sizes follow Apple's text styles: iOS sizes on mobile, macOS sizes on desktop. |
| 1.8 | 2026-12-22 | Public sign-up (`/daftar`) with business name and WhatsApp number in a new `profiles` table, both unique; separate demo login (`/demo`) with Daftar and Keluar; account page (F9) to change profile, email and password or delete the account with all its data and files; FilePond uploads with photo shrinking; loading screen while saving or deleting. Fixed: deleting a user with products used to fail. |
| 1.9 | 2026-12-22 | Every user flow written out step by step. Patterns: **Upload file** button opens FilePond; saved text and link patterns are edited by clicking the card. Yarn, material and order product choices can be picked once. Sticky Save on desktop. Row titles share one line with the amount heading. Page loading spinner, and the loading screen also on login, sign-up and account saves. Searches and the stock-conflict rule documented. Searchable dropdowns. Price fields add commas while typing. |
| 1.10 | 2026-12-22 | Yarn is counted in rolls (gulung) everywhere: stock, product usage and order usage; weight per roll is only a detail. Existing grams converted exactly. Gallery: only "Stok tidak cukup" gets a badge, on the photo. The add button moves from the sidebar to beside the search box. Yarn and material cards redesigned: big stock number, low and empty stock flagged. |
| 1.11 | 2026-12-22 | Material and shipping forms (3 fields each) open in a pop-up on their list instead of a separate page. Yarn, product and order forms stay full pages, as they have more fields. |
| 1.12 | 2026-12-22 | Three roles: admin, user and demo, set only by the owner. The demo account is locked in the database as well as the app: no profile, email or password change and no deletion. Fixed: dialogs slid in from the left; the pop-up form is one tidy column. |
| 1.13 | 2026-12-22 | Admin role manages users on /pengguna (edit business name and WhatsApp, delete with all data), checked in the database. Cards have no menu: click a card to open its form, where Hapus is. Stock cards are one compact row; yarn cards drop price and weight. |
| 1.14 | 2026-12-22 | Demo account page shows only a sign-up button instead of the account forms. |
| 1.15 | 2026-12-22 | Shipping cards no longer show the "Ongkir" tag. |
| 1.16 | 2026-12-22 | Demo login is one button; the demo password stays on the server. Removed "Demo belum disiapkan" and the word "sendiri" from the demo links. |
| 1.17 | 2026-12-22 | PRD brought up to date: demo login flow without a password field, admin user-management flow, owner flow for creating accounts, setting roles and the demo password, list of server settings. The demo login now logs why it fails on the server. |
| 1.18 | 2026-12-22 | Number fields no longer show the browser's up and down arrows. |
| 1.19 | 2026-12-22 | Shipping cards redesigned: name first, then price, then delivery time; no labels or footer. |
| 1.20 | 2026-12-22 | Shipping card name and price made bigger. Checked that orders keep their saved product and shipping names and prices when those change or are deleted. |
| 1.21 | 2026-12-22 | Shipping card name and price toned down so the name no longer looks like the page title. |
| 1.22 | 2026-12-22 | Order status (Menunggu, Dikerjakan, Dikirim, Selesai): changed from a dropdown on the order card or in the order form; status filter buttons with counts above the order list. |
| 1.23 | 2026-12-22 | Fixed: a saved PDF or image pattern in the product form could not be opened; its link now opens the file in a new tab. |
| 1.24 | 2026-12-22 | Mobile home shows only this month: one card with the month, income as the big number, and the order count (opens Pesanan). The other dashboard parts are desktop only. |
| 1.25 | 2026-12-22 | Mobile home also shows Produk terlaris, under the month card. |
| 1.26 | 2026-12-22 | Removed the "Produk tidak bisa dibuat" and "Benang kurang dari 1 gulung" cards from the dashboard. |
| 1.27 | 2026-12-22 | Product form: the photo is the first field, above name, working time, hourly rate and profit. |
| 1.28 | 2026-12-22 | Smaller upload boxes: about 52px tall with normal-size text; the photo box is at most 384px wide. |
| 1.29 | 2026-12-22 | Yarn ball logo: tab icon, phone icon, and logo in the sidebar and on the login, demo and sign-up pages. Sign-up heading is now "Daftar akun" under the logo. |
| 1.30 | 2026-12-22 | Live site fix: the Supabase URL and publishable key have built-in fallbacks, so the site runs on Vercel without those settings. |
| 1.31 | 2026-12-22 | Sidebar in Tremor's dashboard style: white, grouped menu, pink text for the open page, profile menu with Akun and Keluar at the bottom. Dashboard card padding evened out. |
| 1.32 | 2026-12-22 | Pages fill wide screens; the dashboard chart and photos keep a fixed height there. Admin can edit the demo account's business name and WhatsApp on Pengguna (not delete it). Restored F9, F10, loading screens and user flows, which an edit earlier in this version removed by mistake. Small desktops (1024–1279px) show the 1280px layout scaled down. Greeting always has a name: business name, "Rajut Demo" for the demo account, or "Halo!" with a link to fill it in. Design system from design-sample.html built in: DM Serif Display and Nunito Sans, rose color scale, desktop text 15px. Desktop menu is a rose icon rail. New dashboard: greeting, income card with change from last month, 1/6/12-month chart, top 3 products with photos, and a right panel with calendar, "Kirim 7 hari ke depan" and "Pesanan diproses" that matches the cards' height without scrolling. Upcoming sends now skip orders already Dikirim or Selesai. Mobile shows the whole dashboard in one column.  gallery cards match the Produk terlaris tiles; the Semua tile fills free space. Stock pages use colored tiles; demo gets Buat akun; menu icons from the design sample. |
| 1.33 | 2026-12-22 | Yarns can have a photo, cut to a small square thumbnail; it shows before the yarn name in the product form's yarn search. Order cards: one neutral color for the status menu, no progress bar. |
| 1.34 | 2026-12-23 | Stok benang: white cards with the yarn photo and the stock side by side on desktop (no empty space), a list with photos on phones. All date fields use a calendar (react-day-picker, in Indonesian) that opens when the whole field is clicked, with **Hari ini** and, for optional dates, **Kosongkan**. "Jam kerja per hari" removed from the order form; orders count 1 hour per day. |
| 1.35 | 2026-12-23 | No stock: yarn and materials are a price list that products pick from, so one product can be made in any color and a price changed once updates every product. Yarn color and code are optional. Orders no longer check, reduce or return stock; the gallery has no "Stok tidak cukup" badge. Orders get an optional **Catatan** (for example the colors). Menu "Stok" is now "Bahan". Shipping cards are lilac, yellow and sage tiles. |
| 1.36 | 2026-12-23 | Yarn has no color, code or photo; it is added and edited in a pop-up like Ongkir and shown as a lilac, blush or yellow tile. Material tiles are blush, sage and yellow. Shipping cards are four per row on desktop. |
| 1.37 | 2026-12-23 | Orders: a Daftar / Kalender switch; the calendar shows orders on their send date. The order list is sorted nearest send date first, and its date tile shows the month. |
| 1.38 | 2026-12-23 | The calendar is the default order view, with grid lines, faded days of the next and previous month, and rose weekend dates. Leaving an order (Batal, Simpan, Hapus or back) returns to the same view, month and day. |
| 1.39 | 2026-12-23 | Order detail: the products come first; clicking one opens a side panel with its photo, yarn, materials and patterns. |
| 1.40 | 2026-12-23 | Touch screens: links and buttons dim and shrink a little while pressed. |
| 1.41 | 2026-12-23 | Phones: income chart drawn at real size with weekly bars for 1 bln; pages no longer scroll sideways (order calendar fits). |
| 1.42 | 2026-12-23 | Phones: pop-up Hapus is red text under Batal and Simpan; the status filter row on Pesanan has no scroll bar. |
| 1.43 | 2026-12-23 | "Memuat..." also shows when opening a page inside a section (an order from the list, a product, a new-item form). |
| 1.44 | 2026-12-24 | F11 public catalog per account (`/k/<name>`): Pinterest layout, order image download, WhatsApp link (not for demo), Bagikan katalog in Galeri. |
| 1.45 | 2026-12-24 | Sign in again 12 hours after signing in; security headers on every page; catalog photo check moved to the private schema. |
| 1.46 | 2026-12-24 | Catalog Unduh gambar: share menu on phones, JPEG instead of PNG, long-press hint. |
| 1.47 | 2026-12-24 | Catalog: Unduh gambar is a plain download again, share is its own button; order image uses a fresh photo copy. |
| 1.48 | 2026-12-24 | Catalog order image is made on the server (it failed in phone browsers when made in the browser). |
| 1.49 | 2026-12-24 | Pattern files up to 5 MB each (product photos stay at 10 MB). |
