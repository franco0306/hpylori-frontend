import { I } from "../icons.js";
import { SAMPLES } from "../samples.js";
import { CONFIG } from "../config.js";
import { CLINICAL_MODEL_ID } from "../api.js";
import { authFetch } from "../auth.js";
import { saveExam } from "../history.js";
import { cacheStudyMedia } from "../sessionCache.js";
import { validarCodigoPaciente } from "../validacion.js";
import { PatientPicker, codigoPaciente } from "./PatientPicker.jsx";
import { toast } from "../ui/toast.jsx";

const React = window.React;
const { useState, useRef } = React;
const h = React.createElement;

// Veces que se respeta una pausa por cuota antes de dar la imagen por fallida.
const MAX_ESPERAS = 4;

// Análisis por paciente: las imágenes de UNA endoscopía dan un resultado para
// el paciente, que es como se confirma la infección (la biopsia dice si el
// paciente está infectado, no si lo está una foto). El servidor calcula ese
// resultado; aquí solo se muestra. Mismo mínimo que `core/examenes.py`.
const MIN_IMAGENES = 5;

// Probabilidad de infección de una imagen: el servidor devuelve la de la clase
// que eligió, así que para una imagen negativa es su complemento.
const probInfeccion = (it) => (it.clase === "Positivo" ? it.prob : 1 - it.prob);

const porcentaje = (x) => Math.round(x * 100);

function textoVeredicto(examen) {
  if (!examen || !examen.clase) return { titulo: "Imágenes insuficientes", tono: "warn" };
  return examen.clase === "Positivo"
    ? { titulo: "Sospecha de infección por H. pylori", tono: "pos" }
    : { titulo: "Sin hallazgos sugestivos de infección", tono: "neg" };
}

// Las imágenes que más pesaron en una sospecha, para revisarlas primero.
function masSospechosas(items, n = 4) {
  return items.filter((i) => i.status === "done" && i.clase === "Positivo")
    .sort((a, b) => probInfeccion(b) - probInfeccion(a)).slice(0, n);
}

function ResultadoPaciente({ examen, codigo, items, onInforme }) {
  const { titulo, tono } = textoVeredicto(examen);
  const proporcion = examen.n_imagenes ? examen.n_positivas / examen.n_imagenes : 0;
  const destacadas = masSospechosas(items);
  return h("div", { className: "card card-pad resultado-paciente resultado-" + tono, role: "status", style: { marginBottom: 20 } },
    h("div", { className: "row between", style: { gap: 16, flexWrap: "wrap", alignItems: "flex-start" } },
      h("div", null,
        h("div", { className: "section-title", style: { marginBottom: 4 } },
          "Resultado del paciente" + (codigo ? " " + codigo.toUpperCase() : "")),
        h("div", { className: "resultado-titulo" }, titulo),
        h("div", { className: "muted", style: { fontSize: 13, marginTop: 4 } },
          examen.clase
            ? examen.n_positivas + " de " + examen.n_imagenes + " imágenes con hallazgos (" + porcentaje(proporcion) + " %)."
            : "Se necesitan al menos " + examen.min_imagenes + " imágenes de la endoscopía para dar un resultado del " +
              "paciente; se analizaron " + examen.n_imagenes + ". Abajo está el resultado de cada imagen."),
      ),
      h("button", { className: "btn btn-secondary", onClick: onInforme },
        h(I.dl, { size: 14 }), "Informe del paciente (PDF)"),
    ),
    examen.clase && h("div", { className: "resultado-barra", "aria-hidden": true },
      h("div", { className: "resultado-barra-fill", style: { width: porcentaje(proporcion) + "%" } }),
      h("div", { className: "resultado-barra-corte", title: "La mitad de las imágenes" })),
    h("div", { className: "muted", style: { fontSize: 12, marginTop: 10, lineHeight: 1.5 } },
      "Se considera sospecha cuando la mitad o más de las imágenes muestran hallazgos. ",
      "Es un resultado orientativo: confírmelo con biopsia, prueba de ureasa o test del aliento."),
    destacadas.length > 0 && h("div", { style: { marginTop: 14 } },
      h("div", { className: "section-title", style: { marginBottom: 8 } }, "Imágenes con más hallazgos"),
      h("div", { className: "resultado-destacadas" },
        destacadas.map((it) => h("figure", { key: it.id, className: "resultado-destacada" },
          h("img", { src: it.heat || it.thumb, alt: "Mapa de activación de " + it.name }),
          h("figcaption", null, "Imagen " + String(items.indexOf(it) + 1).padStart(2, "0") + " · " + porcentaje(probInfeccion(it)) + " %"),
        )),
      ),
    ),
  );
}

// El nombre del archivo lo eligió quien lo subió: se escapa antes de ir al HTML.
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function abrirInforme({ examen, codigo, items }) {
  const { titulo } = textoVeredicto(examen);
  const color = examen.clase === "Positivo" ? "#dc2626" : examen.clase === "Negativo" ? "#16a34a" : "#b45309";
  const fecha = new Date().toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short" });
  const filas = items.filter((i) => i.status === "done").map((it, k) => `
      <tr><td>${String(items.indexOf(it) + 1).padStart(2, "0")}</td><td>${esc(it.name)}</td>
      <td style="color:${it.clase === "Positivo" ? "#dc2626" : it.clase === "Negativo" ? "#16a34a" : "#b45309"};font-weight:600">
        ${it.clase === "Positivo" ? "Con hallazgos" : it.clase === "Negativo" ? "Sin hallazgos" : "Error"}</td>
      <td>${it.clase === "Error" ? "—" : porcentaje(probInfeccion(it)) + " %"}</td></tr>`).join("");
  const destacadas = masSospechosas(items).map((it) => `
      <figure style="margin:0;text-align:center">
        <img src="${it.heat || it.thumb}" style="width:100%;border-radius:8px;border:1px solid #e2e8f0" />
        <figcaption style="font-size:10px;color:#64748b;margin-top:4px">Imagen ${String(items.indexOf(it) + 1).padStart(2, "0")} · ${porcentaje(probInfeccion(it))} %</figcaption>
      </figure>`).join("");
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Informe del paciente · EndoScan AI</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; padding: 40px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #3b82f6; padding-bottom: 14px; margin-bottom: 20px; }
  .logo { font-size: 22px; font-weight: 800; color: #1d4ed8; } .logo span { color: #3b82f6; }
  .meta { font-size: 11px; color: #64748b; text-align: right; }
  .aviso { background: #fef9c3; border-left: 4px solid #eab308; padding: 10px 14px; font-size: 11.5px; color: #713f12; margin-bottom: 20px; border-radius: 4px; }
  .caja { border: 2px solid ${color}; border-radius: 10px; padding: 16px 20px; margin-bottom: 18px; }
  .veredicto { font-size: 20px; font-weight: 800; color: ${color}; }
  .titulo { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .06em; margin: 18px 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; }
  th { font-size: 10.5px; color: #64748b; text-transform: uppercase; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .pie { border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 10px; color: #94a3b8; text-align: center; margin-top: 26px; }
</style></head><body>
  <div class="header">
    <div><div class="logo">Endo<span>Scan</span> AI</div><div style="font-size:11px;color:#64748b">Informe de la endoscopía · resultado por paciente</div></div>
    <div class="meta"><div><strong>Paciente:</strong> ${esc((codigo || "").toUpperCase())}</div><div style="margin-top:4px">${fecha}</div></div>
  </div>
  <div class="aviso">⚠ <strong>Aviso clínico:</strong> resultado orientativo generado por un modelo de IA. No sustituye el diagnóstico médico. Confirmar con biopsia, prueba de ureasa o test del aliento.</div>
  <div class="caja">
    <div style="font-size:11px;color:#64748b;margin-bottom:4px">RESULTADO SUGERIDO PARA EL PACIENTE</div>
    <div class="veredicto">${titulo}</div>
    <div style="font-size:12.5px;color:#475569;margin-top:6px">${examen.n_positivas} de ${examen.n_imagenes} imágenes con hallazgos.
      Se considera sospecha cuando la mitad o más de las imágenes muestran hallazgos${examen.clase ? "" : `; se necesitan al menos ${examen.min_imagenes} imágenes`}.</div>
  </div>
  ${destacadas ? `<div class="titulo">Imágenes con más hallazgos (mapa Grad-CAM)</div><div class="grid">${destacadas}</div>` : ""}
  <div class="titulo">Resultado por imagen</div>
  <table><thead><tr><th>#</th><th>Archivo</th><th>Resultado</th><th>Probabilidad de infección</th></tr></thead><tbody>${filas}</tbody></table>
  <div class="pie">EndoScan AI · Taller Integrador · ${new Date().getFullYear()} · Generado automáticamente — no válido como documento médico oficial</div>
</body></html>`;
  const w = window.open("", "_blank", "width=860,height=1000");
  if (!w) { toast.error("No se pudo abrir el informe", "Permita las ventanas emergentes para generar el PDF."); return; }
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 700);
}

export function BatchScreen({ model }) {
  const [items, setItems] = useState([]);
  const [running, setRunning] = useState(false);
  const [filter, setFilter] = useState("all");
  const [rejected, setRejected] = useState(0);
  // Un lote son varias tomas de la MISMA endoscopía: se elige el paciente una
  // vez y todas las imágenes quedan en su historial.
  const [pacienteTexto, setPacienteTexto] = useState("");
  const [pacienteSel, setPacienteSel] = useState(null);
  const [errorPaciente, setErrorPaciente] = useState(null);
  const [pausa, setPausa] = useState(0);   // segundos de espera por cuota
  // Resultado del paciente que devolvió el servidor al guardar la endoscopía.
  const [examen, setExamen] = useState(null);
  const [codigoExamen, setCodigoExamen] = useState("");
  const inputRef = useRef(null);

  const nuevoPaciente = () => {
    items.forEach((it) => { if (it.file && it.thumb) URL.revokeObjectURL(it.thumb); });
    setItems([]); setExamen(null); setCodigoExamen(""); setFilter("all"); setRejected(0);
    setPacienteTexto(""); setPacienteSel(null); setErrorPaciente(null);
  };

  const acceptFiles = (fileList) => {
    setRejected(0);
    setExamen(null);
    const files = Array.from(fileList).slice(0, 50);
    const valid = [];
    let rejectedCount = 0;

    for (const f of files) {
      const validFormat = CONFIG.ACCEPTED_MIME.includes(f.type);
      const validSize = f.size <= CONFIG.MAX_FILE_MB * 1024 * 1024;
      if (!validFormat || !validSize) { rejectedCount++; continue; }
      valid.push(f);
    }

    if (rejectedCount) setRejected(rejectedCount);
    if (!valid.length) return;

    setItems(valid.map((f, i) => ({
      id: "ITM-" + (1000 + i),
      name: f.name,
      size: f.size,
      status: "queued",
      thumb: URL.createObjectURL(f),
      file: f,
      _demo: false,
    })));
  };

  const loadDemo = () => {
    setExamen(null);
    const ks = ["pos1", "neg1", "pos2", "neg2", "pos1", "neg1", "pos2", "neg2", "pos1", "neg1", "pos2", "neg2"];
    setItems(ks.map((k, i) => ({
      id: "ITM-" + (1000 + i),
      name: "case_" + (1000 + i) + ".jpg",
      size: (1 + Math.random() * 4) * 1024 * 1024,
      status: "queued",
      thumb: SAMPLES[k].src,
      file: null,
      _demo: true,
    })));
  };

  // Espera visible: cuenta atrás en pantalla mientras el servidor pide pausa.
  const esperar = (segundos) => new Promise((resolver) => {
    let restante = segundos;
    setPausa(restante);
    const iv = setInterval(() => {
      restante -= 1;
      setPausa(Math.max(0, restante));
      if (restante <= 0) { clearInterval(iv); setPausa(0); resolver(); }
    }, 1000);
  });

  // Inferencia de una imagen. Si el servidor responde 429 (límite de 30
  // solicitudes por minuto) no es un fallo: se espera lo que indica
  // Retry-After y se reintenta la MISMA imagen.
  const inferir = async (fd) => {
    for (let intento = 0; ; intento++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), CONFIG.REQUEST_TIMEOUT_MS);
      let res;
      try {
        res = await authFetch(CONFIG.PREDICT_PATH, { method: "POST", body: fd, signal: ctrl.signal });
      } finally {
        clearTimeout(timer);
      }
      if (res.status === 429 && intento < MAX_ESPERAS) {
        const segundos = parseInt(res.headers.get("Retry-After") || "", 10);
        await esperar(Number.isFinite(segundos) && segundos > 0 ? Math.min(segundos, 65) : 20);
        continue;
      }
      if (!res.ok) throw new Error("HTTP_" + res.status);
      return res.json();
    }
  };

  const run = async () => {
    // Obligatorio: todo el lote se guarda en el historial de este paciente.
    const motivo = pacienteTexto.trim()
      ? validarCodigoPaciente(pacienteTexto)
      : "Indique el código de historia clínica del paciente. Si no tiene, use «Generar código anónimo».";
    if (motivo) {
      setErrorPaciente(motivo);
      const campo = document.getElementById("lote-paciente");
      if (campo) { campo.focus(); campo.scrollIntoView({ block: "center", behavior: "smooth" }); }
      return;
    }
    setErrorPaciente(null);
    const codigo = codigoPaciente(pacienteTexto, pacienteSel);
    const resultados = [];   // { it, data } de las inferencias correctas

    setRunning(true);
    for (const it of items) {
      if (it.status !== "queued") continue;
      setItems((prev) => prev.map((p) => p.id === it.id ? { ...p, status: "running" } : p));

      try {
        const fd = new FormData();

        if (it.file) {
          // imagen real subida por el usuario
          fd.append("file", it.file, it.name);
        } else if (it._demo && it.thumb) {
          // imagen de demo (servida como recurso estático)
          const res = await fetch(it.thumb);
          const blob = await res.blob();
          fd.append("file", blob, it.name || "demo.jpg");
        }

        // Sin umbral: el servidor aplica el validado del modelo (0.255).
        fd.append("model_id", CLINICAL_MODEL_ID);

        const start = performance.now();
        const data = await inferir(fd);
        const ms = Math.round(performance.now() - start);
        resultados.push({ it, data });

        setItems((prev) => prev.map((p) =>
          p.id === it.id
            ? { ...p, status: "done", clase: data.clase, prob: data.prob, latencia: data.latencia_ms || ms,
                heat: data.heatmap_b64 || null, guardado: null }
            : p
        ));
      } catch (e) {
        const errorMsg = e.name === "AbortError" ? "API_TIMEOUT" : (e.message || "Error desconocido");
        setItems((prev) => prev.map((p) =>
          p.id === it.id ? { ...p, status: "done", clase: "Error", prob: 0, latencia: 0, errorMsg } : p
        ));
      }
    }

    // Toda la endoscopía entra al historial en UNA petición, y el servidor
    // devuelve el resultado del paciente calculado sobre el conjunto.
    if (resultados.length) {
      try {
        const { examen: guardado, estudios: guardados } = await saveExam(resultados.map((r) => r.data), codigo);
        setExamen(guardado);
        setCodigoExamen(codigo);
        const porItem = new Map(resultados.map((r, i) => [r.it.id, guardados[i]]));
        resultados.forEach((r, i) => {
          const estudio = guardados[i];
          if (!estudio || !estudio.id) return;
          try { cacheStudyMedia(estudio.id, { src: r.it.thumb, heatmap_b64: r.data.heatmap_b64 || null, name: r.it.name }); }
          catch { /* la caché de sesión es accesoria */ }
        });
        setItems((prev) => prev.map((p) => porItem.has(p.id) ? { ...p, guardado: Boolean(porItem.get(p.id)) } : p));
        toast.success("Endoscopía guardada",
          guardados.length + " imagen" + (guardados.length === 1 ? "" : "es") + " en el historial del paciente " +
          codigo.toUpperCase() + ".");
      } catch (err) {
        const ids = new Set(resultados.map((r) => r.it.id));
        setItems((prev) => prev.map((p) => ids.has(p.id) ? { ...p, guardado: false } : p));
        toast.error("La endoscopía no se guardó en el historial",
          (err && err.detalle) || "Los resultados siguen en pantalla: exporte el CSV si necesita conservarlos.");
      }
    }
    setRunning(false);
  };

  // Encierra en comillas los campos con coma, comilla o salto de línea (CSV RFC 4180).
  const csvField = (v) => {
    const s = String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };

  const exportCSV = () => {
    const rows = [["id", "archivo", "modelo", "clase", "prob", "latencia_ms", "estado"]];
    items.forEach((i) => rows.push([
      i.id, i.name, model.name + "_" + model.version,
      i.clase || "", i.prob || "", i.latencia || "", i.status,
    ]));
    const blob = new Blob([rows.map((r) => r.map(csvField).join(",")).join("\n")], { type: "text/csv" });
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u; a.download = "lote.csv"; a.click();
    URL.revokeObjectURL(u);
  };

  const total = items.length;
  const done = items.filter((i) => i.status === "done").length;
  const queued = items.filter((i) => i.status === "queued").length;
  const positives = items.filter((i) => i.clase === "Positivo").length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const filt = items.filter((i) =>
    filter === "all" ||
    (filter === "pos" && i.clase === "Positivo") ||
    (filter === "neg" && i.clase === "Negativo")
  );

  return h("div", { className: "content" },
    h("div", { className: "page-header" },
      h("div", null,
        h("h1", { className: "page-title" }, "Análisis por paciente"),
        h("div", { className: "page-sub" },
          "Las imágenes de una misma endoscopía dan un resultado para el paciente"),
      ),
      h("div", { className: "row", style: { gap: 8 } },
        total > 0 && !running && h("button", { className: "btn btn-ghost", style: { whiteSpace: "nowrap" }, onClick: nuevoPaciente },
          h(I.plus, { size: 14 }), "Nuevo paciente"),
        done > 0 && h("button", {
          className: "btn btn-secondary",
          onClick: exportCSV,
          "aria-label": "Exportar resumen clínico del lote en formato CSV",
        }, h(I.dl, { size: 14 }), "Exportar Resumen Clínico (CSV)"),
        (queued > 0 || running || !total) && h("button", {
          className: "btn btn-primary", onClick: run, disabled: !queued || running,
        },
          running ? h("span", { className: "spinner-sm" }) : h(I.bact, { size: 14 }),
          running ? " Procesando…" : " Procesar " + queued + " imagen" + (queued === 1 ? "" : "es")),
      ),
    ),
    h("div", { className: "kpi-grid", style: { gridTemplateColumns: "repeat(5,1fr)", marginBottom: 20 } },
      h("div", { className: "kpi" },
        h("div", { className: "kpi-label" }, "Total"),
        h("div", { className: "kpi-value" }, total, h("small", null, "/50"))),
      h("div", { className: "kpi" },
        h("div", { className: "kpi-label" }, "En cola"),
        h("div", { className: "kpi-value", style: { color: "var(--ink-500)" } }, queued)),
      h("div", { className: "kpi" },
        h("div", { className: "kpi-label" }, "Completadas"),
        h("div", { className: "kpi-value" }, done)),
      h("div", { className: "kpi" },
        h("div", { className: "kpi-label" }, "Con hallazgos"),
        h("div", { className: "kpi-value", style: { color: "var(--red-600)" } }, positives)),
      h("div", { className: "kpi" },
        h("div", { className: "kpi-label" }, "Avance"),
        h("div", { className: "kpi-value" }, pct + "%")),
    ),
    // ── Paciente del lote ─────────────────────────────────────────────────────
    h("div", { className: "card card-pad lote-paciente" },
      h("div", { className: "lote-paciente-txt" },
        h("div", { className: "section-title", style: { marginBottom: 4 } }, "Paciente"),
        h("div", { className: "muted", style: { fontSize: 12.5, lineHeight: 1.5 } },
          "Todas las imágenes deben ser de la misma endoscopía de este paciente. ",
          "Es obligatorio: si no tiene historia clínica, genere un código anónimo."),
      ),
      h("div", { className: "lote-paciente-campo" },
        h("label", { className: "field-label", htmlFor: "lote-paciente" },
          "ID Paciente / Historia Clínica ", h("span", { className: "field-required", "aria-hidden": true }, "*")),
        h(PatientPicker, {
          inputId: "lote-paciente",
          value: pacienteTexto,
          onTextChange: (v) => { setPacienteTexto(v); setErrorPaciente(null); },
          selected: pacienteSel,
          onSelect: setPacienteSel,
          disabled: running,
          error: !pacienteTexto.trim() ? errorPaciente : null,
        }),
        errorPaciente && pacienteTexto.trim() && h("div", { className: "pp-estado is-error", role: "alert" },
          h(I.alert, { size: 12 }), errorPaciente),
      ),
    ),
    rejected > 0 && h("div", { className: "alert alert-error", style: { marginBottom: 20 } },
      h(I.alert, { size: 16 }),
      h("div", null,
        h("strong", null, "Formato inválido. "),
        rejected + " archivo" + (rejected === 1 ? "" : "s") + " " + (rejected === 1 ? "fue rechazado" : "fueron rechazados") +
          " — solo se admiten imágenes JPG o PNG de hasta " + CONFIG.MAX_FILE_MB + " MB.",
      ),
    ),
    !total && h("div", { className: "card" },
      h("div", { style: { padding: 20 } },
        h("div", {
          "data-dropzone": true, className: "dropzone",
          onClick: () => inputRef.current && inputRef.current.click(),
          onDragOver: (e) => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = "copy"; },
          onDrop: (e) => {
            e.preventDefault(); e.stopPropagation();
            acceptFiles(e.dataTransfer.files || []);
          },
        },
          h("div", { className: "dropzone-icon" }, h(I.layers, { size: 22 })),
          h("div", { className: "dropzone-title" }, "Arrastre las imágenes de la endoscopía"),
          h("div", { className: "dropzone-sub" },
            "Mínimo " + MIN_IMAGENES + " y hasta 50, con tomas del antro y del cuerpo gástrico · o ",
            h("span", { className: "linklike" }, "selecciona archivos")),
          h("input", {
            ref: inputRef, type: "file", multiple: true,
            accept: "image/jpeg,image/png", hidden: true,
            "aria-label": "Seleccionar imágenes de la serie",
            onChange: (e) => acceptFiles(e.target.files || []),
          }),
          h("button", {
            className: "btn btn-ghost", style: { marginTop: 12 },
            onClick: (e) => { e.stopPropagation(); loadDemo(); },
          }, h(I.plus, { size: 14 }), "Cargar 12 imágenes de demostración"),
        ),
      ),
    ),
    examen && h(ResultadoPaciente, {
      examen, codigo: codigoExamen, items,
      onInforme: () => abrirInforme({ examen, codigo: codigoExamen, items }),
    }),
    total > 0 && total < MIN_IMAGENES && !examen && h("div", { className: "alert alert-warn", role: "status", style: { marginBottom: 20 } },
      h(I.alert, { size: 16 }),
      h("div", null,
        h("strong", null, "Pocas imágenes. "),
        "Con menos de " + MIN_IMAGENES + " verá el resultado de cada imagen, pero no un resultado del paciente. ",
        "Agregue más tomas de la misma endoscopía.")),
    pausa > 0 && h("div", { className: "alert alert-info", role: "status", style: { marginBottom: 20 } },
      h(I.info, { size: 16 }),
      h("div", null,
        h("strong", null, "Pausa breve: reanudando en " + pausa + " s. "),
        "El servidor admite 30 solicitudes por minuto; el análisis continúa solo, no hace falta hacer nada.")),
    total > 0 && h("div", { className: "card", style: { marginBottom: 20 } },
      h("div", { className: "card-head" },
        h("div", null,
          h("h3", { className: "card-title" }, "Imágenes de la endoscopía"),
          h("div", { className: "card-sub" },
            total + " imagen" + (total === 1 ? "" : "es") +
            (running ? " · procesando…" : queued ? " · " + queued + " en cola" : " · análisis completado") +
            // Al retirar la banda legal fija, la advertencia vive donde de
            // verdad importa: junto a los resultados que se van a interpretar.
            " · resultados sugeridos por IA, requieren validación clínica"),
        ),
        h("span", { className: "badge badge-neutral" }, done + "/" + total),
      ),
      h("div", { className: "card-pad" },
        h("ul", {
          className: "batch-grid",
          "aria-label": "Previsualización de las imágenes de la serie",
        },
          items.map((it, idx) => {
            const estado = it.status === "done"
              ? (it.clase === "Error" ? "error" : it.clase === "Positivo" ? "pos" : "neg")
              : it.status;
            return h("li", {
              key: it.id,
              className: "batch-cell batch-cell-" + estado,
              title: it.name,
            },
              it.thumb
                ? h("img", { src: it.thumb, alt: "", className: "batch-thumb" })
                : h("div", { className: "batch-thumb", "aria-hidden": true }),
              it.status === "running" && h("span", { className: "batch-overlay" },
                h("span", { className: "spinner-sm" })),
              h("span", { className: "batch-index" }, String(idx + 1).padStart(2, "0")),
              it.status === "done" && h("span", { className: "batch-tag batch-tag-" + estado },
                it.clase === "Error" ? "ERR" : it.clase === "Positivo" ? "POS" : "NEG"),
            );
          }),
        ),
      ),
    ),
    total > 0 && h("div", { className: "card" },
      h("div", { className: "card-head" },
        h("div", { className: "row", style: { gap: 8 } },
          h("h3", { className: "card-title" }, "Resultado por imagen"),
          h("span", { className: "badge badge-neutral" }, filt.length),
        ),
        h("div", { className: "row", style: { gap: 6 } },
          ...[["all", "Todas"], ["pos", "Con hallazgos"], ["neg", "Sin hallazgos"]].map(([key, lbl]) =>
            h("button", {
              key, className: "btn " + (filter === key ? "btn-secondary" : "btn-ghost"),
              style: { padding: "6px 10px", fontSize: 12 },
              onClick: () => setFilter(key),
            }, lbl)),
        ),
      ),
      h("div", { style: { padding: "0 20px 18px" } },
        h("div", { className: "progress", style: { marginTop: 14 } },
          h("div", { className: "progress-fill", style: { width: pct + "%" } })),
      ),
      h("table", { className: "table" },
        h("thead", null, h("tr", null,
          h("th", null, "#"),
          h("th", null, "Archivo"),
          h("th", null, "Estado"),
          h("th", null, "Resultado"),
          h("th", null, "Prob."),
          h("th", null, "Latencia"),
        )),
        h("tbody", null, ...filt.map((it, idx) =>
          h("tr", { key: it.id },
            h("td", { className: "mono muted" }, String(idx + 1).padStart(2, "0")),
            h("td", null,
              h("div", { className: "row", style: { gap: 10 } },
                it.thumb ? h("img", { className: "thumb", src: it.thumb }) : h("div", { className: "thumb" }),
                h("div", null,
                  h("div", { style: { fontWeight: 500, fontSize: 13 } }, it.name),
                  h("div", { className: "mono muted", style: { fontSize: 11 } }, (it.size / 1024 / 1024).toFixed(2) + " MB"),
                ),
              )),
            h("td", null,
              it.status === "queued"  && h("span", { className: "mono muted", style: { fontSize: 12 } }, "● en cola"),
              it.status === "running" && h("span", { className: "row", style: { gap: 6, fontSize: 12, color: "var(--blue-700)" } },
                h("span", { className: "spinner-sm" }), "procesando"),
              it.status === "done" && it.clase !== "Error" && it.guardado == null && h("span", {
                className: "row", style: { gap: 6, fontSize: 12, color: "var(--ink-500)" },
              }, h(I.check, { size: 12 }), "analizado"),
              it.status === "done" && it.clase !== "Error" && it.guardado != null && h("span", {
                className: "row", style: { gap: 6, fontSize: 12, color: it.guardado ? "var(--green-600)" : "var(--amber-600)" },
                title: it.guardado ? "Guardado en el historial" : "El resultado no se guardó en el historial",
              }, h(it.guardado ? I.check : I.alert, { size: 12 }), it.guardado ? "guardado" : "sin guardar"),
              it.status === "done" && it.clase === "Error" && h("span", { className: "row", style: { gap: 6, fontSize: 12 } },
                h(I.x, { size: 12 }), "falló"),
            ),
            h("td", null,
              it.clase === "Positivo" && h("span", { className: "badge badge-pos" }, "POSITIVO"),
              it.clase === "Negativo" && h("span", { className: "badge badge-neg" }, "NEGATIVO"),
              it.clase === "Error"    && h("span", { className: "badge badge-warn", title: it.errorMsg || "" }, "ERROR"),
              !it.clase && h("span", { className: "muted" }, "—"),
            ),
            h("td", { className: "mono" },
              it.prob != null && it.prob > 0 ? (it.prob * 100).toFixed(1) + "%" : h("span", { className: "muted" }, "—")),
            h("td", { className: "mono muted" }, it.latencia ? it.latencia + " ms" : "—"),
          )
        )),
      ),
    ),
  );
}