
const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const products = [
    { id: 1, name: "iPhone 13", price: 6500000, emoji: "📱" },
    { id: 2, name: "iPhone 14", price: 7800000, emoji: "📱" },
    { id: 3, name: "Samsung A55", price: 4200000, emoji: "📱" },
    { id: 4, name: "Samsung S24", price: 9500000, emoji: "📱" },
    { id: 5, name: "Redmi Note 13", price: 2500000, emoji: "📱" },
    { id: 6, name: "Poco X6", price: 3100000, emoji: "📱" }
];

let cart = [];

function formatPrice(price) {
    return price.toLocaleString("uz-UZ") + " so‘m";
}

function displayProducts(items = products) {
    const container = document.getElementById("products");

    container.innerHTML = items.map(product => `
        <div class="product">
            <div class="phone">${product.emoji}</div>
            <h3>${product.name}</h3>
            <div class="price">${formatPrice(product.price)}</div>
            <button onclick="addToCart(${product.id})">
                Savatchaga qo‘shish
            </button>
        </div>
    `).join("");
}

function searchProducts() {
    const query = document
        .getElementById("search")
        .value.toLowerCase();

    const filtered = products.filter(product =>
        product.name.toLowerCase().includes(query)
    );

    displayProducts(filtered);
}

function addToCart(id) {
    const product = products.find(item => item.id === id);
    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    updateCart();

    if (tg.HapticFeedback) {
        tg.HapticFeedback.impactOccurred("light");
    }
}

function updateCart() {
    const count = cart.reduce(
        (sum, item) => sum + item.quantity, 0
    );

    document.getElementById("cart-count").textContent = count;

    const itemsContainer = document.getElementById("cart-items");

    itemsContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <span>${item.name} × ${item.quantity}</span>
            <span>${formatPrice(item.price * item.quantity)}</span>
            <button onclick="removeFromCart(${item.id})">✖</button>
        </div>
    `).join("");

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    document.getElementById("total").textContent =
        "Jami: " + formatPrice(total);
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    updateCart();
}

function showCart() {
    document.getElementById("cart-section").hidden = false;
    document.getElementById("cart-section").scrollIntoView({
        behavior: "smooth"
    });
}

function closeCart() {
    document.getElementById("cart-section").hidden = true;
}


async function orderNow() {
    if (cart.length === 0) {
        alert("Savatchangiz bo‘sh!");
        return;
    }

    if (!tg.initData) {
        alert("Telegram Mini App ichida oching!");
        return;
    }

    try {
        const response = await fetch(
            "https://mabile-shoping.onrender.com/api/order",
            
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    initData: tg.initData,
                    products: cart.map(item => ({
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price
                    }))
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Xatolik");
        }

        alert("Buyurtma Telegram adminiga yuborildi!");

        cart = [];
        updateCart();
        closeCart();

    } catch (error) {
        console.error(error);
        alert("Buyurtma yuborilmadi: " + error.message);
    }
}

displayProducts();
updateCart();
