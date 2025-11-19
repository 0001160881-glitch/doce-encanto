const products = [
    { id: 1, name: "Brigadeiro Gourmet", price: 4.50, image: "https://placehold.co/300x200/593d3b/FFF?text=Brigadeiro" },
    { id: 2, name: "Cupcake de Morango", price: 12.00, image: "https://placehold.co/300x200/ff8fa3/FFF?text=Cupcake" },
    { id: 3, name: "Bolo de Pote", price: 15.90, image: "https://placehold.co/300x200/f4a261/FFF?text=Bolo+de+Pote" },
    { id: 4, name: "Macarons (3 unid)", price: 22.50, image: "https://placehold.co/300x200/a8dadc/000?text=Macarons" },
    { id: 5, name: "Torta de Limão", price: 18.00, image: "https://placehold.co/300x200/e9c46a/000?text=Torta+Limao" },
    { id: 6, name: "Donut Recheado", price: 9.50, image: "https://placehold.co/300x200/d62828/FFF?text=Donut" }
];

let cart = [];

const grid = document.getElementById('menu-grid');
const cartBtn = document.getElementById('cart-btn');
const cartModal = document.getElementById('cart-modal');
const closeBtn = document.querySelector('.close-btn');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotalElement = document.getElementById('cart-total-price');
const cartCountElement = document.getElementById('cart-count');
const checkoutBtn = document.getElementById('checkout-btn');
const cartStep1 = document.getElementById('cart-step-1');
const pixArea = document.getElementById('pix-area');
const qrCodeImg = document.getElementById('qr-code-img');
const pixTotalValue = document.getElementById('pix-total-value');
const pixCodeText = document.getElementById('pix-code-text');
const confirmPaymentBtn = document.getElementById('confirm-payment-btn');

function renderProducts() {
    grid.innerHTML = products.map(product => `
        <div class="card">
            <img src="${product.image}" alt="${product.name}">
            <h3>${product.name}</h3>
            <span class="price">${formatCurrency(product.price)}</span>
            <button class="btn-add" onclick="addToCart(${product.id})">
                Adicionar <i class="fa-solid fa-plus"></i>
            </button>
        </div>
    `).join('');
}

function addToCart(id) {
    const product = products.find(p => p.id === id);
    cart.push(product);
    updateCartUI();
}

function updateCartUI() {
    cartCountElement.innerText = cart.length;
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-msg">Seu carrinho está vazio :(</p>';
    } else {
        cartItemsContainer.innerHTML = cart.map((item, index) => `
            <div class="cart-item">
                <span>${item.name}</span>
                <span>
                    ${formatCurrency(item.price)} 
                    <button onclick="removeFromCart(${index})" title="Remover item">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </span>
            </div>
        `).join('');
    }
    const total = cart.reduce((acc, item) => acc + item.price, 0);
    cartTotalElement.innerText = formatCurrency(total);
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartUI();
}

function formatCurrency(value) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

class PixPayload {
    constructor(name, key, city, txId, amount) {
        this.name = name;
        this.key = key;
        this.city = city;
        this.txId = txId;
        this.amount = amount.toFixed(2);
    }
    formatField(id, value) {
        const size = value.length.toString().padStart(2, "0");
        return `${id}${size}${value}`;
    }
    getCRC16(payload) {
        let crc = 0xFFFF;
        let polynomial = 0x1021;
        for (let i = 0; i < payload.length; i++) {
            crc ^= payload.charCodeAt(i) << 8;
            for (let j = 0; j < 8; j++) {
                if ((crc & 0x8000) !== 0) {
                    crc = (crc << 1) ^ polynomial;
                } else {
                    crc = crc << 1;
                }
            }
        }
        return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, "0");
    }
    generate() {
        const payload = [
            this.formatField("00", "01"), 
            this.formatField("26", this.formatField("00", "BR.GOV.BCB.PIX") + this.formatField("01", this.key)),
            this.formatField("52", "0000"), 
            this.formatField("53", "986"),  
            this.formatField("54", this.amount), 
            this.formatField("58", "BR"),   
            this.formatField("59", this.name), 
            this.formatField("60", this.city), 
            this.formatField("62", this.formatField("05", this.txId)),
            "6304" 
        ].join("");
        return payload + this.getCRC16(payload);
    }
}

checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) {
        alert("Seu carrinho está vazio!");
        return;
    }
    const total = cart.reduce((acc, item) => acc + item.price, 0);
    const pixData = {
        name: "Gregorio Najera Bandera J",
        key: "+5531997314846",
        city: "SAO PAULO",
        txId: "qwPVdD8ffL"
    };
    const pixGenerator = new PixPayload(pixData.name, pixData.key, pixData.city, pixData.txId, total);
    const realPixCode = pixGenerator.generate();
    
    qrCodeImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(realPixCode)}`;
    pixTotalValue.innerText = formatCurrency(total);
    pixCodeText.value = realPixCode;

    cartStep1.style.display = 'none';
    pixArea.style.display = 'block';
});

function copyPix() {
    const copyText = document.getElementById("pix-code-text");
    copyText.select();
    copyText.setSelectionRange(0, 99999);
    navigator.clipboard.writeText(copyText.value).then(() => { alert("Pix copiado!"); });
}

function closeModal() {
    cartModal.style.display = 'none';
    setTimeout(() => {
        cartStep1.style.display = 'block';
        pixArea.style.display = 'none';
    }, 500);
}

cartBtn.addEventListener('click', () => cartModal.style.display = 'block');
closeBtn.addEventListener('click', closeModal);
window.onclick = (e) => { if (e.target == cartModal) closeModal(); };
confirmPaymentBtn.addEventListener('click', () => {
    alert("Pagamento Confirmado! (Simulação)");
    cart = [];
    updateCartUI();
    closeModal();
});

renderProducts();