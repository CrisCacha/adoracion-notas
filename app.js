import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Reemplazá esto con tu config real de Firebase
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

// Cambiá "canciones" si tu colección en Firestore se llama distinto
const colRef = collection(db, "canciones");

let canciones = [];
let textoBusqueda = "";

const inputBuscador = document.getElementById("buscador");
const listaEl = document.getElementById("lista");

const normalizar = (str) =>
  (str ?? "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

function buscarEnTodo(item, consulta) {
  const q = normalizar(consulta).trim();
  if (!q) return true;

  // Recorre todos los valores guardados en el documento (título, letra, acordes, notas, etc.)
  const textoTotal = normalizar(JSON.stringify(item));
  return textoTotal.includes(q);
}

function renderizar() {
  if (!listaEl) return;
  const filtradas = canciones.filter((c) => buscarEnTodo(c, textoBusqueda));

  listaEl.innerHTML = filtradas
    .map(
      (c) => `
      <article class="nota" data-id="${c.id}">
        <h3>${c.titulo || "Sin título"}</h3>
        <pre>${c.contenido || c.letra || c.notas || ""}</pre>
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