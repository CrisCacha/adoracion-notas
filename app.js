import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ⚠️ MUY IMPORTANTE: Dejá acá TU configuración real de Firebase
const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "TU_AUTH_DOMAIN",
  projectId: "TU_PROJECT_ID",
  storageBucket: "TU_STORAGE_BUCKET",
  messagingSenderId: "TU_SENDER_ID",
  appId: "TU_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Colección principal de Firestore
const colRef = collection(db, "canciones");

let canciones = [];
let textoBusqueda = "";

const inputBuscador = document.getElementById("buscador");
const listaEl = document.getElementById("lista");

// Normaliza el texto: pasa a minúsculas y quita tildes/acentos
const normalizar = (texto) =>
  (texto ?? "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// Busca la palabra o frase en todos los campos relevantes de la nota
function coincideBusqueda(docData, consulta) {
  const q = normalizar(consulta).trim();
  if (!q) return true;

  const campos = [
    docData.titulo,
    docData.acordes,
    docData.canciones,
    docData.letra,
    docData.contenido
  ];

  return campos.some((valor) => normalizar(valor).includes(q));
}

function renderizar() {
  if (!listaEl) return;

  const filtradas = canciones.filter((c) => coincideBusqueda(c, textoBusqueda));

  if (filtradas.length === 0) {
    listaEl.innerHTML = `<p>No se encontraron canciones con "${textoBusqueda}".</p>`;
    return;
  }

  listaEl.innerHTML = filtradas
    .map(
      (c) => `
      <article class="nota" data-id="${c.id}">
        <h3>${c.titulo || "Sin título"}</h3>
        <pre>${c.acordes || ""}</pre>
      </article>
    `
    )
    .join("");
}

if (inputBuscador) {
  inputBuscador.addEventListener("input", (e) => {
    textoBusqueda = e.target.value;
    renderizar();
  });
}

onSnapshot(colRef, (snapshot) => {
  canciones = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderizar();
});

export async function guardarCancion(datos) {
  return addDoc(colRef, datos);
}

export async function actualizarCancion(id, datos) {
  return updateDoc(doc(db, "canciones", id), datos);
}