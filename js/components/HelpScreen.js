import { I } from "../icons.js";

const h = window.React.createElement;

// Manual de usuario: SOLO cómo usar el sistema, paso a paso y en lenguaje
// llano. La pantalla y el PDF descargable salen del mismo contenido (GUIA y
// PREGUNTAS), así nunca dicen cosas distintas.

const GUIA = [
  {
    id: "entrar", icono: "lock", titulo: "Entrar al sistema",
    pasos: [
      "Escriba su correo y su contraseña. El ojo del campo le deja ver lo que escribió.",
      "Si su cuenta es de administrador, escriba además el código de 6 dígitos de su app Google Authenticator.",
      "La primera vez que active ese código, el sistema le muestra 10 códigos de recuperación: cópielos o descárguelos y guárdelos fuera de la computadora.",
      "La primera vez, lea y acepte los términos de uso.",
    ],
  },
  {
    id: "clave", icono: "lock", titulo: "Cambiar o recuperar su contraseña",
    pasos: [
      "Para cambiarla: vaya a «Configuración», sección «Seguridad de la cuenta», escriba su contraseña actual y la nueva dos veces, y pulse «Cambiar contraseña». Sus otros dispositivos tendrán que volver a entrar.",
      "Si la olvidó: en la pantalla de ingreso pulse «¿Olvidó su contraseña?», escriba su correo y abra el enlace que le llegará (vence en 30 minutos y sirve una sola vez).",
      "Elija la contraseña nueva: al menos 8 caracteres, con letras y números. Se cerrará la sesión en todos sus dispositivos.",
      "Si es administrador y perdió su teléfono: en el paso del código pulse «¿Perdió su teléfono? Use un código de recuperación» y escriba uno de sus 10 códigos. Cada uno sirve una vez; genere otros en «Configuración» cuando le queden pocos.",
      "Si perdió el teléfono y también los códigos: pulse «¿Perdió su teléfono? Use un código de recuperación» y luego «¿Perdió el teléfono y los códigos? Reciba un código en su correo», escriba el código de 6 dígitos que le llega (vence en 10 minutos) y escanee el código QR con su teléfono nuevo. No funciona en las 24 horas siguientes a un cambio de contraseña por correo; en ese caso, pida a otro administrador que reinicie su verificación.",
      "Si cambió de teléfono: en «Configuración», sección «Seguridad de la cuenta», pulse «Configurar en otro teléfono», confirme con su contraseña y, al volver a ingresar, escanee el código QR nuevo.",
    ],
  },
  {
    id: "analizar", icono: "upload", titulo: "Analizar una imagen",
    pasos: [
      "Vaya a «Análisis individual».",
      "En «ID Paciente» escriba el código de historia clínica. Si el paciente ya existe, el sistema se lo sugiere: elíjalo de la lista.",
      "Si el paciente no tiene historia clínica, elija «Generar código anónimo» y anote ese código en su ficha.",
      "Arrastre la imagen endoscópica (JPG o PNG) o pulse «selecciona un archivo». También puede usar una muestra de prueba.",
      "Pulse «Analizar imagen». En unos segundos verá el resultado.",
    ],
  },
  {
    id: "resultado", icono: "bact", titulo: "Revisar el resultado",
    pasos: [
      "Arriba verá el diagnóstico sugerido (positivo o negativo) y su probabilidad.",
      "Sobre la imagen, el botón «Original / Grad-CAM» muestra en qué zonas se fijó el sistema: rojo y amarillo, las que más pesaron; azul, las que menos.",
      "Con «Descargar Informe Clínico (PDF)» obtiene el informe para la historia del paciente.",
      "El estudio se guarda solo en su historial, con la imagen y el mapa.",
      "Para el siguiente paciente, pulse «Analizar otra imagen».",
    ],
  },
  {
    id: "lote", icono: "layers", titulo: "Analizar un paciente (varias imágenes)",
    pasos: [
      "Vaya a «Análisis por paciente». Es la forma recomendada: la infección se confirma por paciente, no por una sola foto.",
      "Escriba el código del paciente: todas las imágenes se guardarán en su historial como una endoscopía.",
      "Arrastre las imágenes de esa endoscopía: al menos 5 y hasta 50, con tomas del antro y del cuerpo gástrico.",
      "Pulse «Procesar». Si aparece «Pausa breve», espere: el análisis continúa solo.",
      "Arriba verá el resultado del paciente: «Sospecha de infección» si la mitad o más de las imágenes muestran hallazgos. Con menos de 5 imágenes solo verá el resultado de cada una.",
      "Revise las imágenes con más hallazgos y descargue el «Informe del paciente (PDF)».",
    ],
  },
  {
    id: "historial", icono: "history", titulo: "Consultar el historial",
    pasos: [
      "Vaya a «Historial de estudios».",
      "Busque por código de paciente o filtre por resultado y fecha.",
      "Con «Por paciente» verá cada paciente con sus endoscopías: el resultado del paciente y, debajo, sus imágenes.",
      "Pulse un estudio para ver su imagen y su mapa Grad-CAM lado a lado.",
      "El icono de la papelera elimina una imagen; el de la endoscopía la elimina completa, con todas sus imágenes.",
    ],
  },
  {
    id: "confirmar", icono: "check", titulo: "Registrar el diagnóstico confirmado",
    pasos: [
      "Cuando tenga el resultado de la ureasa, la biopsia u otra prueba, vaya a «Historial de estudios», vista «Por paciente».",
      "En la endoscopía del paciente pulse «Registrar diagnóstico», elija el método y pulse «Resultó positivo» o «Resultó negativo». Se registra una sola vez para todas sus imágenes.",
      "La endoscopía mostrará «Confirmado» si el sistema acertó o «No coincide» si no. Las imágenes analizadas por separado se confirman una por una, desde su detalle.",
      "Si se equivocó al registrarlo, use «Cambiar» o «Quitar».",
      "Si activó «Ayudar a mejorar el modelo» en Configuración, ese caso se usará para reentrenar el sistema.",
    ],
  },
  {
    id: "configuracion", icono: "cog", titulo: "Ajustar el sistema",
    pasos: [
      "En «Configuración» puede activar el modo oscuro, cómodo en salas con poca luz.",
      "También puede elegir los colores del mapa de calor, incluida una opción apta para daltonismo.",
      "En «Seguridad de la cuenta» puede cambiar su contraseña y, si es administrador, renovar sus códigos de recuperación.",
      "En «Mis datos y privacidad» puede descargar sus datos o pedir que se corrijan o borren.",
    ],
  },
  {
    id: "respaldos", icono: "shield", titulo: "Respaldos (administrador)",
    pasos: [
      "El sistema copia la base de datos solo, cada 24 horas, y guarda las últimas 14 copias cifradas.",
      "En «Auditoría y Cuotas», sección «Respaldos de la base de datos», verá la fecha del último respaldo y del próximo.",
      "Pulse «Respaldar ahora» antes de un cambio importante, y «Descargar» para guardar una copia fuera del sistema.",
      "La copia descargada va cifrada: solo el servidor puede leerla. La restauración la hace el equipo técnico sobre una base nueva.",
    ],
  },
];

const PREGUNTAS = [
  {
    q: "Mi paciente no tiene historia clínica, ¿qué pongo?",
    a: "Pulse «Generar código anónimo» en el campo de paciente. El sistema crea un código (por ejemplo EP-7K3F2): anótelo en la ficha del paciente para encontrarlo después.",
  },
  {
    q: "¿Por qué no puedo escribir el nombre o el DNI del paciente?",
    a: "Por la Ley de Protección de Datos Personales, el sistema solo guarda el código de historia clínica. El nombre queda en el hospital, nunca en EndoScan.",
  },
  {
    q: "Escribí el código de otra forma, ¿se creó otro paciente?",
    a: "No. «hc 2026-104», «HC2026104» y «HC-2026-104» son el mismo paciente. Si escribe un código parecido a uno que ya tiene, el sistema le pregunta «¿Quiso decir…?».",
  },
  {
    q: "¿Por qué el resultado es por paciente y no por imagen?",
    a: "Porque la infección se confirma por paciente: la biopsia dice si el paciente está infectado, no si lo está una foto. Una sola imagen puede caer en una zona de aspecto normal; al juntar las imágenes de la endoscopía, el resultado es más fiable.",
  },
  {
    q: "¿Para qué sirve registrar el diagnóstico confirmado?",
    a: "Para saber si el sistema acierta con sus pacientes reales y, si usted lo autoriza, para reentrenarlo con esos casos. El administrador revisa cada versión nueva antes de ponerla en uso.",
  },
  {
    q: "El primer análisis del día tarda mucho.",
    a: "Es normal: el servidor se activa tras un rato sin uso y puede tardar cerca de un minuto. Los siguientes análisis tardan pocos segundos.",
  },
  {
    q: "Olvidé mi contraseña.",
    a: "Pulse «¿Olvidó su contraseña?» en la pantalla de ingreso y siga el enlace que le llega al correo. No necesita al administrador.",
  },
  {
    q: "Perdí el teléfono y también mis códigos de recuperación.",
    a: "En el paso del código pulse «¿Perdió su teléfono? Use un código de recuperación» y luego «¿Perdió el teléfono y los códigos? Reciba un código en su correo». Con ese código configura la verificación en su teléfono nuevo. Se avisa a usted y a los demás administradores. Para no depender solo del correo, conviene que haya siempre dos administradores: cada uno puede reiniciar la verificación del otro.",
  },
  {
    q: "Mi cuenta dice «bloqueada durante 15 minutos».",
    a: "Ocurre tras 5 intentos fallidos, para proteger su cuenta. Puede esperar 15 minutos o, si no recuerda la contraseña, restablecerla con «¿Olvidó su contraseña?»: al cambiarla, el bloqueo se levanta al instante. Las cuentas de administrador nunca se bloquean: solo deben esperar 30 segundos entre intentos.",
  },
  {
    q: "¿Dónde veo las imágenes de un análisis anterior?",
    a: "En «Historial de estudios»: pulse el estudio y verá la imagen y su mapa Grad-CAM.",
  },
];

function openPrintManual() {
  const secciones = GUIA.map((g, i) => `
    <h2>${i + 1}. ${g.titulo}</h2>
    <ol>${g.pasos.map((p) => `<li>${p}</li>`).join("")}</ol>`).join("");
  const preguntas = PREGUNTAS.map((f) => `<p><strong>${f.q}</strong><br>${f.a}</p>`).join("");

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html lang="es"><head>
<meta charset="UTF-8">
<title>Manual de usuario — EndoScan AI</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 12.5px; color: #1a1a1a; max-width: 760px; margin: 0 auto; padding: 32px; line-height: 1.6; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .sub { color: #555; margin-top: 0; }
  h2 { font-size: 15px; color: #1e3a8a; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin-top: 26px; }
  ol { padding-left: 20px; } li { margin-bottom: 6px; }
  .footer { margin-top: 40px; font-size: 10px; color: #888; border-top: 1px solid #ddd; padding-top: 12px; }
  @media print { body { padding: 16px; } }
</style></head><body>
<h1>Manual de usuario — EndoScan AI</h1>
<p class="sub">Guía paso a paso para el médico</p>
${secciones}
<h2>${GUIA.length + 1}. Preguntas frecuentes</h2>
${preguntas}
<div class="footer">EndoScan AI · Manual de usuario</div>
</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 400);
}

export function HelpScreen() {
  return h("div", { className: "content manual" },
    h("div", { className: "page-header" },
      h("div", null,
        h("h1", { className: "page-title" }, "Manual de usuario"),
        h("p", { className: "page-sub" }, "Cómo usar EndoScan AI, paso a paso"),
      ),
      h("button", { className: "btn btn-secondary", onClick: openPrintManual },
        h(I.dl, { size: 15 }), "Descargar PDF"),
    ),

    // Índice: salta a cada tarea.
    h("nav", { className: "manual-indice", "aria-label": "Contenido del manual" },
      GUIA.map((g) => h("a", { key: g.id, href: "#manual-" + g.id, className: "manual-chip",
                               onClick: (e) => { e.preventDefault();
                                 const el = document.getElementById("manual-" + g.id);
                                 if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); } },
        h(I[g.icono], { size: 13 }), g.titulo)),
      h("a", { href: "#manual-preguntas", className: "manual-chip",
               onClick: (e) => { e.preventDefault();
                 const el = document.getElementById("manual-preguntas");
                 if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); } },
        h(I.info, { size: 13 }), "Preguntas frecuentes"),
    ),

    h("div", { className: "manual-grid" },
      GUIA.map((g, i) =>
        h("section", { key: g.id, id: "manual-" + g.id, className: "card card-pad manual-seccion" },
          h("div", { className: "manual-cabecera" },
            h("span", { className: "manual-icono" }, h(I[g.icono], { size: 18 })),
            h("div", null,
              h("div", { className: "manual-num" }, "Paso " + (i + 1)),
              h("h2", { className: "manual-titulo" }, g.titulo)),
          ),
          h("ol", { className: "manual-pasos" },
            g.pasos.map((p, k) => h("li", { key: k }, p))),
        )),
    ),

    h("section", { id: "manual-preguntas", className: "card card-pad", style: { marginTop: 20 } },
      h("div", { className: "manual-cabecera" },
        h("span", { className: "manual-icono" }, h(I.info, { size: 18 })),
        h("h2", { className: "manual-titulo" }, "Preguntas frecuentes")),
      h("div", { className: "manual-preguntas" },
        PREGUNTAS.map((f) =>
          h("details", { key: f.q, className: "manual-pregunta" },
            h("summary", null, f.q),
            h("p", null, f.a)))),
    ),
  );
}
