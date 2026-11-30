
const API = "https://mabile-shoping.onrender.com";

let token = null;
let editingId = null;

const $ = id => document.getElementById(id);

async function api(path, options = {}) {
    const response = await fetch(API + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401) logout();
        throw new Error(data.error || "Server xatosi");
    }

    return data;
}

// LOGIN

$("login-form").addEventListener("submit", async event => {
    event.preventDefault();

    $("login-error").textContent = "Tekshirilmoqda...";

    try {
        const data = await api("/api/admin/login", {
            method: "POST",
            body: JSON.stringify({
                password: $("password").value
            })
        });

        token = data.token;

        $("password").value = "";
        $("login-screen").hidden = true;
        $("dashboard").hidden = false;

        await loadDashboard();

    } catch (error) {
        $("login-error").textContent = error.message;
    }
});

// LOGOUT

function logout() {
    token = null;
    $("dashboard").hidden = true;
    $("login-screen").hidden = false;
    $("password").value = "";
}

$("logout-btn").addEventListener("click", logout);

// DASHBOARD

async function loadDashboard() {
    await Promise.all([
        loadStats(),
        loadProducts(),
        loadOrders()
    ]);
}

async function loadStats() {
    const stats = await api("/api/admin/stats");

    $("orders-count").textContent = stats.orders;
    $("new-orders").textContent = stats.newOrders;
    $("revenue").textContent =
        Number(stats.revenue).toLocaleString("uz-UZ") + " so'm";
}

// PRODUCTS

$("product-form").addEventListener("submit", async event => {
    event.preventDefault();

    const product = {
        name: $("product-name").value.trim(),
        price: Number($("product-price").value),
        image_url: $("product-image").value.trim(),
        active: true
    };

    try {
        if (editingId) {
            await api("/api/admin/products/" + editingId, {
                method: "PUT",
                body: JSON.stringify(product)
            });
        } else {
            await api("/api/admin/products", {
                method: "POST",
                body: JSON.stringify(product)
            });
        }

        resetForm();
        await loadProducts();
        alert("Telefon saqlandi!");

    } catch (error) {
        alert(error.message);
    }
});

async function loadProducts() {
    const products = await api("/api/admin/products");

    $("products-list").replaceChildren();

    products.forEach(product => {
        const card = document.createElement("div");
        card.className = "admin-product";

        if (product.image_url) {
            const image = document.createElement("img");
            image.src = product.image_url;
            image.alt = product.name;
            card.appendChild(image);
        }

        const info = document.createElement("div");
        info.className = "admin-product-info";

        const name = document.createElement("strong");
        name.textContent = product.name;

        const price = document.createElement("p");
        price.textContent =
            Number(product.price).toLocaleString("uz-UZ") + " so'm";

        const state = document.createElement("p");
        state.textContent = product.active ? "Sotuvda" : "Yashirilgan";

        info.append(name, price, state);

        const actions = document.createElement("div");
        actions.className = "actions";

        const edit = document.createElement("button");
        edit.textContent = "Tahrirlash";
        edit.addEventListener("click", () => editProduct(product));

        const remove = document.createElement("button");
        remove.textContent = product.active ? "Yashirish" : "O'chirish";
        remove.className = "delete";
        remove.addEventListener("click", () => deleteProduct(product));

        actions.append(edit, remove);
        card.append(info, actions);
        $("products-list").appendChild(card);
    });
}

function editProduct(product) {
    editingId = product.id;

    $("product-name").value = product.name;
    $("product-price").value = product.price;
    $("product-image").value = product.image_url || "";

    $("form-title").textContent = "✏️ Telefonni tahrirlash";
    $("product-form").scrollIntoView({ behavior: "smooth" });
}

async function deleteProduct(product) {
    if (!confirm(product.active
        ? "Telefonni katalogdan yashirasizmi?"
        : "Telefonni qayta yashirasizmi?")) return;

    try {
        await api("/api/admin/products/" + product.id, {
            method: "DELETE"
        });

        await loadProducts();
    } catch (error) {
        alert(error.message);
    }
}

function resetForm() {
    editingId = null;
    $("product-form").reset();
    $("form-title").textContent = "➕ Yangi telefon qo‘shish";
}

$("cancel-edit").addEventListener("click", resetForm);

// ORDERS

const statusNames = {
    new: "Yangi",
    confirmed: "Tasdiqlangan",
    delivered: "Yetkazilgan",
    cancelled: "Bekor qilingan"
};

async function loadOrders() {
    const orders = await api("/api/admin/orders");

    $("orders-list").replaceChildren();

    if (!orders.length) {
        $("orders-list").textContent = "Hozircha buyurtmalar yo'q.";
        return;
    }

    orders.forEach(order => {
        const card = document.createElement("div");
        card.className = "admin-order";

        const info = document.createElement("div");
        info.className = "admin-product-info";

        const heading = document.createElement("strong");
        heading.textContent = "Buyurtma #" + order.id;

        const customer = document.createElement("p");
        customer.textContent = order.customer_name || "Mijoz";

        const items = document.createElement("p");
        items.textContent = (order.items || [])
            .map(item => `${item.name} × ${item.quantity}`)
            .join(", ");

        const total = document.createElement("p");
        total.textContent =
            Number(order.total).toLocaleString("uz-UZ") + " so'm";

        const status = document.createElement("span");
        status.className = "status";
        status.textContent = statusNames[order.status] || order.status;

        info.append(heading, customer, items, total, status);

        const select = document.createElement("select");

        Object.entries(statusNames).forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            option.selected = value === order.status;
            select.appendChild(option);
        });

        select.addEventListener("change", async () => {
            try {
                await api("/api/admin/orders/" + order.id, {
                    method: "PATCH",
                    body: JSON.stringify({ status: select.value })
                });

                await loadStats();
                await loadOrders();
            } catch (error) {
                alert(error.message);
            }
        });

        card.append(info, select);
        $("orders-list").appendChild(card);
    });
}
