// Initialize Dexie
const db = new Dexie('UniversalGuideDB');
db.version(1).stores({
    books: '++id, code, title, grade, subject, cost, price, stock',
    sales: '++id, timestamp, total, discount, profit, itemsCount'
});

// Utilities
const utils = {
    formatMoney: (amount) => 'Rs ' + parseFloat(amount).toFixed(2),
    formatDate: (timestamp) => {
        const d = new Date(timestamp);
        return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    },
    showToast: (message, type = 'success') => {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        const colors = {
            success: 'bg-emerald-600',
            error: 'bg-rose-500',
            warning: 'bg-amber-500'
        };
        const icons = {
            success: 'check-circle',
            error: 'x-circle',
            warning: 'warning'
        };
        
        toast.className = `${colors[type]} text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 toast-enter pointer-events-auto`;
        toast.innerHTML = `<i class="ph ph-${icons[type]} text-xl"></i><span class="text-sm font-medium">${message}</span>`;
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.replace('toast-enter', 'toast-leave');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },
    updateClock: () => {
        const now = new Date();
        document.getElementById('current-date-time').innerText = now.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'});
    }
};

// Main App Controller
const app = {
    init: () => {
        setInterval(utils.updateClock, 60000);
        utils.updateClock();
        
        // Initial setup
        app.navigate('dashboard');
        
        // Expose components
        dashboard.load();
        inventory.load();
        pos.load();
        reports.init();
    },
    
    navigate: (viewId) => {
        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(btn => {
            if(btn.dataset.target === viewId) {
                btn.classList.add('bg-brand-800', 'text-white');
                btn.classList.remove('text-brand-100');
            } else {
                btn.classList.remove('bg-brand-800', 'text-white');
                btn.classList.add('text-brand-100');
            }
        });
        
        // Update titles mapping
        const titles = {
            dashboard: 'Dashboard Overview',
            pos: 'Point of Sale',
            inventory: 'Inventory Management',
            reports: 'Sales Reports',
            settings: 'System Settings'
        };
        document.getElementById('page-title').innerText = titles[viewId] || viewId;
        
        // Hide all views
        document.querySelectorAll('.section-view').forEach(el => el.classList.remove('active'));
        // Show target view
        document.getElementById('view-' + viewId).classList.add('active');
        
        // Trigger view specific reloads
        if(viewId === 'dashboard') dashboard.load();
        if(viewId === 'inventory') inventory.renderList();
        if(viewId === 'pos') pos.renderProducts();
        if(viewId === 'reports') reports.load();
    }
};

// Dashboard Module
const dashboard = {
    load: async () => {
        const todayStart = new Date();
        todayStart.setHours(0,0,0,0);
        
        // Fetch stats
        const salesStats = await db.sales.where('timestamp').aboveOrEqual(todayStart.getTime()).toArray();
        const todayTotal = salesStats.reduce((sum, s) => sum + s.total, 0);
        const todayProfit = salesStats.reduce((sum, s) => sum + s.profit, 0);
        
        const books = await db.books.toArray();
        const lowStock = books.filter(b => b.stock < 10).length;
        
        // Update UI
        document.getElementById('dash-today-sales').innerText = utils.formatMoney(todayTotal);
        document.getElementById('dash-today-profit').innerText = utils.formatMoney(todayProfit);
        document.getElementById('dash-total-books').innerText = books.length;
        document.getElementById('dash-low-stock').innerText = lowStock;
        if(lowStock > 0) document.getElementById('dash-low-stock').classList.add('text-rose-500');
        
        // Recent Sales Table
        const recent = await db.sales.orderBy('timestamp').reverse().limit(5).toArray();
        const tbody = document.getElementById('dash-recent-sales-body');
        tbody.innerHTML = '';
        recent.forEach(sale => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="py-3 px-6 whitespace-nowrap">${utils.formatDate(sale.timestamp)}</td>
                <td class="py-3 px-6">${sale.itemsCount} items</td>
                <td class="py-3 px-6">${utils.formatMoney(sale.discount)}</td>
                <td class="py-3 px-6 font-semibold text-right">${utils.formatMoney(sale.total)}</td>
            `;
            tbody.appendChild(tr);
        });
    }
};

// Inventory Module
const inventory = {
    currentBooks: [],
    
    load: async () => {
        await inventory.renderList();
    },
    
    renderList: async () => {
        const search = document.getElementById('inv-search').value.toLowerCase();
        let query = db.books.orderBy('title');
        inventory.currentBooks = await query.toArray();
        
        if (search) {
            inventory.currentBooks = inventory.currentBooks.filter(b => 
                b.title.toLowerCase().includes(search) || 
                b.code.toLowerCase().includes(search)
            );
        }
        
        const tbody = document.getElementById('inventory-body');
        tbody.innerHTML = '';
        
        inventory.currentBooks.forEach(book => {
            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 transition";
            tr.innerHTML = `
                <td class="py-3 px-6 font-medium text-brand-900">${book.code}</td>
                <td class="py-3 px-6 font-semibold text-slate-800">${book.title}</td>
                <td class="py-3 px-6 text-slate-500">${book.grade || '-'} / ${book.subject || '-'}</td>
                <td class="py-3 px-6 text-right">${utils.formatMoney(book.cost)}</td>
                <td class="py-3 px-6 text-right font-medium">${utils.formatMoney(book.price)}</td>
                <td class="py-3 px-6 text-center"><span class="px-2 py-1 rounded text-xs font-semibold ${book.stock < 10 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}">${book.stock}</span></td>
                <td class="py-3 px-6 text-center">
                    <button onclick="inventory.editBook(${book.id})" class="text-blue-500 hover:text-blue-700 mr-3 transition"><i class="ph ph-note-pencil text-xl"></i></button>
                    <button onclick="inventory.deleteBook(${book.id})" class="text-rose-500 hover:text-rose-700 transition"><i class="ph ph-trash text-xl"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },
    
    openModal: () => {
        document.getElementById('book-form').reset();
        document.getElementById('book-id').value = '';
        document.getElementById('modal-title').innerText = 'Add New Book';
        const modal = document.getElementById('modal-inventory');
        modal.classList.remove('hidden');
        setTimeout(() => modal.classList.remove('opacity-0'), 10);
    },
    
    closeModal: () => {
        const modal = document.getElementById('modal-inventory');
        modal.classList.add('opacity-0');
        setTimeout(() => modal.classList.add('hidden'), 300);
    },
    
    saveBook: async (e) => {
        e.preventDefault();
        const id = document.getElementById('book-id').value;
        const book = {
            title: document.getElementById('book-title').value,
            code: document.getElementById('book-code').value,
            grade: document.getElementById('book-grade').value,
            subject: document.getElementById('book-subject').value,
            cost: parseFloat(document.getElementById('book-cost').value),
            price: parseFloat(document.getElementById('book-price').value),
            stock: parseInt(document.getElementById('book-stock').value)
        };
        
        try {
            if (id) {
                await db.books.update(parseInt(id), book);
                utils.showToast('Book updated successfully');
            } else {
                await db.books.add(book);
                utils.showToast('Book added successfully');
            }
            inventory.closeModal();
            inventory.renderList();
            pos.renderProducts();
        } catch (err) {
            utils.showToast('Error saving book: ' + err, 'error');
        }
    },
    
    editBook: async (id) => {
        const book = await db.books.get(id);
        if (book) {
            document.getElementById('book-id').value = book.id;
            document.getElementById('book-title').value = book.title;
            document.getElementById('book-code').value = book.code;
            document.getElementById('book-grade').value = book.grade || '';
            document.getElementById('book-subject').value = book.subject || '';
            document.getElementById('book-cost').value = book.cost;
            document.getElementById('book-price').value = book.price;
            document.getElementById('book-stock').value = book.stock;
            document.getElementById('modal-title').innerText = 'Edit Book';
            const modal = document.getElementById('modal-inventory');
            modal.classList.remove('hidden');
            setTimeout(() => modal.classList.remove('opacity-0'), 10);
        }
    },
    
    deleteBook: async (id) => {
        if (confirm('Are you sure you want to delete this book?')) {
            await db.books.delete(id);
            utils.showToast('Book deleted');
            inventory.renderList();
            pos.renderProducts();
        }
    }
};

// POS Module
const pos = {
    cart: [],
    
    load: () => {
        document.getElementById('pos-search').addEventListener('input', pos.renderProducts);
        pos.renderProducts();
    },
    
    renderProducts: async () => {
        const search = document.getElementById('pos-search').value.toLowerCase();
        let books = await db.books.toArray();
        if (search) {
            books = books.filter(b => b.title.toLowerCase().includes(search) || b.code.toLowerCase().includes(search));
        }
        
        const grid = document.getElementById('pos-products-grid');
        grid.innerHTML = '';
        
        books.forEach(book => {
            const outOfStock = book.stock <= 0;
            const div = document.createElement('div');
            div.className = `bg-white p-4 rounded-2xl shadow-sm border ${outOfStock ? 'border-rose-200 opacity-60' : 'border-slate-100 hover:shadow-md hover:border-brand-300 cursor-pointer'} transition-all flex flex-col h-full relative group`;
            if(!outOfStock) div.onclick = () => pos.addToCart(book);
            
            div.innerHTML = `
                <div class="h-24 bg-slate-50 rounded-xl mb-3 flex items-center justify-center text-slate-300 group-hover:bg-brand-50 group-hover:text-brand-300 transition-colors">
                    <i class="ph ph-book-open text-4xl"></i>
                </div>
                <div class="flex-1">
                    <p class="text-xs text-brand-600 font-bold tracking-wide mb-1">${book.code}</p>
                    <h4 class="font-semibold text-slate-800 text-sm leading-tight mb-2 line-clamp-2">${book.title}</h4>
                    <p class="text-xs text-slate-500">${book.grade || ''} ${book.subject || ''}</p>
                </div>
                <div class="mt-3 flex justify-between items-end border-t border-slate-100 pt-3">
                    <span class="font-bold text-brand-600">${utils.formatMoney(book.price)}</span>
                    <span class="text-xs font-semibold ${outOfStock ? 'text-rose-500' : 'text-slate-400 bg-slate-100 px-2 py-1 rounded'}">Stk: ${book.stock}</span>
                </div>
            `;
            grid.appendChild(div);
        });
    },
    
    addToCart: (book) => {
        if(book.stock <= 0) {
            utils.showToast('Product out of stock!', 'error');
            return;
        }
        const existing = pos.cart.find(i => i.id === book.id);
        if (existing) {
            if (existing.qty >= book.stock) {
                utils.showToast('Not enough stock available', 'warning');
                return;
            }
            existing.qty++;
        } else {
            pos.cart.push({ ...book, qty: 1 });
        }
        pos.renderCart();
    },
    
    updateCartItem: (id, change) => {
        const item = pos.cart.find(i => i.id === id);
        if (item) {
            const newQty = item.qty + change;
            if (newQty <= 0) {
                pos.cart = pos.cart.filter(i => i.id !== id);
            } else if (newQty > item.stock) {
                utils.showToast('Cannot exceed available stock', 'warning');
            } else {
                item.qty = newQty;
            }
            pos.renderCart();
        }
    },
    
    renderCart: () => {
        const container = document.getElementById('cart-items');
        if (pos.cart.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center h-full text-slate-400 gap-2 opacity-50 relative top-1/2 -translate-y-1/2">
                    <i class="ph ph-shopping-bag text-5xl mb-2"></i>
                    <p class="text-sm font-medium">Cart is empty</p>
                </div>`;
            pos.updateTotals();
            return;
        }
        
        container.innerHTML = '';
        pos.cart.forEach(item => {
            const div = document.createElement('div');
            div.className = "flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm mb-2 hover:border-slate-200 transition";
            div.innerHTML = `
                <div class="flex-1 pr-2">
                    <h5 class="text-sm font-bold text-slate-800 leading-tight">${item.title}</h5>
                    <p class="text-xs text-brand-600 font-medium">${utils.formatMoney(item.price)}</p>
                </div>
                <div class="flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-100">
                    <button onclick="pos.updateCartItem(${item.id}, -1)" class="w-6 h-6 rounded bg-white text-slate-600 shadow-sm hover:bg-slate-200 flex items-center justify-center font-bold">-</button>
                    <span class="text-sm font-bold w-6 text-center text-slate-800">${item.qty}</span>
                    <button onclick="pos.updateCartItem(${item.id}, 1)" class="w-6 h-6 rounded bg-white text-slate-600 shadow-sm hover:bg-slate-200 flex items-center justify-center font-bold">+</button>
                </div>
            `;
            container.appendChild(div);
        });
        pos.updateTotals();
    },
    
    updateTotals: () => {
        const subtotal = pos.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        let discount = parseFloat(document.getElementById('cart-discount-input').value) || 0;
        
        if (discount > subtotal) {
            discount = subtotal;
            document.getElementById('cart-discount-input').value = discount;
        }
        
        const total = subtotal - discount;
        
        document.getElementById('cart-subtotal').innerText = utils.formatMoney(subtotal);
        document.getElementById('cart-total').innerText = utils.formatMoney(total);
        
        pos.calculateBalance();
        
        const btn = document.getElementById('checkout-btn');
        if(pos.cart.length === 0) {
            btn.classList.add('opacity-50', 'pointer-events-none');
        } else {
            btn.classList.remove('opacity-50', 'pointer-events-none');
        }
    },
    
    calculateBalance: () => {
        const subtotal = pos.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        const discount = parseFloat(document.getElementById('cart-discount-input').value) || 0;
        const total = subtotal - discount;
        const paid = parseFloat(document.getElementById('cart-paid-input').value) || 0;
        const balance = paid > total ? paid - total : 0;
        document.getElementById('cart-balance').innerText = utils.formatMoney(balance);
        if(balance > 0) document.getElementById('cart-balance').classList.replace('text-slate-600', 'text-rose-500');
        else document.getElementById('cart-balance').classList.replace('text-rose-500', 'text-slate-600');
    },

    clearCart: () => {
        pos.cart = [];
        document.getElementById('cart-discount-input').value = 0;
        document.getElementById('cart-paid-input').value = '';
        pos.renderCart();
    },
    
    checkout: async () => {
        if(pos.cart.length === 0) return;
        
        const subtotal = pos.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        const discount = parseFloat(document.getElementById('cart-discount-input').value) || 0;
        const total = subtotal - discount;
        
        // Calculate total profit
        const discountRatio = subtotal > 0 ? (discount / subtotal) : 0; // Distribute discount proportionally to calculate profit accurately
        let profit = 0;
        const cartItemsCopy = [];

        try {
            await db.transaction('rw', db.books, db.sales, async () => {
                for (let item of pos.cart) {
                    // deduct stock
                    const book = await db.books.get(item.id);
                    await db.books.update(item.id, { stock: book.stock - item.qty });
                    
                    // calculate item profit
                    const itemRevenue = (item.price * item.qty) * (1 - discountRatio);
                    const itemCost = item.cost * item.qty;
                    profit += (itemRevenue - itemCost);
                    
                    cartItemsCopy.push({
                        bookId: item.id,
                        title: item.title,
                        price: item.price,
                        qty: item.qty,
                        total: item.price * item.qty
                    });
                }
                
                const sale = {
                    timestamp: new Date().getTime(),
                    total: total,
                    discount: discount,
                    profit: profit,
                    itemsCount: pos.cart.reduce((sum, i) => sum + i.qty, 0),
                    itemsDetail: cartItemsCopy
                };
                
                const saleId = await db.sales.add(sale);
                
                // Print receipt
                pos.printReceipt(saleId, cartItemsCopy, subtotal, discount, total, document.getElementById('cart-paid-input').value || 0);
            });
            
            utils.showToast('Transaction Completed successfully!');
            pos.clearCart();
            app.navigate('dashboard'); // Refresh dashboard
            app.navigate('pos'); // Return to POS
            pos.renderProducts();
            
        } catch (err) {
            utils.showToast('Transaction failed: ' + err, 'error');
        }
    },
    
    printReceipt: (saleId, items, subtotal, discount, total, paid) => {
        document.getElementById('receipt-id').innerText = saleId;
        document.getElementById('receipt-date-time').innerText = new Date().toLocaleString();
        
        let itemsHtml = '';
        items.forEach(item => {
            itemsHtml += `<tr><td>${item.title.substring(0,12)}</td><td>${item.qty}</td><td class="text-right">${item.total.toFixed(2)}</td></tr>`;
        });
        document.getElementById('receipt-items').innerHTML = itemsHtml;
        
        document.getElementById('receipt-subtotal').innerText = subtotal.toFixed(2);
        document.getElementById('receipt-discount').innerText = discount.toFixed(2);
        document.getElementById('receipt-total').innerText = total.toFixed(2);
        
        const paidAmt = parseFloat(paid);
        document.getElementById('receipt-paid').innerText = paidAmt ? paidAmt.toFixed(2) : total.toFixed(2);
        document.getElementById('receipt-balance').innerText = paidAmt > total ? (paidAmt - total).toFixed(2) : "0.00";
        
        window.print();
    }
};

// Reports Module
const reports = {
    init: () => {
        document.getElementById('report-date-filter').valueAsDate = new Date();
    },
    
    load: async () => {
        const dateInput = document.getElementById('report-date-filter').value;
        if(!dateInput) return;
        
        const start = new Date(dateInput);
        start.setHours(0,0,0,0);
        const end = new Date(dateInput);
        end.setHours(23,59,59,999);
        
        const sales = await db.sales.where('timestamp').between(start.getTime(), end.getTime()).toArray();
        const salesDesc = sales.reverse();
        
        const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
        const totalProfit = sales.reduce((sum, s) => sum + s.profit, 0);
        
        document.getElementById('report-total-sel').innerText = utils.formatMoney(totalSales);
        document.getElementById('report-profit-sel').innerText = utils.formatMoney(totalProfit);
        document.getElementById('report-count-sel').innerText = sales.length;
        
        const tbody = document.getElementById('report-history-body');
        tbody.innerHTML = '';
        
        salesDesc.forEach(sale => {
            const itemsSummary = sale.itemsDetail ? sale.itemsDetail.map(i => `${i.qty}x ${i.title}`).join(', ') : `${sale.itemsCount} items`;
            
            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 transition";
            tr.innerHTML = `
                <td class="py-3 px-6 font-medium">#${sale.id}</td>
                <td class="py-3 px-6">${utils.formatDate(sale.timestamp)}</td>
                <td class="py-3 px-6 text-xs max-w-[200px] truncate" title="${itemsSummary}">${itemsSummary}</td>
                <td class="py-3 px-6 text-right">${utils.formatMoney(sale.discount)}</td>
                <td class="py-3 px-6 text-right font-bold text-slate-800">${utils.formatMoney(sale.total)}</td>
                <td class="py-3 px-6 text-right font-semibold text-emerald-600">${utils.formatMoney(sale.profit)}</td>
                <td class="py-3 px-6 text-center">
                    <button onclick="reports.deleteReceipt(${sale.id})" class="text-rose-500 hover:text-rose-700 transition" title="Delete Bill & Restore Stock"><i class="ph ph-trash text-xl"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    deleteReceipt: async (id) => {
        if (confirm('Are you sure you want to delete this bill? This will restore the sold items back to inventory.')) {
            try {
                await db.transaction('rw', db.books, db.sales, async () => {
                    const sale = await db.sales.get(id);
                    if (!sale) throw new Error('Sale not found');
                    
                    if (sale.itemsDetail) {
                        for (let item of sale.itemsDetail) {
                            let book;
                            if (item.bookId) {
                                book = await db.books.get(item.bookId);
                            } else {
                                const books = await db.books.where('title').equals(item.title).toArray();
                                if(books.length > 0) book = books[0];
                            }
                            
                            if (book) {
                                await db.books.update(book.id, { stock: book.stock + item.qty });
                            }
                        }
                    }
                    
                    await db.sales.delete(id);
                });
                utils.showToast('Bill deleted and stock restored successfully!');
                reports.load();
                // trigger dashboard refresh quietly
                dashboard.load(); 
                pos.renderProducts();
            } catch (err) {
                utils.showToast('Failed to delete bill: ' + err, 'error');
            }
        }
    },

    exportCSV: async () => {
        const dateInput = document.getElementById('report-date-filter').value;
        const start = new Date(dateInput);
        start.setHours(0,0,0,0);
        const end = new Date(dateInput);
        end.setHours(23,59,59,999);
        
        const sales = await db.sales.where('timestamp').between(start.getTime(), end.getTime()).toArray();
        
        let csv = 'Receipt ID,Date,Time,Total Items,Discount,Total Amount,Profit\n';
        sales.forEach(s => {
            const d = new Date(s.timestamp);
            csv += `${s.id},${d.toLocaleDateString()},${d.toLocaleTimeString()},${s.itemsCount},${s.discount},${s.total},${s.profit}\n`;
        });
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Universal_Guide_Sales_${dateInput}.csv`;
        a.click();
    }
};

// Settings Module / Export Import
const settingsM = {
    exportData: async () => {
        try {
            const books = await db.books.toArray();
            const sales = await db.sales.toArray();
            const data = { books, sales, exportDate: new Date().toISOString() };
            
            const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `UniversalGuide_Backup_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            utils.showToast('Database exported successfully');
        } catch (err) {
            utils.showToast('Export failed: ' + err, 'error');
        }
    },
    
    importData: (event) => {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if(data.books && data.sales) {
                    if(confirm(`Are you sure you want to import this backup? This will REPLACE all current data. Backup items: ${data.books.length} Books, ${data.sales.length} Sales.`)) {
                        await db.transaction('rw', db.books, db.sales, async () => {
                            await db.books.clear();
                            await db.sales.clear();
                            await db.books.bulkAdd(data.books);
                            await db.sales.bulkAdd(data.sales);
                        });
                        utils.showToast('Database imported successfully!');
                        // Reload data
                        app.navigate('dashboard');
                    }
                } else {
                    utils.showToast('Invalid backup file format.', 'error');
                }
            } catch (err) {
                utils.showToast('Import failed: ' + err, 'error');
            }
            event.target.value = ''; // Reset file input
        };
        reader.readAsText(file);
    }
};

// Start app
window.onload = app.init;
