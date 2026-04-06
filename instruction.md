# Project Document: Universal Guide POS System (v1.0)
# Target Brand: Universal Guide - "Your Path to Excellence"

## 1. Project Overview
A lightweight, browser-based Point of Sale (POS) system designed for a publishing house to manage direct sales, inventory, and reporting. The system must work offline and be accessible across multiple devices.

## 2. Business Requirements (Functional)

### A. Inventory Management
* **Product Entry:** Add, Edit, and Delete books.
* **Fields:** Book Title, ISBN/Code, Grade, Subject, Cost Price, Selling Price, and Stock Quantity.
* **Stock Tracking:** Automatically deduct stock when a sale is completed.

### B. Point of Sale (Sales Interface)
* **Search/Select:** Search books by name or scan a code.
* **Cart System:** Add multiple books to a cart, adjust quantities, and calculate discounts.
* **Payment Calculation:** Show Total, Discounted Amount, and Balance to be returned to the customer.
* **Receipt Generation:** Generate a digital receipt (Printable PDF or Thermal Print layout).

### C. Sales Reporting
* **Daily Sales:** Summary of today's total sales and profit.
* **History:** View past transactions with date and time filters.
* **Export:** Ability to export sales data as a CSV/Excel file.

### D. Multi-Device Support & Data Portability
* **Local Storage:** Data must be stored on the device using Dexie.js.
* **Backup/Sync:** A "Manual Sync" feature to Export the entire database as a `.json` file and Import it on another device to keep data consistent.

---

## 3. Technical Requirements (Stack)

### A. Frontend
* **HTML5:** Structure of the application.
* **Tailwind CSS:** For a modern, responsive, and mobile-friendly UI.
* **JavaScript (ES6+):** Application logic and state management.

### B. Database (Client-Side)
* **Dexie.js:** Wrapper for IndexedDB to handle local persistent storage.
* **Tables:**
    * `books`: id, title, code, grade, subject, cost, price, stock.
    * `sales`: id, timestamp, items (array), total, discount, profit.

### C. System Architecture
* **PWA (Progressive Web App):** The system must be installable on Mobile/Desktop via the browser so it works like a native app.
* **Responsive Design:** Optimized for both Laptops and Tablets/Mobiles.

---

## 4. UI/UX Guidelines
* **Theme:** Professional, clean, and fast-loading.
* **Navigation:** Sidebar for (Dashboard, POS, Inventory, Reports, Settings).
* **Feedback:** Toast notifications for "Success" (e.g., Sale Completed) and "Warnings" (e.g., Low Stock).

---

## 5. Development Roadmap (Instructions for AI/Developer)

1.  **Step 1:** Set up a single HTML file or a basic project structure with Tailwind CDN and Dexie.js library.
2.  **Step 2:** Initialize the Dexie database with `books` and `sales` tables.
3.  **Step 3:** Build the Inventory Management UI and CRUD operations.
4.  **Step 4:** Build the POS UI (Cart, Search, Checkout logic).
5.  **Step 5:** Implement Sales History and Dashboard summaries.
6.  **Step 6:** Add "Export Data" and "Import Data" buttons in Settings for multi-device manual syncing.
7.  **Step 7:** Add a Service Worker to make it a PWA for offline access.