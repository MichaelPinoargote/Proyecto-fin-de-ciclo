const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PUERTO = process.env.PORT || 3000;
const ARCHIVO = path.join(__dirname, "data", "inscripciones.json");

const PLANES = [
  { nombre: "Básico", mensual: 20, anual: 200 },
  { nombre: "Premium", mensual: 35, anual: 350 },
  { nombre: "VIP", mensual: 50, anual: 500 }
];

app.use(express.json());
app.use(express.static(path.join(__dirname, "public"), { index: "gym.html" }));

const leer = () => JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
const guardar = (lista) => fs.writeFileSync(ARCHIVO, JSON.stringify(lista, null, 2));

// Devuelve los datos limpios y la lista de errores
function validar(cuerpo) {
  const { nombre, correo, edad, plan, acepto } = cuerpo || {};
  const datos = {
    nombre: typeof nombre === "string" ? nombre.trim().replace(/\s+/g, " ") : "",
    correo: typeof correo === "string" ? correo.trim() : "",
    edad, plan, acepto
  };
  const errores = [];
  if (!/^\p{L}+(?:['’-]\p{L}+)*(?: \p{L}+(?:['’-]\p{L}+)*)+$/u.test(datos.nombre) ||
      datos.nombre.length < 5 || datos.nombre.length > 60) {
    errores.push("Nombre no válido (nombre y apellido, 5 a 60 caracteres).");
  }
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(datos.correo) ||
      datos.correo.length > 80) {
    errores.push("Correo no válido.");
  }
  if (!Number.isInteger(edad) || edad < 12 || edad > 90) errores.push("La edad debe ser un entero de 12 a 90.");
  if (!PLANES.some((p) => p.nombre === plan)) errores.push("Plan no válido.");
  if (acepto !== true) errores.push("Debe aceptar las normas.");
  return { datos, errores };
}

const noExiste = (res) => res.status(404).json({ error: "Inscripción no encontrada." });

app.get("/api/planes", (req, res) => res.json(PLANES));
app.get("/api/inscripciones", (req, res) => res.json(leer()));

app.get("/api/inscripciones/:id", (req, res) => {
  const item = leer().find((i) => i.id === Number(req.params.id));
  if (!item) return noExiste(res);
  res.json(item);
});

app.post("/api/inscripciones", (req, res) => {
  const { datos, errores } = validar(req.body);
  if (errores.length) return res.status(400).json({ error: errores.join(" ") });
  const lista = leer();
  const nueva = { id: Math.max(0, ...lista.map((i) => i.id)) + 1, ...datos };
  guardar([...lista, nueva]);
  res.status(201).json(nueva);
});

app.put("/api/inscripciones/:id", (req, res) => {
  const lista = leer();
  const pos = lista.findIndex((i) => i.id === Number(req.params.id));
  if (pos === -1) return noExiste(res);
  const { datos, errores } = validar(req.body);
  if (errores.length) return res.status(400).json({ error: errores.join(" ") });
  lista[pos] = { id: lista[pos].id, ...datos };
  guardar(lista);
  res.json(lista[pos]);
});

app.delete("/api/inscripciones/:id", (req, res) => {
  const lista = leer();
  const pos = lista.findIndex((i) => i.id === Number(req.params.id));
  if (pos === -1) return noExiste(res);
  const [eliminada] = lista.splice(pos, 1);
  guardar(lista);
  res.json(eliminada);
});

app.listen(PUERTO, () => console.log(`Servidor en http://localhost:${PUERTO}`));
