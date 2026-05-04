
```javascript
import Anthropic from "@anthropic-ai/sdk";
import http from "http";
import url from "url";

const client = new Anthropic();

// Mini servidor HTTP con rutas básicas
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  // Configurar headers CORS y Content-Type
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  // Manejo de OPTIONS
  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // Ruta: GET /
  if (pathname === "/" && req.method === "GET") {
    const response = {
      mensaje: "Bienvenido al mini servidor HTTP",
      rutas_disponibles: {
        "/": "GET - Esta página",
        "/status": "GET - Estado del servidor",
        "/chat": "GET/POST - Chat con Claude AI",
        "/info": "GET - Información del sistema",
      },
      instrucciones: "Usa ?mensaje=tu_pregunta en /chat para hacer consultas",
    };
    res.writeHead(200);
    res.end(JSON.stringify(response, null, 2));
    return;
  }

  // Ruta: GET /status
  if (pathname === "/status" && req.method === "GET") {
    const response = {
      estado: "activo",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memoria: process.memoryUsage(),
    };
    res.writeHead(200);
    res.end(JSON.stringify(response, null, 2));
    return;
  }

  // Ruta: GET /info
  if (pathname === "/info" && req.method === "GET") {
    const response = {
      servidor: "Mini HTTP Server con Node.js",
      version: "1.0.0",
      node_version: process.version,
      plataforma: process.platform,
      arquitectura: process.arch,
      pid: process.pid,
    };
    res.writeHead(200);
    res.end(JSON.stringify(response, null, 2));
    return;
  }

  // Ruta: GET/POST /chat
  if (pathname === "/chat") {
    let mensaje = query.mensaje || "";

    // Si es POST, leer el body
    if (req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk.toString();
      });
      req.on("end", async () => {
        try {
          const data = JSON.parse(body);
          mensaje = data.mensaje || "";
          await manejarChat(mensaje, res);
        } catch (error) {
          res.writeHead(400);
          res.end(JSON.stringify({ error: "JSON inválido en el body" }));
        }
      });
    } else if (req.method === "GET") {
      // GET - usar query parameter
      if (!mensaje) {
        res.writeHead(400);
        res.end(
          JSON.stringify({
            error: "Parámetro 'mensaje' requerido",
            ejemplo: "/chat?mensaje=Hola",
          })
        );
        return;
      }
      await manejarChat(mensaje, res);
    } else {
      res.writeHead(405);
      res.end(JSON.stringify({ error: "Método no permitido" }));
    }
    return;
  }

  // Ruta no encontrada
  res.writeHead(404);
  res.end(
    JSON.stringify({
      error: "Ruta no encontrada",
      ruta_solicitada: pathname,
      sugerencia: "Visita / para ver las rutas disponibles",
    })
  );
});

// Función para manejar el chat con Claude
async function manejarChat(mensaje, res) {
  try {
    const response = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: mensaje,
        },
      ],
    });

    const respuesta = response.content[0];
    const resultado = {
      pregunta: mensaje,
      respuesta:
        respuesta.type === "text" ? respuesta.text : "Respuesta no disponible",
      modelo: "Claude 3.5 Sonnet",
      timestamp: new Date().toISOString(),
    };

    res.writeHead(200);
    res.end(JSON.stringify(resultado, null, 2));
  } catch (error) {
    console.error("Error al consultar Claude:", error);
    res.writeHead(500);
    res.end(
      JSON.stringify({
        error: "Error al procesar la solicitud",
        detalles: error.message,
      })
    );
  }
}

// Iniciar servidor
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║           Mini Servidor HTTP con IA - ACTIVO                  ║
║────────────────────────────────────────────────────────────────║
║ Servidor escuchando en: http://localhost:${PORT}                    ║
║                                                                ║
║ RUTAS DISPONIBLES:                                             ║
║   GET  /              - Página principal                       ║
║   GET  /status        - Estado del servidor                    ║
║   GET  /info          