// ==========================================
// 1. DATA AWAL (10 ITEM SEMBAKO, STOK 100 PCS)
// ==========================================
const initialProducts = [
    { id: "SMB01", nama: "Beras Premium 5kg", harga: 72000, satuan: "Karung", stok: 100 },
    { id: "SMB02", nama: "Minyak Goreng 2L", harga: 35000, satuan: "Pouch", stok: 100 },
    { id: "SMB03", nama: "Gula Pasir 1kg", harga: 17500, satuan: "Bungkus", stok: 100 },
    { id: "SMB04", nama: "Telur Ayam Negeri 1kg", harga: 28000, satuan: "Kg", stok: 100 },
    { id: "SMB05", nama: "Tepung Terigu 1kg", harga: 13000, satuan: "Bungkus", stok: 100 },
    { id: "SMB06", nama: "Mie Instan Goreng", harga: 3200, satuan: "Bungkus", stok: 100 },
    { id: "SMB07", nama: "Garam Dapur Beryodium", harga: 5000, satuan: "Bungkus", stok: 100 },
    { id: "SMB08", nama: "Kecap Manis 550ml", harga: 22000, satuan: "Pouch", stok: 100 },
    { id: "SMB09", nama: "Susu Kental Manis", harga: 12500, satuan: "Kaleng", stok: 100 },
    { id: "SMB10", nama: "Kopi Bubuk Hitam 165g", harga: 15000, satuan: "Bungkus", stok: 100 }
];

// Keranjang aktif (sementara sebelum checkout)
let cart = [];

// ==========================================
// 2. FUNGSI HELPER & LOCALSTORAGE
// ==========================================
function getProducts() {
    const data = localStorage.getItem("sembako_products");
    if (!data) {
        localStorage.setItem("sembako_products", JSON.stringify(initialProducts));
        return [...initialProducts];
    }
    return JSON.parse(data);
}

function saveProducts(products) {
    localStorage.setItem("sembako_products", JSON.stringify(products));
}

function getTransactions() {
    const data = localStorage.getItem("sembako_transactions");
    return data ? JSON.parse(data) : [];
}

function saveTransactions(transactions) {
    localStorage.setItem("sembako_transactions", JSON.stringify(transactions));
}

function formatRupiah(angka) {
    return "Rp " + angka.toLocaleString("id-ID");
}

// ==========================================
// 3. LOGIKA HALAMAN KASIR (index.html)
// ==========================================
function initKasirPage() {
    const productListEl = document.getElementById("productList");
    if (!productListEl) return; // Berhenti jika bukan halaman kasir

    renderProducts();
    populateProductDropdown();

    // Event Listener Form Tambah Manual (dengan Validasi)
    const formTambah = document.getElementById("formTambahManual");
    formTambah.addEventListener("submit", function (e) {
        e.preventDefault();
        const idBarang = document.getElementById("selectBarang").value;
        const qty = parseInt(document.getElementById("inputQty").value);
        const errorEl = document.getElementById("formError");

        // Validasi Form (Selection)
        if (!idBarang) {
            errorEl.textContent = "Silakan pilih produk sembako terlebih dahulu!";
            return;
        }
        if (isNaN(qty) || qty <= 0) {
            errorEl.textContent = "Jumlah (Qty) minimal 1 pcs!";
            return;
        }

        errorEl.textContent = "";
        addToCart(idBarang, qty);
        formTambah.reset();
        document.getElementById("inputQty").value = 1;
    });

    // Event Listener Hitung Kembalian Otomatis
    const inputBayar = document.getElementById("uangBayar");
    inputBayar.addEventListener("input", updateSummary);

    // Event Listener Reset Keranjang
    document.getElementById("btnResetCart").addEventListener("click", function () {
        cart = [];
        document.getElementById("uangBayar").value = "";
        document.getElementById("checkoutError").textContent = "";
        renderCart();
    });

    // Event Listener Checkout & Potong Stok Otomatis
    const formCheckout = document.getElementById("formCheckout");
    formCheckout.addEventListener("submit", function (e) {
        e.preventDefault();
        const checkoutError = document.getElementById("checkoutError");
        const totalBelanja = cart.reduce((sum, item) => sum + (item.harga * item.qty), 0);
        const uangBayar = parseInt(document.getElementById("uangBayar").value);

        // Validasi Checkout
        if (cart.length === 0) {
            checkoutError.textContent = "Keranjang belanja masih kosong!";
            return;
        }
        if (isNaN(uangBayar) || uangBayar < totalBelanja) {
            checkoutError.textContent = "Uang tunai kurang atau belum diisi!";
            return;
        }

        checkoutError.textContent = "";
        prosesTransaksi(totalBelanja, uangBayar);
    });

    // FITUR JQUERY: Live Search Katalog Barang
    $("#searchBarang").on("keyup", function () {
        const keyword = $(this).val().toLowerCase();
        $(".product-item").filter(function () {
            $(this).toggle($(this).text().toLowerCase().indexOf(keyword) > -1);
        });
    });
}

function renderProducts() {
    const products = getProducts();
    const container = document.getElementById("productList");
    container.innerHTML = "";

    // Looping produk
    products.forEach(item => {
        const isHabis = item.stok <= 0;
        const badgeClass = item.stok > 20 ? "badge-aman" : (item.stok > 0 ? "badge-menipis" : "badge-habis");

        const card = document.createElement("article");
        card.className = "product-item";
        card.innerHTML = `
            <div>
                <span class="product-code">${item.id}</span>
                <h3 class="product-name">${item.nama}</h3>
                <p class="product-price">${formatRupiah(item.harga)} / ${item.satuan}</p>
                <p class="product-stock">Stok: <span class="badge ${badgeClass}">${item.stok} pcs</span></p>
            </div>
            <button class="btn btn-primary" ${isHabis ? "disabled" : ""} onclick="addToCart('${item.id}', 1)">
                ${isHabis ? "Stok Habis" : "+ Tambah"}
            </button>
        `;
        container.appendChild(card);
    });
}

function populateProductDropdown() {
    const products = getProducts();
    const select = document.getElementById("selectBarang");
    select.innerHTML = '<option value="">-- Pilih Produk Sembako --</option>';

    products.forEach(item => {
        if (item.stok > 0) {
            const option = document.createElement("option");
            option.value = item.id;
            option.textContent = `${item.nama} (Stok: ${item.stok}) - ${formatRupiah(item.harga)}`;
            select.appendChild(option);
        }
    });
}

function addToCart(idBarang, qty) {
    const products = getProducts();
    const produk = products.find(p => p.id === idBarang);
    if (!produk) return;

    const existingItem = cart.find(c => c.id === idBarang);
    const totalQtyDiKeranjang = existingItem ? existingItem.qty + qty : qty;

    // Selection: Cek apakah stok mencukupi
    if (totalQtyDiKeranjang > produk.stok) {
        alert(`Stok ${produk.nama} tidak mencukupi! Sisa stok saat ini: ${produk.stok} pcs.`);
        return;
    }

    if (existingItem) {
        existingItem.qty += qty;
    } else {
        cart.push({
            id: produk.id,
            nama: produk.nama,
            harga: produk.harga,
            qty: qty
        });
    }

    renderCart();
    // Efek jQuery highlight ringan pada tabel keranjang
    $("#cartBody").fadeOut(100).fadeIn(150);
}

function removeFromCart(index) {
    cart.splice(index, 1);
    renderCart();
}

function renderCart() {
    const tbody = document.getElementById("cartBody");
    tbody.innerHTML = "";

    if (cart.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-text">Keranjang masih kosong</td></tr>';
        updateSummary();
        return;
    }

    cart.forEach((item, index) => {
        const subtotal = item.harga * item.qty;
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${item.nama}</td>
            <td>${item.qty}</td>
            <td>${formatRupiah(subtotal)}</td>
            <td><button class="btn btn-danger" style="padding: 0.25rem 0.5rem;" onclick="removeFromCart(${index})">X</button></td>
        `;
        tbody.appendChild(tr);
    });

    updateSummary();
}

function updateSummary() {
    const totalItem = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalBelanja = cart.reduce((sum, item) => sum + (item.harga * item.qty), 0);
    const uangBayar = parseInt(document.getElementById("uangBayar").value) || 0;
    const kembalian = uangBayar - totalBelanja;

    document.getElementById("totalItem").textContent = `${totalItem} pcs`;
    document.getElementById("totalBelanja").textContent = formatRupiah(totalBelanja);
    document.getElementById("uangKembalian").textContent = kembalian >= 0 ? formatRupiah(kembalian) : "Rp 0";
}

function prosesTransaksi(totalBelanja, uangBayar) {
    const products = getProducts();

    // 1. Potong stok barang otomatis sesuai qty yang dibeli
    cart.forEach(cartItem => {
        const productIndex = products.findIndex(p => p.id === cartItem.id);
        if (productIndex !== -1) {
            products[productIndex].stok -= cartItem.qty;
        }
    });
    saveProducts(products);

    // 2. Simpan catatan transaksi ke riwayat
    const transactions = getTransactions();
    const newTrx = {
        id: "TRX-" + Date.now().toString().slice(-6),
        waktu: new Date().toLocaleString("id-ID"),
        items: [...cart],
        totalQty: cart.reduce((sum, item) => sum + item.qty, 0),
        totalBelanja: totalBelanja,
        uangBayar: uangBayar,
        kembalian: uangBayar - totalBelanja
    };
    transactions.unshift(newTrx);
    saveTransactions(transactions);

    alert(`Transaksi Berhasil!\nID: ${newTrx.id}\nKembalian: ${formatRupiah(newTrx.kembalian)}\nStok barang telah otomatis diperbarui.`);

    // 3. Reset tampilan kasir
    cart = [];
    document.getElementById("uangBayar").value = "";
    renderCart();
    renderProducts();
    populateProductDropdown();
}

// ==========================================
// 4. LOGIKA HALAMAN KELOLA STOK (stok.html)
// ==========================================
function initStokPage() {
    const tabelStok = document.getElementById("tabelStokBody");
    if (!tabelStok) return;

    renderStokTable();
    populateRestockDropdown();

    // Form Tambah Stok (Validasi)
    const formRestock = document.getElementById("formRestock");
    formRestock.addEventListener("submit", function (e) {
        e.preventDefault();
        const idBarang = document.getElementById("restockSelect").value;
        const qtyTambah = parseInt(document.getElementById("restockQty").value);
        const msgEl = document.getElementById("restockMsg");

        if (!idBarang || isNaN(qtyTambah) || qtyTambah <= 0) {
            msgEl.textContent = "Pilih barang dan masukkan jumlah stok valid!";
            return;
        }

        msgEl.textContent = "";
        const products = getProducts();
        const produk = products.find(p => p.id === idBarang);
        if (produk) {
            produk.stok += qtyTambah;
            saveProducts(products);
            renderStokTable();
            populateRestockDropdown();
            formRestock.reset();
            alert(`Stok ${produk.nama} berhasil ditambah sebanyak ${qtyTambah} pcs!`);
        }
    });

    // Tombol Reset Stok ke 100 pcs
    document.getElementById("btnResetStok").addEventListener("click", function () {
        if (confirm("Kembalikan semua stok barang sembako menjadi 100 pcs?")) {
            localStorage.setItem("sembako_products", JSON.stringify(initialProducts));
            renderStokTable();
            populateRestockDropdown();
        }
    });
}

function renderStokTable() {
    const products = getProducts();
    const tbody = document.getElementById("tabelStokBody");
    tbody.innerHTML = "";

    products.forEach(item => {
        let statusBadge = '<span class="badge badge-aman">Stok Aman</span>';
        if (item.stok === 0) {
            statusBadge = '<span class="badge badge-habis">Habis</span>';
        } else if (item.stok <= 20) {
            statusBadge = '<span class="badge badge-menipis">Stok Menipis</span>';
        }

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${item.id}</strong></td>
            <td>${item.nama}</td>
            <td>${item.satuan}</td>
            <td>${formatRupiah(item.harga)}</td>
            <td><strong>${item.stok} pcs</strong></td>
            <td>${statusBadge}</td>
        `;
        tbody.appendChild(tr);
    });
}

function populateRestockDropdown() {
    const products = getProducts();
    const select = document.getElementById("restockSelect");
    select.innerHTML = '<option value="">-- Pilih Barang untuk Tambah Stok --</option>';

    products.forEach(item => {
        const opt = document.createElement("option");
        opt.value = item.id;
        opt.textContent = `${item.id} - ${item.nama} (Sisa: ${item.stok} pcs)`;
        select.appendChild(opt);
    });
}

// ==========================================
// 5. LOGIKA HALAMAN RIWAYAT (riwayat.html)
// ==========================================
function initRiwayatPage() {
    const tabelRiwayat = document.getElementById("tabelRiwayatBody");
    if (!tabelRiwayat) return;

    renderRiwayatTable();

    // jQuery Live Search Riwayat Transaksi
    $("#searchRiwayat").on("keyup", function () {
        const value = $(this).val().toLowerCase();
        $("#tabelRiwayatBody tr").filter(function () {
            $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1);
        });
    });

    // Hapus Semua Riwayat
    document.getElementById("btnHapusRiwayat").addEventListener("click", function () {
        if (confirm("Yakin ingin menghapus seluruh catatan riwayat transaksi?")) {
            localStorage.removeItem("sembako_transactions");
            renderRiwayatTable();
        }
    });
}

function renderRiwayatTable() {
    const transactions = getTransactions();
    const tbody = document.getElementById("tabelRiwayatBody");
    tbody.innerHTML = "";

    // Hitung Statistik Ringkasan
    const totalTrx = transactions.length;
    const totalBarang = transactions.reduce((sum, t) => sum + t.totalQty, 0);
    const totalOmzet = transactions.reduce((sum, t) => sum + t.totalBelanja, 0);

    document.getElementById("statJumlahTrx").textContent = totalTrx;
    document.getElementById("statBarangTerjual").textContent = `${totalBarang} pcs`;
    document.getElementById("statTotalOmzet").textContent = formatRupiah(totalOmzet);

    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-text">Belum ada transaksi tercatat.</td></tr>';
        return;
    }

    transactions.forEach(trx => {
        const rincian = trx.items.map(i => `${i.nama} (${i.qty}x)`).join(", ");
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${trx.id}</strong></td>
            <td>${trx.waktu}</td>
            <td>${rincian}</td>
            <td>${trx.totalQty} pcs</td>
            <td><strong>${formatRupiah(trx.totalBelanja)}</strong></td>
            <td>${formatRupiah(trx.uangBayar)} / <span class="text-success">${formatRupiah(trx.kembalian)}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// ==========================================
// 6. INISIALISASI SAAT HALAMAN DIMUAT
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    initKasirPage();
    initStokPage();
    initRiwayatPage();
});