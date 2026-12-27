import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    updateDoc,
    doc,
    query,
    orderBy,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCz2OqTitzVydRQrK3sJDoeE6ZELLmSBX0",
    authDomain: "vamos-a-adorar.firebaseapp.com",
    projectId: "vamos-a-adorar",
    storageBucket: "vamos-a-adorar.firebasestorage.app",
    messagingSenderId: "393477843732",
    appId: "1:393477843732:web:e030649e106bb50191b001"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const colRef = collection(db, "canciones");

const form = document.getElementById("formRapido");
const inputTitulo = document.getElementById("titulo");
const inputAcordes = document.getElementById("acordes");
const btnGuardar = document.getElementById("btnGuardar");
const btnCancelar = document.getElementById("btnCancelar");
const estado = document.getElementById("estado");
const buscador = document.getElementById("buscador");
const lista = document.getElementById("listaCanciones");
const btnMenor = document.getElementById("btnMenor");
const btnMayor = document.getElementById("btnMayor");

let canciones = [];
let editandoId = null;
let seleccionadaId = null;
let tamNota = 22;

function aplicarTamNota() {
    document.documentElement.style.setProperty("--tam-nota", `${tamNota}px`);
}
aplicarTamNota();

function formatearError(err) {
    const code = err?.code || "sin-codigo";
    const msg = err?.message || String(err);
    return `${code} — ${msg}`;
}

function escapar(texto = "") {
    return String(texto)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

function normalizar(texto = "") {
    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function resaltar(texto = "", consulta = "") {
    const raw = String(texto);
    const q = normalizar(consulta).trim();
    if (!q) return escapar(raw);

    let norm = "";
    const indices = [];
    for (let i = 0; i < raw.length; i++) {
        const chNorm = normalizar(raw[i]);
        for (let j = 0; j < chNorm.length; j++) {
            norm += chNorm[j];
            indices.push(i);
        }
    }

    let resultado = "";
    let ultimo = 0;
    let pos = norm.indexOf(q);

    while (pos !== -1) {
        const start = indices[pos];
        const end = indices[pos + q.length - 1] + 1;

        resultado += escapar(raw.slice(ultimo, start));
        resultado += `<mark class="resaltado">${escapar(raw.slice(start, end))}</mark>`;

        ultimo = end;
        pos = norm.indexOf(q, pos + q.length);
    }

    resultado += escapar(raw.slice(ultimo));
    return resultado;
}

function render() {
    const q = normalizar(buscador.value).trim();
    const visibles = q
        ? canciones.filter((c) => {
              const titulo = normalizar(c.titulo);
              const acordes = normalizar(c.acordes);
              return titulo.includes(q) || acordes.includes(q);
          })
        : canciones;

    lista.innerHTML = visibles.map((c) => {
        const esSeleccionada = c.id === seleccionadaId;
        return `
            <div class="cancion ${esSeleccionada ? "seleccionada" : ""}" data-id="${c.id}">
                <div class="head-cancion">
                    <strong>${resaltar(c.titulo, q)}</strong>
                    <div class="fila">
                        <button type="button" class="btn-gris" data-edit="${c.id}">Editar</button>
                    </div>
                </div>
                <pre>${resaltar(c.acordes, q)}</pre>
            </div>
        `;
    }).join("");
}

onSnapshot(
    query(colRef, orderBy("titulo")),
    (snap) => {
        canciones = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        render();
    },
    (err) => {
        console.error("Error en onSnapshot:", err);
        estado.textContent = `Error leer: ${formatearError(err)}`;
    }
);

function resetForm() {
    editandoId = null;
    form.reset();
    btnGuardar.textContent = "Guardar";
    btnCancelar.style.display = "none";
    inputTitulo.focus();
}

async function guardarCancion() {
    const titulo = inputTitulo.value.trim();
    const acordes = inputAcordes.value;
    if (!titulo || !acordes.trim()) return;

    btnGuardar.disabled = true;
    estado.textContent = "Guardando...";

    try {
        if (editandoId) {
            await updateDoc(doc(db, "canciones", editandoId), { titulo, acordes });
            estado.textContent = "Actualizada";
        } else {
            await addDoc(colRef, { titulo, acordes });
            estado.textContent = "Guardada";
        }
        resetForm();
    } catch (err) {
        console.error("Error al guardar:", err);
        estado.textContent = `Error: ${formatearError(err)}`;
    } finally {
        btnGuardar.disabled = false;
    }
}

form.addEventListener("submit", (e) => {
    e.preventDefault();
    guardarCancion();
});

inputAcordes.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        guardarCancion();
    }
});

btnCancelar.addEventListener("click", resetForm);
buscador.addEventListener("input", render);

btnMenor.addEventListener("click", () => {
    tamNota = Math.max(16, tamNota - 2);
    aplicarTamNota();
});

btnMayor.addEventListener("click", () => {
    tamNota = Math.min(36, tamNota + 2);
    aplicarTamNota();
});

lista.addEventListener("click", (e) => {
    const editId = e.target.dataset.edit;
    if (editId) {
        const c = canciones.find((x) => x.id === editId);
        if (!c) return;
        editandoId = c.id;
        inputTitulo.value = c.titulo || "";
        inputAcordes.value = c.acordes || "";
        btnGuardar.textContent = "Actualizar";
        btnCancelar.style.display = "inline-block";
        inputTitulo.focus();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
    }

    const tarjeta = e.target.closest(".cancion");
    if (!tarjeta) return;

    const id = tarjeta.dataset.id;
    seleccionadaId = seleccionadaId === id ? null : id;
    render();
});