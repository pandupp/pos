document.addEventListener('DOMContentLoaded', () => {

    // --- DATA BERSAMA & FUNGSI UTILITAS ---
    let products = JSON.parse(localStorage.getItem('products')) || [
        { id: 1, name: 'Kopi Susu', price: 18000, stock: 50 },
        { id: 2, name: 'Americano', price: 15000, stock: 45 },
        { id: 3, name: 'Latte', price: 20000, stock: 30 },
        { id: 4, name: 'Croissant', price: 12000, stock: 25 },
        { id: 5, name: 'Roti Bakar', price: 10000, stock: 40 },
    ];
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

    function saveData() {
        localStorage.setItem('products', JSON.stringify(products));
        localStorage.setItem('transactions', JSON.stringify(transactions));
    }

    function formatRupiah(number) {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
    }
    
    function formatTanggal(timestamp) {
        const date = new Date(timestamp);
        const options = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
        return date.toLocaleDateString('id-ID', options).replace(/\./g, ':');
    }

    // =================================================================
    // LOGIKA UNTUK HALAMAN POS (KASIR)
    // =================================================================
    if (document.getElementById('product-list')) {
        let cart = [];
        const productListEl = document.getElementById('product-list');
        const searchInputEl = document.getElementById('search-input');
        const cartSheet = document.getElementById('cart-bottom-sheet');
        const cartItemsListEl = document.getElementById('cart-items-list');
        const clearCartBtn = document.getElementById('clear-cart-btn');
        const cartItemCountEl = document.getElementById('cart-item-count');
        const cartTotalPriceEl = document.getElementById('cart-total-price');
        const checkoutButton = document.getElementById('checkout-button');
        const notificationEl = document.getElementById('notification');

        function showNotification(message) {
            notificationEl.textContent = message;
            notificationEl.classList.add('show');
            setTimeout(() => {
                notificationEl.classList.remove('show');
            }, 2500);
        }

        function renderProducts(searchTerm = '') {
            productListEl.innerHTML = '';
            const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
            if (filteredProducts.length === 0) {
                productListEl.innerHTML = `<p style="text-align: center; color: #888; grid-column: 1 / -1;">Produk tidak ditemukan.</p>`;
            }
            filteredProducts.forEach(product => {
                const productCard = document.createElement('div');
                productCard.className = 'product-card';
                productCard.innerHTML = `
                    <div class="product-name">${product.name}</div>
                    <div class="product-price">${formatRupiah(product.price)}</div>
                `;
                productCard.addEventListener('click', () => addToCart(product.id));
                productListEl.appendChild(productCard);
            });
        }

        function renderCartDetails() {
            cartItemsListEl.innerHTML = '';
            if (cart.length === 0) {
                cartItemsListEl.innerHTML = `<p style="text-align: center; color: #888;">Keranjang kosong.</p>`;
            } else {
                cart.forEach(item => {
                    const itemEl = document.createElement('div');
                    itemEl.className = 'cart-item-card';
                    itemEl.innerHTML = `
                        <div class="item-info">
                            <p class="item-name">${item.name}</p>
                            <p class="item-price">${formatRupiah(item.price)}</p>
                        </div>
                        <div class="item-controls">
                            <button class="control-btn decrease-btn" data-id="${item.id}">-</button>
                            <span class="item-quantity">${item.quantity}</span>
                            <button class="control-btn increase-btn" data-id="${item.id}">+</button>
                        </div>
                    `;
                    cartItemsListEl.appendChild(itemEl);
                });
            }
            updateCartSummary();
        }

        function updateCartSummary() {
            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

            cartItemCountEl.textContent = totalItems;
            cartTotalPriceEl.textContent = formatRupiah(total);
            checkoutButton.disabled = cart.length === 0;
        }

        function addToCart(productId, quantity = 1) {
            const product = products.find(p => p.id === productId);
            const cartItem = cart.find(item => item.id === productId);
            if (cartItem) {
                cartItem.quantity += quantity;
            } else {
                cart.push({ ...product, quantity: 1 });
            }
            if (cartItem && cartItem.quantity <= 0) {
                cart = cart.filter(item => item.id !== productId);
            }
            renderCartDetails();
        }

        function processCheckout() {
            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

            if (total > 0) {
                const newTransaction = { id: Date.now(), date: new Date().getTime(), items: cart, totalAmount: total, totalItems: totalItems };
                transactions.push(newTransaction);
                saveData();
                showNotification(`Transaksi berhasil!`);
                cart = [];
                renderCartDetails();
            }
        }
        
        searchInputEl.addEventListener('input', () => renderProducts(searchInputEl.value));
        checkoutButton.addEventListener('click', processCheckout);
        clearCartBtn.addEventListener('click', () => {
            if (cart.length > 0) {
                cart = [];
                renderCartDetails();
            }
        });

        cartItemsListEl.addEventListener('click', (e) => {
            const target = e.target;
            const id = parseInt(target.dataset.id);
            if (target.classList.contains('increase-btn')) {
                addToCart(id, 1);
            }
            if (target.classList.contains('decrease-btn')) {
                addToCart(id, -1);
            }
        });

        const handle = document.querySelector('.sheet-handle');
        handle.addEventListener('click', () => {
            cartSheet.classList.toggle('open');
        });

        renderProducts();
        renderCartDetails();
    }

    // =================================================================
    // LOGIKA UNTUK HALAMAN INVENTORY
    // =================================================================
    if (document.getElementById('inventory-list')) {
        const inventoryListEl = document.getElementById('inventory-list');
        const fabButton = document.querySelector('.fab');
        let productIdToDelete = null;
        const addModal = document.getElementById('add-product-modal');
        const addProductForm = document.getElementById('add-product-form');
        const editModal = document.getElementById('edit-product-modal');
        const editProductForm = document.getElementById('edit-product-form');
        const editProductId = document.getElementById('edit-product-id');
        const editProductName = document.getElementById('edit-product-name');
        const editProductPrice = document.getElementById('edit-product-price');
        const editProductStock = document.getElementById('edit-product-stock');
        const deleteModal = document.getElementById('confirm-delete-modal');
        const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
        const deleteConfirmText = document.getElementById('delete-confirm-text');
        const allCancelButtons = document.querySelectorAll('.cancel-btn');

        function renderInventory() {
            inventoryListEl.innerHTML = '';
            products.forEach(product => {
                const item = document.createElement('div');
                item.className = 'inventory-item';
                item.innerHTML = `
                    <div class="item-info">
                        <p class="item-name">${product.name}</p>
                        <span class="item-price">${formatRupiah(product.price)}</span>
                    </div>
                    <div class="item-actions">
                        <div class="item-stock">
                            <p>Stok: <strong>${product.stock}</strong></p>
                        </div>
                        <button class="action-btn edit" data-id="${product.id}"><i class="fas fa-pencil-alt"></i></button>
                        <button class="action-btn delete" data-id="${product.id}"><i class="fas fa-trash-alt"></i></button>
                    </div>
                `;
                inventoryListEl.appendChild(item);
            });
        }

        function showModal(modal) { modal.classList.remove('hidden'); }
        function hideAllModals() {
            document.querySelectorAll('.modal-overlay').forEach(modal => {
                modal.classList.add('hidden');
            });
        }

        addProductForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newProduct = { id: Date.now(), name: document.getElementById('product-name').value, price: parseInt(document.getElementById('product-price').value), stock: parseInt(document.getElementById('product-stock').value) };
            products.push(newProduct);
            saveData();
            renderInventory();
            hideAllModals();
            addProductForm.reset();
        });

        inventoryListEl.addEventListener('click', (e) => {
            const target = e.target.closest('.action-btn');
            if (!target) return;
            const id = parseInt(target.dataset.id);
            if (target.classList.contains('edit')) {
                const product = products.find(p => p.id === id);
                editProductId.value = product.id;
                editProductName.value = product.name;
                editProductPrice.value = product.price;
                editProductStock.value = product.stock;
                showModal(editModal);
            }
            if (target.classList.contains('delete')) {
                const product = products.find(p => p.id === id);
                productIdToDelete = id;
                deleteConfirmText.textContent = `Apakah Anda yakin ingin menghapus "${product.name}"?`;
                showModal(deleteModal);
            }
        });

        editProductForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = parseInt(editProductId.value);
            const productIndex = products.findIndex(p => p.id === id);
            if (productIndex > -1) {
                products[productIndex].name = editProductName.value;
                products[productIndex].price = parseInt(editProductPrice.value);
                products[productIndex].stock = parseInt(editProductStock.value);
            }
            saveData();
            renderInventory();
            hideAllModals();
        });

        confirmDeleteBtn.addEventListener('click', () => {
            products = products.filter(p => p.id !== productIdToDelete);
            saveData();
            renderInventory();
            hideAllModals();
        });

        fabButton.addEventListener('click', () => showModal(addModal));
        allCancelButtons.forEach(btn => btn.addEventListener('click', hideAllModals));
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.addEventListener('click', (e) => { if (e.target === modal) hideAllModals(); });
        });

        renderInventory();
    }
    
    // =================================================================
    // LOGIKA UNTUK HALAMAN RIWAYAT (DENGAN FUNGSI CETAK)
    // =================================================================
    if (document.getElementById('history-list')) {
        const historyListEl = document.getElementById('history-list');
        const detailModal = document.getElementById('history-detail-modal');
        const detailIdEl = document.getElementById('detail-id');
        const detailDateEl = document.getElementById('detail-date');
        const detailItemsListEl = document.getElementById('detail-items-list');
        const detailTotalEl = document.getElementById('detail-total');
        const printReceiptBtn = document.getElementById('print-receipt-btn');
        const allCancelButtons = document.querySelectorAll('.cancel-btn');
        let currentTransactionId = null;

        function showModal(modal) { modal.classList.remove('hidden'); }
        function hideAllModals() {
            document.querySelectorAll('.modal-overlay').forEach(modal => {
                modal.classList.add('hidden');
            });
        }

        function renderHistory() {
            historyListEl.innerHTML = '';
            if (transactions.length === 0) {
                historyListEl.innerHTML = `<p style="text-align: center; color: #888; padding: 20px;">Belum ada riwayat transaksi.</p>`;
                return;
            }
            const reversedTransactions = [...transactions].reverse();
            reversedTransactions.forEach(trx => {
                const item = document.createElement('div');
                item.className = 'history-item';
                item.dataset.id = trx.id;
                item.innerHTML = `
                    <div class="history-info">
                        <p class="history-date">${formatTanggal(trx.date)}</p>
                        <span class="history-items">${trx.totalItems} item</span>
                    </div>
                    <div class="history-total">
                        <p>${formatRupiah(trx.totalAmount)}</p>
                    </div>
                `;
                historyListEl.appendChild(item);
            });
        }

        function showHistoryDetail(transactionId) {
            currentTransactionId = transactionId;
            const trx = transactions.find(t => t.id === transactionId);
            if (!trx) return;

            detailIdEl.textContent = trx.id;
            detailDateEl.textContent = formatTanggal(trx.date);
            detailTotalEl.textContent = formatRupiah(trx.totalAmount);

            detailItemsListEl.innerHTML = '';
            trx.items.forEach(item => {
                const itemEl = document.createElement('div');
                itemEl.className = 'detail-item';
                itemEl.innerHTML = `
                    <span class="item-name">${item.name}</span>
                    <span class="item-qty-price">${item.quantity} x ${formatRupiah(item.price)}</span>
                `;
                detailItemsListEl.appendChild(itemEl);
            });

            showModal(detailModal);
        }

        function printReceipt() {
            const trx = transactions.find(t => t.id === currentTransactionId);
            if (!trx) return;

            // Membuat konten struk dalam bentuk HTML string
            let receiptContent = `
                <div id="receipt-container" style="width: 300px; font-family: 'Courier New', monospace; font-size: 12px; padding: 10px;">
                    <h3 style="text-align: center; margin: 0;">Nama Toko Anda</h3>
                    <p style="text-align: center; margin: 0; font-size: 10px;">Jalan Contoh No. 123, Kota Padang</p>
                    <hr style="border-top: 1px dashed #000; margin: 10px 0;">
                    <p>No: ${trx.id}</p>
                    <p>Tgl: ${formatTanggal(trx.date)}</p>
                    <hr style="border-top: 1px dashed #000; margin: 10px 0;">
            `;

            trx.items.forEach(item => {
                receiptContent += `
                    <div>${item.name}</div>
                    <div style="display: flex; justify-content: space-between;">
                        <span>${item.quantity} x ${formatRupiah(item.price)}</span>
                        <span>${formatRupiah(item.quantity * item.price)}</span>
                    </div>
                `;
            });
            
            receiptContent += `
                    <hr style="border-top: 1px dashed #000; margin: 10px 0;">
                    <div style="display: flex; justify-content: space-between; font-weight: bold;">
                        <span>TOTAL</span>
                        <span>${formatRupiah(trx.totalAmount)}</span>
                    </div>
                    <hr style="border-top: 1px dashed #000; margin: 10px 0;">
                    <p style="text-align: center; margin-top: 15px;">Terima kasih!</p>
                </div>
            `;

            // Buka jendela baru dan tulis konten struk
            const printWindow = window.open('', '', 'height=600,width=400');
            printWindow.document.write('<html><head><title>Struk</title>');
            printWindow.document.write('</head><body>');
            printWindow.document.write(receiptContent);
            printWindow.document.write('</body></html>');
            printWindow.document.close();
            printWindow.focus(); // Fokus ke jendela baru
            printWindow.print(); // Tampilkan dialog cetak
            printWindow.close(); // Tutup setelah selesai
        }

        historyListEl.addEventListener('click', (e) => {
            const target = e.target.closest('.history-item');
            if (target) {
                const trxId = parseInt(target.dataset.id);
                showHistoryDetail(trxId);
            }
        });

        printReceiptBtn.addEventListener('click', printReceipt);
        allCancelButtons.forEach(btn => btn.addEventListener('click', hideAllModals));
        detailModal.addEventListener('click', (e) => {
            if (e.target === detailModal) hideAllModals();
        });

        renderHistory();
    }
});
