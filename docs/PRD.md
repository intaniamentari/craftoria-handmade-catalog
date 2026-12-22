# Craftoria PRD

Personal craft management: yarn and material stock, crochet products, selling prices and customer orders.

This is a private management tool for a crafting business. It is not a website for selling paintings, and customers do not use it.

- **Version:** 1.30 (ready for coding)
- **Date:** 2026-12-22
- **Users:** several crafters, each with their own separate data. There is no public storefront. Crafters sign up themselves; visitors can try a shared demo account.

## 1. Goals

1. Know what yarn and materials are in stock.
2. See at a glance which products can be made with that stock.
3. Get a correct selling price for every product.
4. Record orders, with optional shipping and an estimated send date, and reduce stock automatically.

## 2. Features

### F1. Login, sign-up and demo
- `/login`: email and password login with empty fields. Every page except login, sign-up and demo requires it.
- Several users. Each user sees and changes only their own yarn, materials, shipping services, products, orders and files.
- `/daftar` (sign-up): business name, WhatsApp number, email, password (at least 8 characters, typed twice). Business name (any letter case), WhatsApp number and email must not be used by another account. When email confirmation is on in Supabase, the user opens the link in the email first; the link comes back to `/auth/callback`.
- `/demo`: shows the demo email (read-only, `DEMO_EMAIL`, default demo@craftoria.test) and one **Masuk sebagai demo** button. There is no password field: the server signs in with `DEMO_PASSWORD`, so the password never reaches the browser. Links: **Daftar akun** and **Masuk dengan akun**. If `DEMO_PASSWORD` is not set, the button shows "Demo sedang tidak bisa dipakai." While signed in with the demo role, a bar on every page offers **Daftar** (sign out and go to sign-up) and **Keluar** (sign out).
- WhatsApp numbers may be typed as 0812…, +62 812… or 812…; they are stored as 62812….
- **Roles:** every account has one of three roles.
  - **user**: a crafter. Everyone who signs up gets this role.
  - **demo**: the shared demo account (demo@craftoria.test). It can use all features with the sample data, and from the demo bar it can sign out or go to sign-up to make a real account. It cannot change its business profile, email or password, and cannot be deleted. This is also enforced in the database, so it holds even outside the app.
  - **admin**: manages users only (F10). The menu shows just Pengguna and Akun, and signing in opens Pengguna. An admin has no craft data of their own.
  - The role is set only by the owner, with SQL or the Supabase dashboard (`app_metadata.role`). Users cannot choose or change their own role. No role means user.

### F2. Yarn stock
- Add, edit, delete and list yarns: type, color, code, brand (merk), weight per roll, price per roll, stock.
- Yarn is counted in rolls (gulung): stock, the amount a product needs and the amount an order uses. Parts of a roll are allowed (0.5 gulung). The weight per roll (gram) is only a detail of one roll and is not used in any calculation.
- If an order used the stock while the form was open, a changed stock is not saved: the app asks to reload the page. Other fields still save normally when the stock is left unchanged.

### F3. Material stock
- Add, edit, delete and list single-use materials, such as doll eyes and glue: name, price per unit, stock.
- Quantities may be decimals, so a product can use 0.1 of a bottle of glue.
- Reusable tools, such as needles and hooks, are not recorded here and do not affect price or availability.

### F4. Products
- Add, edit, delete and list products: name, one photo, processing time in hours (1.5 = 1 h 30 min), hourly rate, profit percentage.
- Form order: **Foto** first, then name, processing time, hourly rate and profit, then yarns, materials and patterns.
- Select one or more yarns, with the rolls needed for each (parts of a roll allowed, such as 0.2 gulung).
- Select zero or more materials, with the quantity needed for each.
- Each yarn and material can be chosen once per product: choices used in another row are greyed out in the list, and the server refuses duplicates ("Ada yang dipilih dua kali.").
- Selecting yarn or materials does not reduce stock. It is only used to check whether at least one piece can be made.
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
- A product appears in grey, with a red "Stok tidak cukup" badge at the top right of its photo, when stock cannot make one of it. Products that can be made get no badge. The text is needed because color alone is not accessible.
- The product page lists which yarns or materials are short, and by how much.

### F7. Orders
- Add, edit, delete and list orders: customer name, contact, optional address, one or more products with quantities. The list can be searched by customer name.
- Each product can be chosen once per order (raise the quantity instead): products used in another row are greyed out, and the server refuses duplicates.
- Creating an order reduces yarn and material stock by the amounts needed for all its products and quantities.
- An order cannot be created if any yarn or material is insufficient. The app lists what is short, and by how much.
- After creation, products and quantities cannot be changed. Customer details, shipping and the send date can.
- Deleting an order asks what to do with its yarn and materials: "Return to stock", "Do not return" or "Cancel". Nothing is preselected.
- Shipping service is optional. Without one, shipping is Rp 0.
- Enter the estimated date the order can be sent to the customer.
- Enter the order date (today by default), an optional deadline, and the working hours per day (1 by default).
- Show the estimated work time from the products, the time left until the deadline, and the result: "Lebih cepat", "Pas" or "Lebih lama", with the difference in days. "Lebih lama" is a warning and does not block saving. Without a deadline, only the work time is shown.
- Show product subtotal, shipping and order total.
- Product and shipping names, prices and processing times are copied into the order when they are added. Later changes to a product or service, or deleting it, do not alter existing orders.

### Required and optional fields

Forms mark optional fields with "(opsional)". Every other field is required, and the server checks it again.

| Form | Required | Optional |
|---|---|---|
| Yarn | type, color, code, brand, weight per roll, price per roll, stock in rolls | none |
| Material | name, price per unit, stock | none |
| Shipping | name, price | description |
| Product | name, processing time, hourly rate, profit %, at least 1 yarn with rolls | photo, materials, patterns |
| Order | customer name, contact, at least 1 product with quantity, estimated send date, order date (today), working hours per day (1) | address, shipping, deadline |

### F8. Dashboard (home page)
- The first page after login. Everything is for the logged-in user only.
- Summary cards for the current month: number of orders and income (order totals including shipping). Stock problems are not on the dashboard; they show on the Galeri badge and the yarn cards.
- Bar chart of income per month for the last 6 months, the current month included, grouped by order date.
- Upcoming sends: orders whose estimated send date is today or in the next 7 days, soonest first. The list does not look at the order status yet, so an order already marked Dikirim or Selesai still shows; past send dates are not shown.
- Best-selling products: pieces ordered per product name in the last 6 months, highest first, top 5.
- Months and "today" use Indonesian time (WIB).
- **Mobile (under 1024px)** shows two cards: first one for the current month (the month name, **Pendapatan** as the big number, and below a line the number of orders, which opens Pesanan), then **Produk terlaris**. The two summary cards, the chart and upcoming sends are shown on desktop only.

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
- The demo account card cannot be opened, and the database refuses changes to it. An admin cannot delete their own account here.
- For anyone who is not an admin the page does not exist (404), and the database functions refuse them (`NOT_ADMIN`).
- An admin cannot change email, password or role of other accounts here; that stays in the Supabase dashboard.

### Loading screens
- While a page loads its data, the content area shows a spinner with "Memuat..."; the menu stays usable.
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
- **Keluar** in Lainnya (mobile) or the sidebar (desktop), or in the demo bar. Goes to `/login`.

**Add or edit yarn**
1. Stok > Benang, then **Tambah benang** beside the search box, or click a yarn card. The form opens as its own page.
2. Fill in the form, **Simpan**. Errors show under each field; the form keeps what was typed. On success the list opens.
3. **Batal** goes back to the list without saving.

**Add or edit material or shipping** (forms with few fields)
1. Stok > Bahan or Lainnya > Ongkir, then **Tambah bahan** / **Tambah ongkir**, or click a card. The form opens in a pop-up over the list: a dialog in the center on desktop, a sheet from the bottom on mobile.
2. Fill in the form, **Simpan**. Errors show under each field inside the pop-up, which stays open. On success the pop-up closes and the list shows the change.
3. **Batal**, Escape or clicking outside closes it without saving (not while saving).

**Delete yarn, material or shipping**
1. Open the card's form (click the card), **Hapus** at the bottom (in the pop-up: bottom left), then confirm. The list opens again.
2. A yarn or material still used by a product or an order is not deleted: "Tidak bisa dihapus karena masih dipakai produk atau pesanan."

**Add or edit a product**
1. Galeri, then **Tambah produk**, or open a product.
2. Fill in name, processing time, hourly rate and profit; pick yarns with rolls and optional materials with amounts. The sale price and its breakdown update while typing.
3. Optional: choose a photo; add patterns as text, links or uploaded files; edit or remove saved patterns.
4. **Simpan**. Errors show under each field. On success the gallery opens.

**Delete a product**
1. On the product page, **Hapus**, then confirm. The product, its patterns and files are deleted; stock does not change; existing orders keep its name and price.

**Create an order**
1. Pesanan, then **Tambah pesanan**.
2. Fill in customer, pick products with quantities, optional shipping, dates and working hours. Totals and the time check ("Lebih cepat", "Pas", "Lebih lama") update while typing.
3. **Simpan**. If stock is short, the order is not saved and the app lists each short yarn or material and by how much. On success stock is reduced and the order list opens.

**Edit an order**
1. Open the order. Products and quantities are shown but locked; customer details, shipping and dates can change. **Simpan**.

**Change an order's status**
1. Statuses, in order: **Menunggu** (gray, every new order), **Dikerjakan** (blue), **Dikirim** (yellow), **Selesai** (green). Any status can be picked at any time.
2. On the order card: the status pill at the top right is a dropdown; picking one saves at once without opening the order. If saving fails, the old status comes back with a short message under it.
3. In the order form (editing only): the **Status** field, saved with **Simpan**.
4. Changing the status does not change stock, prices or dates.

**Filter orders by status**
1. Above the order cards: **Semua**, **Menunggu**, **Dikerjakan**, **Dikirim**, **Selesai**, each with how many orders it has. The chosen one is filled pink.
2. The filter works together with the search box. On mobile the buttons scroll sideways.

**Delete an order**
1. Open the order (click its card), **Hapus pesanan** under the fields. The question offers "Kembalikan ke stok", "Jangan kembalikan" and "Batal"; nothing is preselected.

**Change profile, email or password** (`/akun`, in the sidebar or Lainnya)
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
5. The demo card cannot be opened.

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
- A product can be made when every yarn and material it needs has enough stock for one piece. Each product is checked on its own, so two products may rely on the same stock.

**Stock rules**

- Order need, per yarn or material = sum(amount per piece x quantity) over every product in the order. Products that share a yarn are added together before checking.
- The order can be created only when stock >= order need for every yarn and material.
- Creating an order is the only action that reduces stock automatically. Deleting an order with "Return to stock" is the only action that adds it back. The user can still correct stock by hand, for example after buying yarn.
- Checking stock, reducing it and saving the order with its items happen in one database transaction: all of it succeeds or none of it does. Returning stock and deleting the order work the same way.
- Each order records the yarn and materials it used. A return uses those recorded amounts, even if the product was changed later.

Example: a doll needs 2 rolls and stock is 3 rolls. The gallery shows it as available. An order for 1 is created and leaves 1 roll; an order for 2 is refused because 1 roll is short.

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

**Roles** are kept in `auth.users.raw_app_meta_data ->> 'role'` (`admin`, `demo`, or empty for user), which reaches the app in the login token. `app_role()` reads it in the database. A trigger (`lock_demo_account`) refuses any change of email, password or pending email change for a demo account; to change them, the owner first removes the role with SQL and puts it back afterwards (see the owner flow). Current accounts: demo@craftoria.test (demo), the owner's own account (user) and admin@craftoria.com (admin). Profile rules and `delete_my_account()` refuse the demo role.

**orders.status**: text, one of `menunggu`, `dikerjakan`, `dikirim`, `selesai`, default `menunggu` (checked by the database).

**profiles**: `id` (uuid, the user's id, primary key), `business_name` (text, 1-100 characters, unique ignoring letter case), `whatsapp` (text, `62` followed by 8-13 digits, unique), `created_at`. Created by the database from the sign-up data in the same step as the account. Users read and change only their own row. `profile_conflicts(name, whatsapp)` tells sign-up and the account page which of the two another user already has, without saying who.

| Table | Column | Type | Notes |
|---|---|---|---|
| `yarns` | type | text | |
| | color | text | |
| | code | text | |
| | merk | text | |
| | weight_per_ball | int | grams in one roll, > 0; a detail only |
| | price_per_ball | int | per roll, >= 0 |
| | stock | numeric | rolls, >= 0 |
| `materials` | name | text | |
| | price | int | per unit, >= 0 |
| | stock | numeric | >= 0 |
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
| | work_hours_per_day | numeric | > 0 and <= 24, default 1 |
| `order_items` | order_id | bigint | FK |
| | product_id | bigint | FK, emptied if the product is deleted |
| | product_name | text | copied from the product |
| | quantity | int | > 0 |
| | unit_price | int | copied product price |
| | processing_time | numeric | hours per piece, copied from the product |
| `order_yarns` | order_id | bigint | FK, unique with yarn_id |
| | yarn_id | bigint | FK |
| | amount | numeric | rolls used by the order, > 0 |
| `order_materials` | order_id | bigint | FK, unique with material_id |
| | material_id | bigint | FK |
| | amount | numeric | total used by the order, > 0 |

**Deleting**

- Deleting a product also removes its pattern rows and its yarn and material selections. Stock does not change.
- Stored files are deleted when their product or pattern is deleted, or when a photo is replaced.
- Deleting an order removes only the order with its item and usage rows. Stock is returned only if the user chooses "Return to stock".
- A product or shipping service used by an order can be deleted. The order keeps its copied names and prices.
- A yarn or material used by a product or an order cannot be deleted; the app explains why.

## 5. Design

- **Logo:** a yarn ball. The mark is a cream yarn ball with wine stitch lines and a loose thread, on a wine square (#a00a3f) with round corners. It is the browser tab icon (`src/app/icon.svg`) and the phone home-screen icon (`src/app/apple-icon.tsx`, 180px PNG). Mark plus the name "Craftoria" in the system font, dark wine (#520521), is the logo at the top of the desktop sidebar and on the login, demo and sign-up pages (`Logo` in `src/components/logo.tsx`). The mobile menu shows no logo.
- **Font:** the device system font, like iOS: San Francisco on iPhone and Mac, Segoe UI on Windows, Roboto on Android. Nothing is downloaded.
- **Text sizes:** Apple's text styles (Human Interface Guidelines), with iOS sizes on mobile and macOS sizes on desktop, in px:

| Style | Used for | Mobile (iOS) | Desktop (macOS) |
|---|---|---|---|
| Large Title, bold | Page titles, sale price | 34 / 41 | 26 / 32 |
| Title 1 | Summary numbers, order total | 28 / 34 | 22 / 26 |
| Title 2 | (spare) | 22 / 28 | 17 / 22 |
| Title 3 | Question titles, app name in the sidebar | 20 / 25 | 15 / 20 |
| Body | All other text, fields, buttons | 17 / 22 | 13 / 16 |
| Footnote | Hints, small labels, badges | 13 / 18 | 11 / 14 |

  Size / line height. Letter spacing follows Apple's tables. On desktop the smallest text uses macOS Subheadline (11) instead of Footnote (10), which is too small to read on a web page.
- **Components:** [Tremor](https://www.tremor.so/) (Tremor Raw, copied into `src/components/tremor`), with Remix icons. Charts use Tremor BarChart and BarList.
- **Visual reference:** Tremor's own look: white cards, gray borders and text, in light mode only. Our pink `#BB0C4A` replaces Tremor's blue as the accent. [design-system.html](design-system.html) still shows the layout rules below, but its colors and fonts are out of date.
- **Lists:** always cards, never tables. Clicking anywhere on a card opens its form; there is no menu on cards, and **Hapus** lives in the form. Product cards lead with the photo. Shipping cards are simple, top to bottom: the name (20px, semibold, clearly smaller than the 30px page title); the price (18px, semibold, pink); then the description (delivery time) in gray, when there is one. Order and user cards have a tag at the top (shipping name, role), small labels above values, and a footer split in two.
- **Stock cards** (yarn and material) are one compact row: on the left the name with one line under it (yarn: code and brand; material: price per unit), on the right the stock as the big number with its unit under it ("3,4 / gulung"). Yarn cards show no price or weight. Problems stand out: a yarn under 1 roll gets a yellow left edge, yellow number and "Hampir habis"; any stock at 0 gets a red left edge, red number and "Habis". Stock that is fine has no badge. Materials are only flagged at 0, because their units differ.
- **Component style:** Tremor defaults. Features in Tremor examples that are not in this PRD, such as order status, filters and export, are not copied.

One app, the same features and data, with two layouts:

| Part | Mobile, under 1024px | Desktop admin, 1024px and up |
|---|---|---|
| Menu | 5 tabs at the bottom: Beranda, Galeri, Stok, Pesanan, Lainnya | Sidebar on the left |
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
| Accent: primary button (white text), links, active menu, focus ring, charts | `#BB0C4A` (brand-500), 6.4:1 with white |
| "Stok tidak cukup" and "Habis" badges, errors | Tremor error (red), always with text |
| "Hampir habis" badge | Tremor warning (yellow), always with text |

The accent is a full scale (`brand-50` to `brand-950`) around `#BB0C4A`, used wherever Tremor uses blue.

**Form details**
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
- Files go directly from the browser to Supabase, so file limits are set on the storage bucket: JPEG, PNG, WebP and PDF only, up to 10 MB each. The product photo must be an image, not a PDF.
- Pattern text is shown as plain text, so nothing in it can run as code. Accept only `http` and `https` links.
- Secret keys live in environment variables, never in the code. The demo password is a server setting (`DEMO_PASSWORD`) and is never sent to the browser: `/demo` signs in on the server.
- Server settings (`.env.local` locally, Vercel > Settings > Environment Variables live): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DEMO_PASSWORD`, and optionally `DEMO_EMAIL` (default demo@craftoria.test). `.env.example` lists them without values. The Supabase URL and publishable key are public values (the browser receives them anyway), so `src/lib/supabase/env.ts` holds the craftoria project's values as fallbacks: a deploy works without them, and settings on the host override them. `DEMO_PASSWORD` is secret and has no fallback; on Vercel it is added as a Secret variable.
- Changing the password or deleting the account asks for the current password again.
- The role is read only from `app_metadata`, never from `user_metadata`, which users can edit themselves.
- File types are checked four times: by the file picker, by FilePond, by the upload code and by the storage bucket.

## 7. Working rules

- Build only the features listed here and follow the design above.
- Update this PRD and its version history whenever a feature is added or changed.
- Write unit tests for each feature. At minimum: product price, order total, copied names and prices, stock availability, stock reduction, refusing an order when stock is short, the order time check, and deleting an order with and without returning stock.
- Never commit or push to git automatically.

## 8. Not in version 1

- Public shop, online payment, customer accounts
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
