// @ts-nocheck
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { listDocuments, searchDocuments, getDocument, uploadDocument } from "./services/api";

const C = {
  bg: "#0a0e17", surface: "#111827", border: "#1e2d45",
  orange: "#f97316", blue: "#38bdf8", green: "#22c55e",
  red: "#ef4444", text: "#e2e8f0", muted: "#64748b",
};

const S: Record<string, any> = {
  app: { background: C.bg, minHeight: "100vh", color: C.text, fontFamily: "'Space Mono', monospace", fontSize: 14 },
  nav: { borderBottom: `1px solid ${C.border}`, padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(10,14,23,0.97)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 100 },
  logo: { fontFamily: "'Satoshi', sans-serif", fontSize: 20, fontWeight: 800, color: C.text },
  badge: { fontSize: 10, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", padding: "4px 10px", border: `1px solid rgba(56,189,248,0.3)`, color: C.blue, background: "rgba(56,189,248,0.08)" },
  main: { maxWidth: 1200, margin: "0 auto", padding: "48px 32px", position: "relative", zIndex: 1 },
  heroLabel: { fontSize: 11, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: C.orange, marginBottom: 12 },
  heroTitle: { fontFamily: "'Satoshi', sans-serif", fontSize: "clamp(32px, 6vw, 56px)", fontWeight: 800, color: C.text, lineHeight: 1.1, marginBottom: 12 },
  heroSub: { fontSize: 15, color: C.muted, marginBottom: 32 },
  uploadArea: { border: `2px dashed ${C.border}`, padding: "48px 32px", textAlign: "center", cursor: "pointer", transition: "all 0.2s", marginBottom: 32 },
  uploadLabel: { fontFamily: "'Satoshi', sans-serif", fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 8 },
  searchRow: { display: "flex", gap: 12, marginBottom: 32 },
  searchInput: { flex: 1, background: C.surface, border: `1px solid ${C.border}`, color: C.text, fontFamily: "'Space Mono', monospace", fontSize: 13, padding: "12px 16px", outline: "none" },
  btnPrimary: { background: C.orange, color: C.bg, fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700, padding: "12px 24px", border: "none", cursor: "pointer", textTransform: "uppercase", letterSpacing: 2 },
  btnOutline: { background: "transparent", color: C.orange, border: `1px solid ${C.orange}`, fontFamily: "'Space Mono', monospace", fontSize: 12, fontWeight: 700, padding: "12px 24px", cursor: "pointer", textTransform: "uppercase", letterSpacing: 2 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 20 },
  card: { background: C.surface, border: `1px solid ${C.border}`, padding: 24, cursor: "pointer", transition: "border-color 0.2s" },
  cardHeader: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 12 },
  cardName: { fontFamily: "'Satoshi', sans-serif", fontSize: 16, fontWeight: 700, color: C.text },
  cardMeta: { fontSize: 11, color: C.muted, marginBottom: 16 },
  tagRow: { display: "flex", gap: 6, flexWrap: "wrap" },
  tag: { fontSize: 10, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", padding: "3px 8px", border: `1px solid ${C.border}`, color: C.blue },
  modal: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 },
  modalContent: { background: C.surface, border: `1px solid ${C.border}`, padding: 32, maxWidth: 800, width: "100%", maxHeight: "90vh", overflowY: "auto" },
  modalTitle: { fontFamily: "'Satoshi', sans-serif", fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 16 },
  kvGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 },
  kvItem: { background: C.bg, border: `1px solid ${C.border}`, padding: 12 },
  kvKey: { fontSize: 10, fontWeight: 700, color: C.orange, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  kvValue: { fontSize: 13, color: C.text },
  rawText: { background: C.bg, border: `1px solid ${C.border}`, padding: 16, fontSize: 12, color: C.muted, lineHeight: 1.8, whiteSpace: "pre-wrap", maxHeight: 300, overflowY: "auto" },
  sectionTitle: { fontFamily: "'Satoshi', sans-serif", fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 12 },
};

function statusBadge(status: string) {
  const map: Record<string, any> = {
    processed: { color: C.green, border: `1px solid rgba(34,197,94,0.3)`, bg: "rgba(34,197,94,0.08)", label: "✓ Processado" },
    processing: { color: C.blue, border: `1px solid rgba(56,189,248,0.3)`, bg: "rgba(56,189,248,0.08)", label: "⟳ Processando" },
    error: { color: C.red, border: `1px solid rgba(239,68,68,0.3)`, bg: "rgba(239,68,68,0.08)", label: "✕ Erro" },
  };
  const s = map[status] ?? map.processing;
  return <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", padding: "3px 8px", color: s.color, border: s.border, background: s.bg }}>{s.label}</span>;
}

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [tab, setTab] = useState("all");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const docs = await listDocuments();
      setDocuments(docs);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      await uploadDocument(file);
      setTimeout(load, 3000);
    } catch (e) { console.error(e); }
    finally { setUploading(false); }
  };

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      const results = await searchDocuments(query);
      setSearchResults(results);
      setTab("search");
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleCardClick = async (docId) => {
    try {
      const doc = await getDocument(docId);
      setSelected(doc);
    } catch (e) { console.error(e); }
  };

  const displayDocs = tab === "search" && searchResults
    ? searchResults.map(r => documents.find(d => d.documentId === r.documentId) ?? r)
    : documents;

  return (
    <>
      <style>{`
        @import url('https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700,900&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: #f97316; }
        input::placeholder { color: #64748b; }
        body { background: #0a0e17; }
        body::before {
          content: '';
          position: fixed; inset: 0;
          background-image: linear-gradient(rgba(30,45,69,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(30,45,69,0.2) 1px, transparent 1px);
          background-size: 48px 48px;
          pointer-events: none; z-index: 0;
        }
      `}</style>

      <div style={S.app}>
        <nav style={S.nav}>
          <span style={S.logo}>Doc<span style={{ color: C.orange }}>Flow</span></span>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={S.badge}>AWS Textract</span>
            <span style={{ ...S.badge, color: C.green, border: `1px solid rgba(34,197,94,0.3)`, background: "rgba(34,197,94,0.08)" }}>OpenSearch</span>
          </div>
        </nav>

        <main style={S.main}>
          <motion.div style={{ marginBottom: 48 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p style={S.heroLabel}>// Processamento Inteligente de Documentos</p>
            <h1 style={S.heroTitle}>Extraia dados de qualquer<br /><span style={{ color: C.orange }}>documento</span> automaticamente.</h1>
            <p style={S.heroSub}>Upload → Textract analisa → Dados estruturados salvos → Busca full-text disponível.</p>
          </motion.div>

          <motion.div
            style={{ ...S.uploadArea, borderColor: dragOver ? C.orange : C.border, background: dragOver ? "rgba(249,115,22,0.05)" : "transparent" }}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleUpload(f); }}
            onClick={() => document.getElementById("fileInput")?.click()}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          >
            <input id="fileInput" type="file" accept=".pdf,.png,.jpg,.jpeg,.tiff" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }} />
            <p style={{ fontSize: 32, marginBottom: 12 }}>📄</p>
            <p style={S.uploadLabel}>{uploading ? "Enviando documento..." : "Arraste um arquivo ou clique para fazer upload"}</p>
            <p style={{ fontSize: 13, color: C.muted }}>PDF, PNG, JPG, TIFF — Textract extrai automaticamente</p>
          </motion.div>

          <div style={S.searchRow}>
            <input style={S.searchInput} placeholder="🔍 Buscar em todos os documentos..." value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSearch()} />
            <button style={S.btnPrimary} onClick={handleSearch}>Buscar</button>
            {tab === "search" && <button style={S.btnOutline} onClick={() => { setTab("all"); setSearchResults(null); setQuery(""); }}>← Todos</button>}
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
            {["all", "search"].map(t => (
              <button key={t} style={{ ...S.btnOutline, ...(tab === t ? { background: C.orange, color: C.bg } : {}), fontSize: 10, padding: "6px 14px" }} onClick={() => setTab(t)}>
                {t === "all" ? `Todos (${documents.length})` : `Resultados (${searchResults?.length ?? 0})`}
              </button>
            ))}
          </div>

          {loading ? (
            <p style={{ color: C.muted, textAlign: "center", padding: 48 }}>Carregando...</p>
          ) : displayDocs.length === 0 ? (
            <p style={{ color: C.muted, textAlign: "center", padding: 48 }}>
              {tab === "search" ? "Nenhum resultado encontrado." : "Nenhum documento ainda. Faça um upload!"}
            </p>
          ) : (
            <div style={S.grid}>
              {displayDocs.map((doc, i) => (
                <motion.div key={doc.documentId} style={S.card} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  onClick={() => handleCardClick(doc.documentId)}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = C.orange)}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = C.border)}
                >
                  <div style={S.cardHeader}>
                    <span style={S.cardName}>{doc.fileName}</span>
                    {statusBadge(doc.status)}
                  </div>
                  <p style={S.cardMeta}>{new Date(doc.uploadedAt).toLocaleDateString("pt-BR")} · {doc.confidence ? `${doc.confidence}% confiança` : "—"}</p>
                  <div style={S.tagRow}>
                    {doc.keyValuePairs && Object.keys(doc.keyValuePairs).slice(0, 3).map((k) => (
                      <span key={k} style={S.tag}>{k}</span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </main>

        <AnimatePresence>
          {selected && (
            <motion.div style={S.modal} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}>
              <motion.div style={S.modalContent} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                  <h2 style={S.modalTitle}>{selected.fileName}</h2>
                  <button style={{ ...S.btnOutline, padding: "6px 12px" }} onClick={() => setSelected(null)}>✕</button>
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
                  {statusBadge(selected.status)}
                  <span style={{ ...S.tag, color: C.orange, borderColor: "rgba(249,115,22,0.3)" }}>{selected.confidence}% confiança</span>
                </div>
                {selected.keyValuePairs && Object.keys(selected.keyValuePairs).length > 0 && (
                  <>
                    <h3 style={S.sectionTitle}>Campos Extraídos</h3>
                    <div style={S.kvGrid}>
                      {Object.entries(selected.keyValuePairs).map(([k, v]) => (
                        <div key={k} style={S.kvItem}>
                          <p style={S.kvKey}>{k}</p>
                          <p style={S.kvValue}>{String(v)}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {selected.tables && selected.tables.length > 0 && (
                  <>
                    <h3 style={S.sectionTitle}>Tabelas Detectadas</h3>
                    {selected.tables.map((table, i) => (
                      <div key={i} style={{ overflowX: "auto", marginBottom: 16 }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                          {table.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} style={{ border: `1px solid ${C.border}`, padding: "8px 12px", background: ri === 0 ? C.border : "transparent", color: ri === 0 ? C.text : C.muted }}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </table>
                      </div>
                    ))}
                  </>
                )}
                {selected.rawText && (
                  <>
                    <h3 style={S.sectionTitle}>Texto Completo</h3>
                    <div style={S.rawText}>{selected.rawText}</div>
                  </>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
