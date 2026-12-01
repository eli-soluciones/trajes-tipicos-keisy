// ========================================
// TRAJES TÍPICOS KEISY
// Funciones principales de la tienda
// ========================================

const WHATSAPP = "51255926447";

let productos = [];
let carrito = [];
let categoriaActual = "Todos";

// ========================================
// CARGAR PRODUCTOS DESDE SUPABASE
// ========================================

async function cargarProductos() {
    const contenedor = document.getElementById("productos");
    const mensaje = document.getElementById("mensajeCatalogo");

    contenedor.innerHTML = "<p>Cargando productos...</p>";

    try {
        const { data, error } = await supabaseClient
            .from("productos")
            .select(`
                id,
                nombre,
                descripcion,
                precio,
                stock,
                imagen_url,
                categorias (
                    nombre
                )
            `)
            .eq("activo", true)
            .order("created_at", { ascending: false });

        if (error) throw error;

        productos = data.map(p => ({
            id: p.id,
            nombre: p.nombre,
            descripcion: p.descripcion || "",
            precio: Number(p.precio),
            stock: Number(p.stock || 0),
            imagen: p.imagen_url || "",
            categoria: p.categorias?.nombre || ""
        }));

        mensaje.textContent = "";

        mostrarProductos();

    } catch (error) {
        console.error("Error al cargar productos:", error);

        contenedor.innerHTML =
            "<p>No se pudieron cargar los productos. Revisa tu conexión con Supabase.</p>";

        mensaje.textContent = "Error al conectar con el catálogo.";
    }
}

// ========================================
// MOSTRAR PRODUCTOS
// ========================================

function mostrarProductos(lista = productos) {
    const contenedor = document.getElementById("productos");

    if (!lista.length) {
        contenedor.innerHTML =
            '<p class="sin-resultados">No encontramos productos.</p>';
        return;
    }

    contenedor.innerHTML = lista.map(producto => `
        <article class="producto">

            <img
                src="${escapar(producto.imagen)}"
                alt="${escapar(producto.nombre)}"
                loading="lazy"
                onerror="this.src='https://placehold.co/600x400?text=Trajes+Tipicos'"
            >

            <div class="producto-info">

                <h3>${escapar(producto.nombre)}</h3>

                <p>${escapar(producto.descripcion)}</p>

                <span class="precio">
                    Q${producto.precio.toFixed(2)}
                </span>

                <p>Disponibles: ${producto.stock}</p>

                <button
                    onclick="agregarCarrito('${producto.id}')"
                    ${producto.stock <= 0 ? "disabled" : ""}
                >
                    ${producto.stock <= 0 ? "Agotado" : "Agregar al carrito"}
                </button>

            </div>

        </article>
    `).join("");
}

// ========================================
// PROTEGER TEXTO MOSTRADO EN HTML
// ========================================

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

// ========================================
// FILTRAR POR CATEGORÍA
// ========================================

function filtrar(categoria) {
    categoriaActual = categoria;

    document.getElementById("buscador").value = "";

    const lista = categoria === "Todos"
        ? productos
        : productos.filter(p => p.categoria === categoria);

    mostrarProductos(lista);
}

// ========================================
// BUSCADOR
// ========================================

function buscarProductos() {
    const texto = document
        .getElementById("buscador")
        .value
        .toLowerCase()
        .trim();

    let lista = productos.filter(p =>
        p.nombre.toLowerCase().includes(texto) ||
        p.descripcion.toLowerCase().includes(texto) ||
        p.categoria.toLowerCase().includes(texto)
    );

    if (categoriaActual !== "Todos") {
        lista = lista.filter(p => p.categoria === categoriaActual);
    }

    mostrarProductos(lista);
}

// ========================================
// AGREGAR AL CARRITO
// ========================================

function agregarCarrito(id) {
    const producto = productos.find(p => String(p.id) === String(id));

    if (!producto) return;

    if (producto.stock <= 0) {
        alert("Este producto está agotado.");
        return;
    }

    const existente = carrito.find(p => String(p.id) === String(id));

    if (existente) {
        if (existente.cantidad >= producto.stock) {
            alert("No hay más existencias disponibles.");
            return;
        }

        existente.cantidad++;
    } else {
        carrito.push({
            ...producto,
            cantidad: 1
        });
    }

    actualizarCarrito();

    alert("¡Producto agregado al carrito!");
}

// ========================================
// ACTUALIZAR CARRITO
// ========================================

function actualizarCarrito() {
    const contador = document.getElementById("contador");
    const lista = document.getElementById("listaCarrito");
    const totalElemento = document.getElementById("total");

    const cantidad = carrito.reduce(
        (total, p) => total + p.cantidad,
        0
    );

    contador.textContent = cantidad;

    if (!carrito.length) {
        lista.innerHTML = "<p>Tu carrito está vacío.</p>";
    } else {
        lista.innerHTML = carrito.map(p => `
            <div class="item-carrito">

                <div>
                    <strong>${escapar(p.nombre)}</strong>
                    <p>
                        Q${p.precio.toFixed(2)} x ${p.cantidad}
                    </p>
                </div>

                <div>
                    <button onclick="cambiarCantidad('${p.id}', -1)">-</button>
                    <button onclick="cambiarCantidad('${p.id}', 1)">+</button>
                </div>

            </div>
        `).join("");
    }

    const total = carrito.reduce(
        (suma, p) => suma + p.precio * p.cantidad,
        0
    );

    totalElemento.textContent = "Total: Q" + total.toFixed(2);
}

// ========================================
// CAMBIAR CANTIDAD
// ========================================

function cambiarCantidad(id, cambio) {
    const producto = carrito.find(p => String(p.id) === String(id));

    if (!producto) return;

    const productoOriginal = productos.find(
        p => String(p.id) === String(id)
    );

    producto.cantidad += cambio;

    if (producto.cantidad <= 0) {
        carrito = carrito.filter(p => String(p.id) !== String(id));
    } else if (producto.cantidad > productoOriginal.stock) {
        producto.cantidad = productoOriginal.stock;
        alert("No hay más existencias disponibles.");
    }

    actualizarCarrito();
}

// ========================================
// ABRIR Y CERRAR CARRITO
// ========================================

function mostrarCarrito() {
    document.getElementById("fondoCarrito")
        .classList.add("abierto");
}

function cerrarCarrito() {
    document.getElementById("fondoCarrito")
        .classList.remove("abierto");
}

// ========================================
// PEDIDOS POR WHATSAPP
// ========================================

function hacerPedido() {
    if (!carrito.length) {
        alert("Primero agrega productos al carrito.");
        return;
    }

    let mensaje = "¡Hola! Quiero realizar un pedido:\n\n";

    carrito.forEach(p => {
        mensaje += `${p.nombre} - ${p.cantidad} unidad(es) - Q${(p.precio * p.cantidad).toFixed(2)}\n`;
    });

    const total = carrito.reduce(
        (suma, p) => suma + p.precio * p.cantidad,
        0
    );

    mensaje += `\nTOTAL: Q${total.toFixed(2)}`;
    mensaje += "\n\n¿Podrían brindarme información sobre mi pedido?";

    const url =
        "https://wa.me/" + WHATSAPP +
        "?text=" + encodeURIComponent(mensaje);

    window.open(url, "_blank");
}

// ========================================
// CONTACTO GENERAL
// ========================================

function contactar() {
    const mensaje = encodeURIComponent(
        "Hola, quisiera información sobre sus trajes típicos."
    );

    window.open(
        "https://wa.me/" + WHATSAPP + "?text=" + mensaje,
        "_blank"
    );
}

// ========================================
// INICIAR TIENDA
// ========================================

document.addEventListener("DOMContentLoaded", () => {
    actualizarCarrito();
    cargarProductos();
});