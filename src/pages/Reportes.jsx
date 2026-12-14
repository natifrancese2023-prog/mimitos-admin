import { useState } from "react";
import axios from "axios";
import "./Reportes.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

function getAuthHeader() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const MODULOS = [
  { value: "ventas", label: "Ventas", icono: "💰" },
  { value: "facturas", label: "Facturas", icono: "🧾" },
  { value: "compras", label: "Compras", icono: "🛒" },
  { value: "gastos", label: "Gastos", icono: "💸" },
  { value: "caja", label: "Caja", icono: "🏦" },
  { value: "clientes", label: "Clientes", icono: "👥" },
  { value: "cuenta-corriente", label: "Cuenta Corriente", icono: "💳" },
  { value: "stock", label: "Stock", icono: "📦" },
  { value: "rentabilidad", label: "Rentabilidad", icono: "📈" },
  {
    value: "ajustes-inventario",
    label: "Ajustes de Inventario",
    icono: "🔧",
  },
  { value: "productos", label: "Productos", icono: "🏷️" },
  {
    value: "historial-precios",
    label: "Historial de Precios",
    icono: "💲",
  },
  {
    value: "historial-costos",
    label: "Historial de Costos",
    icono: "📊",
  },
  { value: "proveedores", label: "Proveedores", icono: "🚚" },
  {
    value: "compras-sugeridas",
    label: "Compras Sugeridas",
    icono: "🛍️",
  },
  {
    value: "facturas-anuladas",
    label: "Facturas Anuladas",
    icono: "❌",
  },
  {
    value: "notas-credito",
    label: "Notas de Crédito",
    icono: "↩️",
  },
  {
    value: "ventas-categoria",
    label: "Ventas por Categoría",
    icono: "📊",
  },
];

/* =========================================================
   UTILIDADES
========================================================= */

function formatearTitulo(texto) {
  if (!texto) return "";

  return String(texto)
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

function formatearMoneda(valor) {
  if (valor === null || valor === undefined || valor === "") {
    return "-";
  }

  const numero = Number(valor);

  if (Number.isNaN(numero)) {
    return valor;
  }

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  }).format(numero);
}

function formatearNumero(valor) {
  if (valor === null || valor === undefined || valor === "") {
    return "-";
  }

  const numero = Number(valor);

  if (Number.isNaN(numero)) {
    return valor;
  }

  return new Intl.NumberFormat("es-AR").format(numero);
}

function formatearFecha(valor) {
  if (!valor) return "-";

  if (
    typeof valor === "string" &&
    /^\d{4}-\d{2}-\d{2}/.test(valor)
  ) {
    const fecha = new Date(valor);

    if (!Number.isNaN(fecha.getTime())) {
      return new Intl.DateTimeFormat("es-AR", {
        dateStyle: "short",
        timeStyle: valor.includes("T") ? "short" : undefined,
      }).format(fecha);
    }
  }

  return valor;
}

function esFecha(valor) {
  if (typeof valor !== "string") return false;

  return (
    /^\d{4}-\d{2}-\d{2}/.test(valor) ||
    /^\d{4}-\d{2}-\d{2}T/.test(valor)
  );
}

function esMonedaCampo(nombre) {
  if (!nombre) return false;

  const campo = nombre.toLowerCase();

  return [
    "total",
    "monto",
    "saldo",
    "precio",
    "costo",
    "subtotal",
    "ganancia",
    "importe",
    "facturacion",
    "ventas",
    "compras",
    "gastos",
    "diferencia",
    "valor",
  ].some((palabra) => campo.includes(palabra));
}

function esNumero(valor) {
  if (typeof valor === "number") return true;

  if (
    typeof valor === "string" &&
    valor.trim() !== "" &&
    !Number.isNaN(Number(valor))
  ) {
    return true;
  }

  return false;
}

function formatearValor(valor, campo = "") {
  if (valor === null || valor === undefined || valor === "") {
    return "-";
  }

  if (typeof valor === "boolean") {
    return valor ? "Sí" : "No";
  }

  if (esFecha(valor)) {
    return formatearFecha(valor);
  }

  if (esNumero(valor)) {
    if (esMonedaCampo(campo)) {
      return formatearMoneda(valor);
    }

    return formatearNumero(valor);
  }

  return String(valor);
}

/* =========================================================
   TARJETAS DE RESUMEN
========================================================= */

function ResumenReporte({ resumen }) {
  if (!resumen) return null;

  const datos = Array.isArray(resumen)
    ? resumen[0] || {}
    : resumen;

  if (
    typeof datos !== "object" ||
    datos === null ||
    Array.isArray(datos)
  ) {
    return null;
  }

  const entradas = Object.entries(datos).filter(
    ([, valor]) =>
      valor !== null &&
      valor !== undefined &&
      typeof valor !== "object"
  );

  if (!entradas.length) return null;

  return (
    <section className="reporte-seccion reporte-resumen">
      <div className="reporte-seccion-header">
        <div>
          <span className="reporte-seccion-kicker">Resumen</span>
          <h3>Resumen del período</h3>
        </div>
      </div>

      <div className="resumen-grid">
        {entradas.map(([campo, valor]) => (
          <div className="resumen-card" key={campo}>
            <span className="resumen-card-label">
              {formatearTitulo(campo)}
            </span>

            <strong className="resumen-card-valor">
              {formatearValor(valor, campo)}
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}

/* =========================================================
   TABLAS
========================================================= */

function TablaReporte({ titulo, datos }) {
  if (!Array.isArray(datos) || datos.length === 0) {
    return (
      <section className="reporte-seccion">
        <div className="reporte-seccion-header">
          <div>
            <span className="reporte-seccion-kicker">Detalle</span>
            <h3>{titulo}</h3>
          </div>
        </div>

        <div className="reporte-sin-datos">
          No hay datos para mostrar en este período.
        </div>
      </section>
    );
  }

  const filas = datos.filter(
    (fila) => fila && typeof fila === "object"
  );

  if (!filas.length) {
    return null;
  }

  const columnas = [
    ...new Set(
      filas.flatMap((fila) => Object.keys(fila))
    ),
  ];

  return (
    <section className="reporte-seccion">
      <div className="reporte-seccion-header">
        <div>
          <span className="reporte-seccion-kicker">Detalle</span>
          <h3>{titulo}</h3>
        </div>

        <span className="reporte-contador">
          {filas.length} registros
        </span>
      </div>

      <div className="tabla-wrapper">
        <table className="reporte-tabla">
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th key={columna}>
                  {formatearTitulo(columna)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filas.map((fila, index) => (
              <tr key={index}>
                {columnas.map((columna) => {
                  const valor = fila[columna];

                  return (
                    <td key={columna}>
                      {typeof valor === "object" && valor !== null
                        ? JSON.stringify(valor)
                        : formatearValor(valor, columna)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* =========================================================
   SECCIONES AUTOMÁTICAS
========================================================= */

const ORDEN_SECCIONES = [
  "porDia",
  "productos",
  "porProducto",
  "porProveedor",
  "porCategoria",
  "porFormaPago",
  "porOrigen",
  "porCliente",
  "clientes",
  "movimientos",
  "stockActual",
  "historial",
  "detalle",
  "notasCredito",
  "facturas",
  "proveedores",
  "ajustes",
];

function esArrayDeObjetos(valor) {
  return (
    Array.isArray(valor) &&
    valor.length > 0 &&
    valor.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        !Array.isArray(item)
    )
  );
}

function SeccionesReporte({ datos }) {
  if (!datos || typeof datos !== "object") return null;

  const claves = Object.keys(datos).filter(
    (clave) =>
      clave !== "periodo" &&
      clave !== "resumen"
  );

  claves.sort((a, b) => {
    const ia = ORDEN_SECCIONES.indexOf(a);
    const ib = ORDEN_SECCIONES.indexOf(b);

    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;

    return ia - ib;
  });

  return (
    <div className="reporte-secciones">
      {claves.map((clave) => {
        const valor = datos[clave];

        if (esArrayDeObjetos(valor)) {
          return (
            <TablaReporte
              key={clave}
              titulo={formatearTitulo(clave)}
              datos={valor}
            />
          );
        }

        if (
          valor &&
          typeof valor === "object" &&
          !Array.isArray(valor)
        ) {
          const entries = Object.entries(valor).filter(
            ([, v]) =>
              v !== null &&
              v !== undefined &&
              typeof v !== "object"
          );

          if (entries.length) {
            return (
              <section
                className="reporte-seccion"
                key={clave}
              >
                <div className="reporte-seccion-header">
                  <div>
                    <span className="reporte-seccion-kicker">
                      Información
                    </span>
                    <h3>{formatearTitulo(clave)}</h3>
                  </div>
                </div>

                <div className="datos-grid">
                  {entries.map(([campo, v]) => (
                    <div className="dato-item" key={campo}>
                      <span>
                        {formatearTitulo(campo)}
                      </span>

                      <strong>
                        {formatearValor(v, campo)}
                      </strong>
                    </div>
                  ))}
                </div>
              </section>
            );
          }
        }

        if (
          valor !== null &&
          valor !== undefined &&
          typeof valor !== "object"
        ) {
          return (
            <section
              className="reporte-seccion"
              key={clave}
            >
              <div className="dato-simple">
                <span>
                  {formatearTitulo(clave)}
                </span>

                <strong>
                  {formatearValor(valor, clave)}
                </strong>
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}

/* =========================================================
   COMPONENTE PRINCIPAL
========================================================= */

export default function Reportes() {
  const hoy = new Date()
    .toISOString()
    .split("T")[0];

  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(hoy);
  const [modulo, setModulo] = useState("ventas");

  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const moduloActual =
    MODULOS.find((m) => m.value === modulo);

  async function generarReporte() {
    if (!desde || !hasta) {
      setError("Seleccioná el período.");
      return;
    }

    if (desde > hasta) {
      setError(
        "La fecha desde no puede ser posterior a la fecha hasta."
      );
      return;
    }

    setCargando(true);
    setError("");
    setDatos(null);

    try {
      const response = await axios.get(
        `${API_URL}/reportes/${modulo}`,
        {
          params: {
            desde,
            hasta,
          },
          headers: getAuthHeader(),
        }
      );

      setDatos(response.data);
    } catch (err) {
      console.error(
        "Error generando reporte:",
        err
      );

      setError(
        err.response?.data?.error ||
          "No se pudo generar el reporte."
      );
    } finally {
      setCargando(false);
    }
  }

  function exportarReporte() {
    if (!datos) return;

    const contenido = JSON.stringify(
      datos,
      null,
      2
    );

    const blob = new Blob([contenido], {
      type: "application/json",
    });

    const url =
      URL.createObjectURL(blob);

    const a =
      document.createElement("a");

    a.href = url;

    a.download =
      `reporte-${modulo}-${desde}-${hasta}.json`;

    a.click();

    URL.revokeObjectURL(url);
  }

  function imprimirReporte() {
    window.print();
  }

  return (
    <div className="reportes-page">

      {/* HEADER */}

      <div className="reportes-header">
        <div>
          <span className="reportes-kicker">
            ANÁLISIS DEL NEGOCIO
          </span>

          <h1>Reportes</h1>

          <p>
            Consultá y analizá la información
            de tu negocio por período.
          </p>
        </div>
      </div>

      {/* FILTROS */}

      <div className="reportes-filtros">

        <div className="reporte-field">
          <label>Desde</label>

          <input
            type="date"
            value={desde}
            onChange={(e) =>
              setDesde(e.target.value)
            }
          />
        </div>

        <div className="reporte-field">
          <label>Hasta</label>

          <input
            type="date"
            value={hasta}
            onChange={(e) =>
              setHasta(e.target.value)
            }
          />
        </div>

        <div className="reporte-field reporte-modulo">
          <label>Módulo</label>

          <select
            value={modulo}
            onChange={(e) =>
              setModulo(e.target.value)
            }
          >
            {MODULOS.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.icono} {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="reporte-filtros-acciones">
          <button
            className="btn-generar-reporte"
            onClick={generarReporte}
            disabled={cargando}
          >
            {cargando
              ? "Generando..."
              : "Generar reporte"}
          </button>
        </div>

      </div>

      {/* ERROR */}

      {error && (
        <div className="reportes-alerta error">
          <span>⚠️</span>
          {error}
        </div>
      )}

      {/* CARGANDO */}

      {cargando && (
        <div className="reportes-cargando">
          <div className="spinner"></div>
          <strong>
            Generando reporte...
          </strong>
          <span>
            Estamos preparando la información.
          </span>
        </div>
      )}

      {/* RESULTADO */}

      {datos && !cargando && (
        <div className="reporte-resultado">

          {/* CABECERA DEL REPORTE */}

          <div className="reporte-resultado-header">

            <div className="reporte-titulo">

              <div className="reporte-icono">
                {moduloActual?.icono}
              </div>

              <div>
                <span className="reporte-kicker">
                  REPORTE
                </span>

                <h2>
                  {moduloActual?.label}
                </h2>

                <p>
                  Período:{" "}
                  <strong>{desde}</strong>
                  {" → "}
                  <strong>{hasta}</strong>
                </p>
              </div>

            </div>

            <div className="reporte-acciones">

              <button
                className="btn-secundario"
                onClick={imprimirReporte}
              >
                🖨️ Imprimir
              </button>

              <button
                className="btn-secundario"
                onClick={exportarReporte}
              >
                📥 Exportar
              </button>

            </div>

          </div>

          {/* RESUMEN */}

          <ResumenReporte
            resumen={datos.resumen}
          />

          {/* RESTO DE INFORMACIÓN */}

          <SeccionesReporte
            datos={datos}
          />

        </div>
      )}

      {/* VACÍO */}

      {!datos &&
        !cargando &&
        !error && (
          <div className="reportes-vacio">

            <div className="reportes-vacio-icono">
              📊
            </div>

            <strong>
              Generá un reporte
            </strong>

            <p>
              Seleccioná un período y un
              módulo para consultar la
              información de tu negocio.
            </p>

          </div>
        )}

    </div>
  );
}