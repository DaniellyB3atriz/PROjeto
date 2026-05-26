let produtos = [];
let carrinho = [];
let produtoAtual = null;

async function carregarProdutos() {
    try {
        const resposta = await fetch("produtos.json");
        produtos = await resposta.json();
        renderizarProdutos(produtos);
    } catch (erro) {
        console.error(erro);
    }
}

function calcularPrecoFinal(produto) {
    if (!produto.promocao || !produto.desconto) {
        return produto.preco;
    }

    return produto.preco * (1 - produto.desconto / 100);
}

function formatarPreco(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function montarPrecoProduto(produto) {
    const precoFinal = calcularPrecoFinal(produto);

    if (!produto.promocao || !produto.desconto) {
        return `<span>${formatarPreco(precoFinal)}</span>`;
    }

    return `
        <span class="preco-antigo">${formatarPreco(produto.preco)}</span>
        <span class="preco-promocional">${formatarPreco(precoFinal)}</span>
    `;
}

function renderizarProdutos(listaProdutos) {
    const container = document.getElementById("produtos-container");
    if (!container) return;
    
    container.innerHTML = "";

    listaProdutos.forEach(produto => {
        container.innerHTML += `
            <div class="box" onclick="abrirModal(${produto.id})">
                ${produto.promocao ? `<span class="badge-promocao">${produto.desconto}% OFF</span>` : ""}
                <div class="produto">
                    <img src="${produto.imagemCatalogo}" class="img-principal" alt="${produto.nome}">
                </div>
                <h3>${produto.nome}</h3>
                <div class="price">
                    ${montarPrecoProduto(produto)}
                </div>
                <button class="btn" aria-label="Adicionar ${produto.nome} ao carrinho" onclick="event.stopPropagation(); adicionarDiretoNoCarrinho(${produto.id})">
                    +
                </button>
            </div>
        `;
    });
}

/**FILTRO DE PRODUTOS */
function filtrar(categoria) {
    if (categoria === 'todos') {
        renderizarProdutos(produtos);
    } else {
        const produtosFiltrados = produtos.filter(p => p.categoria === categoria);
        renderizarProdutos(produtosFiltrados);
    }
    document.getElementById("products").scrollIntoView({ behavior: 'smooth' });
}

/**MODAL PRODUTOS */
function abrirModal(id) {
    const produto = produtos.find(p => p.id === id);
    if (!produto) return;

    produtoAtual = produto;
    
    document.getElementById("imagemProduto").src = produto.imagemPrincipal;
    document.getElementById("tituloProduto").innerText = produto.nome;
    document.querySelector(".produto-modal .preco").innerHTML = montarPrecoProduto(produto);
    
    document.getElementById("nomePersonalizado").value = "";
    document.getElementById("previewNome").innerText = "Seu Nome";
    document.getElementById("dont").checked = false;
    document.getElementById("nomePersonalizado").disabled = false;

    const miniaturasContainer = document.getElementById("miniaturas-container");
    miniaturasContainer.innerHTML = "";
    
    const fotos = produto.miniaturas || [produto.imagemPrincipal];
    fotos.slice(0,4).forEach(imgUrl => {
        miniaturasContainer.innerHTML += `<img src="${imgUrl}" onclick="mudarImagemPrincipal('${imgUrl}')" alt="Miniatura">`;
    });

    const coresContainer = document.getElementById("coresContainer");
    coresContainer.innerHTML = "";
    if (produto.variacoes && produto.variacoes.length > 0) {
        produto.variacoes.forEach(cor => {
            coresContainer.innerHTML += `
                <span class="cor" 
                      style="background-color: ${cor.cor}; width: 25px; height: 25px; display: inline-block; border-radius: 50%; cursor: pointer; border: 1px solid #ccc;" 
                      onclick="mudarImagemPrincipal('${cor.img}')" 
                      title="${cor.nome}">
                </span>`;
        });
    }

    document.getElementById("modal").style.display = "flex";
}

function fecharModal() {
    document.getElementById("modal").style.display = "none";
    produtoAtual = null;
}

function mudarImagemPrincipal(imgUrl) {
    document.getElementById("imagemProduto").src = imgUrl;
}

document.getElementById("nomePersonalizado").addEventListener("input", function() {
    const texto = this.value;
    document.getElementById("previewNome").innerText = texto.trim() !== "" ? texto : "Seu Nome";
});

document.getElementById("dont").addEventListener("change", function() {
    const inputNome = document.getElementById("nomePersonalizado");
    const preview = document.getElementById("previewNome");
    
    if (this.checked) {
        inputNome.value = "";
        inputNome.disabled = true;
        preview.innerText = "Sem personalização";
    } else {
        inputNome.disabled = false;
        preview.innerText = "Seu Nome";
    }
});


//Carrinho
const cartIcon = document.querySelector(".cart");
const closeCartBtn = document.querySelector(".cart-sidebar .close");

if (cartIcon) {
    cartIcon.addEventListener("click", () => document.body.classList.add("showCart"));
}
if (closeCartBtn) {
    closeCartBtn.addEventListener("click", () => document.body.classList.remove("showCart"));
}

function adicionarDiretoNoCarrinho(id) {
    const produto = produtos.find(p => p.id === id);
    if (!produto) return;

    const precoFinal = calcularPrecoFinal(produto);
    adicionarItemAoCarrinho(produto.nome, precoFinal, produto.imagemPrincipal || produto.imagemCatalogo, "Padrão", "");
    document.body.classList.add("showCart");
}

function adicionarCarrinho() {
    if (!produtoAtual) return;

    const imgConfigurada = document.getElementById("imagemProduto").src;
    const querPersonalizar = !document.getElementById("dont").checked;
    const nomeGravacao = document.getElementById("nomePersonalizado").value.trim();

    if (querPersonalizar && nomeGravacao === "") {
        alert("Por favor, digite o seu nome para a personalização ou marque a caixa 'Não quero personalizar'.");
        return;
    }

    const nomeFormatado = querPersonalizar ? `${produtoAtual.nome} (Personalizado)` : produtoAtual.nome;
    
    const precoFinal = calcularPrecoFinal(produtoAtual);
    adicionarItemAoCarrinho(nomeFormatado, precoFinal, imgConfigurada, "Configurado", nomeGravacao);
    fecharModal();
    document.body.classList.add("showCart");
}

function adicionarItemAoCarrinho(nome, preco, imagem, tipo, gravacao) {
    const idUnico = nome + "_" + gravacao; 
    const itemExistente = carrinho.find(item => item.idUnico === idUnico);

    if (itemExistente) {
        itemExistente.quantidade++;
    } else {
        carrinho.push({
            idUnico: idUnico,
            nome: nome,
            preco: preco,
            imagem: imagem,
            gravacao: gravacao,
            quantidade: 1
        });
    }
    atualizarCarrinhoUI();
}

function mudarQuantidade(idUnico, acao) {
    const item = carrinho.find(item => item.idUnico === idUnico);
    if (!item) return;

    if (acao === 'aumentar') {
        item.quantidade++;
    } else if (acao === 'diminuir') {
        item.quantidade--;
        if (item.quantidade <= 0) {
            carrinho = carrinho.filter(i => i.idUnico !== idUnico);
        }
    }
    atualizarCarrinhoUI();
}

function atualizarCarrinhoUI() {
    const cartCount = document.getElementById("cart-count");
    const cartItemsContainer = document.querySelector(".cart-items");
    const cartTotalPrice = document.getElementById("cart-total-price");
    
    const totalItens = carrinho.reduce((acc, item) => acc + item.quantidade, 0);
    const totalPreco = carrinho.reduce((acc, item) => acc + (item.preco * item.quantidade), 0);

    if (cartCount) cartCount.innerText = totalItens;
    if (cartTotalPrice) cartTotalPrice.innerText = totalPreco.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    if (!cartItemsContainer) return;
    cartItemsContainer.innerHTML = "";

    if (carrinho.length === 0) {
        cartItemsContainer.innerHTML = `<p class="cart-empty">Seu carrinho está vazio.</p>`;
        return;
    }

    carrinho.forEach(item => {
        cartItemsContainer.innerHTML += `
                <div class="cart-item">
            <img src="${item.imagem}" alt="${item.nome}">
            <div class="cart-item-info">
                <h3>${item.nome}</h3>
                ${item.gravacao ? `<p>Nome: ${item.gravacao}</p>` : ''}
            </div>
            <div class="cart-right">
                <div class="cart-item-price">
                    ${(item.preco * item.quantidade).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL"
                    })}
                </div>
                <div class="cart-quantity">
                    <span onclick="mudarQuantidade('${item.idUnico}', 'diminuir')">-</span>
                    <span>${item.quantidade}</span>
                    <span onclick="mudarQuantidade('${item.idUnico}', 'aumentar')">+</span>
                </div>
            </div>
        </div>
        `;
    });
}

document.querySelector(".cart-sidebar .checkOut")?.addEventListener("click", () => {
    if (carrinho.length === 0) {
        alert("Seu carrinho está vazio!");
        return;
    }
    alert("Obrigado por simular sua compra!");
    carrinho = [];
    atualizarCarrinhoUI();
    document.body.classList.remove("showCart");
});

document.querySelector(".cart-sidebar .continue")?.addEventListener("click", () => {
    document.body.classList.remove("showCart");
});



function abrirLogin() {
    document.getElementById("login").classList.add("active");
}

function fecharLogin() {
    document.getElementById("login").classList.remove("active");
}

function registrar() {
    const botao = document.getElementById("btnSubmit");
    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("email").value.trim();
    const tel = document.getElementById("tel").value.trim();

    if (botao?.disabled) return;

    if (nome === "" || email === "" || tel === "") {
        alert("Por favor, preencha todos os campos do registro.");
        return;
    }

    animarBotao(() => {
        fecharLogin();

        document.getElementById("nome").value = "";
        document.getElementById("email").value = "";
        document.getElementById("tel").value = "";

        mostrarMensagemSucesso();
    });
}

function mostrarMensagemSucesso() {
    const toastSucesso = document.getElementById("sucesso");
    toastSucesso.classList.add("active");

    setTimeout(() => {
        toastSucesso.classList.remove("active");
    }, 3000);
}

function animarBotao(aoFinalizar) {
    const botao = document.getElementById("btnSubmit");

    botao.disabled = true;
    botao.classList.add("onclic");

    setTimeout(() => {
        botao.classList.remove("onclic");
        botao.classList.add("validate");

        setTimeout(() => {
            if (typeof aoFinalizar === "function") {
                aoFinalizar();
            }

            botao.classList.remove("validate");
            botao.disabled = false;
        }, 800);
    }, 2250);
}



function abrirChat() {
    const chat = document.getElementById("chatbot");
    const botIcon = document.querySelector(".bot-icon");
    const botImg = document.getElementById("bot-img");

    if (chat.style.display === "none" || chat.style.display === "") {
        chat.style.display = "block";
        botIcon.classList.add("active");
        botImg.src = "https://img.icons8.com/ios-filled/50/1c355c/delete-sign.png";
    } else {
        chat.style.display = "none";
        botIcon.classList.remove("active");
        botImg.src = "https://img.icons8.com/ios-filled/50/F0F0F0/speech-bubble--v1.png";
    }
}

function enviarMensagem() {
    const input = document.getElementById("user-input");
    const mensagem = input.value.toLowerCase().trim();
    const chat = document.getElementById("chat-box");

    if (mensagem === "") return;

    chat.innerHTML += `<div class="user">${input.value}</div>`;

    let resposta = "Desculpe, não entendi muito bem. 😅 Você pode tentar termos como 'preço', 'entrega' ou 'pagamento'!";

    if (mensagem.includes("oi") || mensagem.includes("olá") || mensagem.includes("ola")) {
        resposta = "Olá! 😊 Seja muito bem-vindo à Papel & Cia! Como posso te ajudar hoje?";
    } else if (mensagem.includes("preço") || mensagem.includes("valor") || mensagem.includes("quanto custa")) {
        resposta = "Os preços de cada peça variam de acordo com o modelo e estão expostos logo abaixo de seus respectivos nomes no nosso catálogo! 🛒";
    } else if (mensagem.includes("entrega") || mensagem.includes("frete") || mensagem.includes("prazo")) {
        resposta = "Entregamos para todo o Brasil! Se você for da Grande São Paulo, conte com nossa modalidade de frete expresso. 🚚";
    } else if (mensagem.includes("pagamento") || mensagem.includes("cartão") || mensagem.includes("pix")) {
        resposta = "Facilitamos sua compra! Aceitamos PIX e cartões de crédito com parcelamento em até 12x sem juros. 💳";
    }

    setTimeout(() => {
        chat.innerHTML += `<div class="bot">${resposta}</div>`;
        chat.scrollTop = chat.scrollHeight;
    }, 400);

    input.value = "";
}

document.getElementById("user-input")?.addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
        enviarMensagem();
    }
});


const topbtn = document.getElementById("topbtn");

window.addEventListener("scroll", () => {

    if(window.scrollY > 300){
        topbtn.style.display = "block";

    }else{
        topbtn.style.display = "none";
    }

});

topbtn.addEventListener("click", () => {

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});


/*PESQUISA*/
const searchInput = document.getElementById("searchInput");

const searchButton = document.querySelector(".search-box button");

function pesquisarProdutos(){

    const valor = searchInput.value.toLowerCase();
    const produtosFiltrados = produtos.filter(produto => {

        return produto.nome.toLowerCase().includes(valor)
        || produto.categoria.toLowerCase().includes(valor)
        || produto.descricao.toLowerCase().includes(valor);
    });

    renderizarProdutos(produtosFiltrados);
}
searchInput.addEventListener("input", pesquisarProdutos);
searchButton.addEventListener("click", pesquisarProdutos);

/**MODAL HISTORIA*/
function abrirHistoria() {
    document.getElementById("about").style.display= "flex"; 
}
function fecharHistoria() {
    document.getElementById("about").style.display ="none";
}

document.addEventListener("DOMContentLoaded", () => {
    carregarProdutos();
    atualizarCarrinhoUI();
});
