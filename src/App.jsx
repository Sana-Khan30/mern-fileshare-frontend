import React, { useState, useEffect, useRef } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Icons as SVG components
const UploadIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 16 12 12 8 16"/>
    <line x1="12" y1="12" x2="12" y2="21"/>
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
  </svg>
);

const FileIcon = ({ type }) => {
  const isImage = type?.startsWith("image/");
  const isPDF = type === "application/pdf";
  const isVideo = type?.startsWith("video/");

  if (isImage) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>
  );
  if (isPDF) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  );
  if (isVideo) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
    </svg>
  );
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
    </svg>
  );
};

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const TrashIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>
);

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return Math.floor(diff / 60) + "m ago";
  if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
  return Math.floor(diff / 86400) + "d ago";
}

export default function App() {
  const [file, setFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const inputRef = useRef(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchFiles = async () => {
    try {
      const res = await axios.get(`${API_URL}/files`);
      setFiles(res.data);
    } catch {
      showToast("Files load nahi hue. Server check karo.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (selectedFile) => {
    const target = selectedFile || file;
    if (!target) return showToast("Pehle file select karo!", "error");

    const formData = new FormData();
    formData.append("file", target);
    setUploading(true);
    setUploadProgress(0);

    try {
      await axios.post(`${API_URL}/upload`, formData, {
        onUploadProgress: (e) => {
          setUploadProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      showToast("File successfully upload ho gayi! 🎉");
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      fetchFiles();
    } catch (err) {
      showToast(err.response?.data?.error || "Upload fail ho gaya!", "error");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) {
      setFile(dropped);
      handleUpload(dropped);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setConfirmId(null);
    try {
      await axios.delete(`${API_URL}/files/${id}`);
      setFiles((prev) => prev.filter((f) => f._id !== id));
      showToast("File delete ho gayi! 🗑️");
    } catch (err) {
      showToast(err.response?.data?.error || "Delete fail ho gaya!", "error");
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => { fetchFiles(); }, []);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg: #0a0a0f;
          --surface: #111118;
          --surface2: #1a1a24;
          --border: rgba(255,255,255,0.07);
          --accent: #6c63ff;
          --accent2: #ff6584;
          --text: #f0f0f8;
          --muted: #6b6b80;
          --success: #4ade80;
          --error: #f87171;
        }

        body {
          background: var(--bg);
          color: var(--text);
          font-family: 'DM Sans', sans-serif;
          min-height: 100vh;
        }

        .app {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 40px 20px 80px;
          position: relative;
          overflow-x: hidden;
        }

        /* Ambient glow background */
        .app::before {
          content: '';
          position: fixed;
          top: -200px;
          left: 50%;
          transform: translateX(-50%);
          width: 700px;
          height: 700px;
          background: radial-gradient(circle, rgba(108,99,255,0.12) 0%, transparent 70%);
          pointer-events: none;
          z-index: 0;
        }

        .container {
          width: 100%;
          max-width: 680px;
          position: relative;
          z-index: 1;
        }

        /* Header */
        .header {
          text-align: center;
          margin-bottom: 48px;
          animation: fadeDown 0.6s ease both;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(108,99,255,0.15);
          border: 1px solid rgba(108,99,255,0.3);
          color: #a89fff;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 5px 14px;
          border-radius: 100px;
          margin-bottom: 20px;
        }

        .badge-dot {
          width: 6px; height: 6px;
          background: #6c63ff;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        .title {
          font-family: 'Syne', sans-serif;
          font-size: clamp(36px, 6vw, 52px);
          font-weight: 800;
          line-height: 1.05;
          letter-spacing: -0.03em;
          margin-bottom: 14px;
        }

        .title span {
          background: linear-gradient(135deg, #6c63ff 0%, #ff6584 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .subtitle {
          color: var(--muted);
          font-size: 16px;
          font-weight: 300;
          line-height: 1.6;
          max-width: 420px;
          margin: 0 auto;
        }

        /* Steps */
        .steps {
          display: flex;
          gap: 0;
          margin-bottom: 36px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 20px 24px;
          animation: fadeUp 0.6s 0.1s ease both;
        }

        .step {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          text-align: center;
          position: relative;
        }

        .step:not(:last-child)::after {
          content: '';
          position: absolute;
          right: 0;
          top: 12px;
          width: 1px;
          height: 24px;
          background: var(--border);
        }

        .step-num {
          width: 28px; height: 28px;
          background: linear-gradient(135deg, #6c63ff, #ff6584);
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Syne', sans-serif;
          font-size: 13px;
          font-weight: 700;
          color: white;
        }

        .step-label {
          font-size: 12px;
          color: var(--muted);
          font-weight: 400;
          line-height: 1.3;
        }

        /* Upload zone */
        .upload-zone {
          background: var(--surface);
          border: 2px dashed var(--border);
          border-radius: 20px;
          padding: 48px 32px;
          text-align: center;
          cursor: pointer;
          transition: all 0.25s ease;
          margin-bottom: 28px;
          animation: fadeUp 0.6s 0.2s ease both;
        }

        .upload-zone:hover, .upload-zone.drag {
          border-color: rgba(108,99,255,0.5);
          background: rgba(108,99,255,0.05);
          transform: translateY(-2px);
        }

        .upload-icon-wrap {
          width: 64px; height: 64px;
          background: linear-gradient(135deg, rgba(108,99,255,0.2), rgba(255,101,132,0.1));
          border-radius: 18px;
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 16px;
          color: #6c63ff;
          transition: transform 0.2s;
        }

        .upload-zone:hover .upload-icon-wrap {
          transform: scale(1.08);
        }

        .upload-title {
          font-family: 'Syne', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin-bottom: 6px;
        }

        .upload-sub {
          font-size: 13px;
          color: var(--muted);
          margin-bottom: 20px;
        }

        .file-types {
          display: flex;
          gap: 8px;
          justify-content: center;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .chip {
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 3px 10px;
          font-size: 11px;
          color: var(--muted);
          font-weight: 500;
          letter-spacing: 0.05em;
        }

        .file-selected {
          background: rgba(108,99,255,0.1);
          border: 1px solid rgba(108,99,255,0.3);
          border-radius: 10px;
          padding: 10px 16px;
          font-size: 13px;
          color: #a89fff;
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
          justify-content: center;
        }

        input[type="file"] { display: none; }

        .btn-select {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: var(--surface2);
          border: 1px solid var(--border);
          color: var(--text);
          padding: 10px 22px;
          border-radius: 10px;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          margin-bottom: 12px;
        }

        .btn-select:hover {
          border-color: rgba(108,99,255,0.4);
          background: rgba(108,99,255,0.08);
        }

        .btn-upload {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: 100%;
          background: linear-gradient(135deg, #6c63ff, #ff6584);
          border: none;
          color: white;
          padding: 14px;
          border-radius: 12px;
          font-family: 'Syne', sans-serif;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.25s;
          letter-spacing: 0.02em;
          position: relative;
          overflow: hidden;
          animation: fadeUp 0.6s 0.3s ease both;
        }

        .btn-upload:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 30px rgba(108,99,255,0.4);
        }

        .btn-upload:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        /* Progress bar */
        .progress-wrap {
          margin-top: 14px;
          animation: fadeUp 0.3s ease both;
        }

        .progress-bar {
          height: 4px;
          background: var(--surface2);
          border-radius: 100px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #6c63ff, #ff6584);
          border-radius: 100px;
          transition: width 0.3s ease;
        }

        .progress-label {
          font-size: 12px;
          color: var(--muted);
          text-align: right;
          margin-top: 4px;
        }

        /* Files section */
        .files-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
          animation: fadeUp 0.6s 0.4s ease both;
        }

        .files-title {
          font-family: 'Syne', sans-serif;
          font-size: 18px;
          font-weight: 700;
        }

        .files-count {
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: 100px;
          padding: 3px 12px;
          font-size: 12px;
          color: var(--muted);
        }

        .file-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          animation: fadeUp 0.6s 0.45s ease both;
        }

        .file-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 16px 20px;
          display: flex;
          align-items: center;
          gap: 14px;
          transition: all 0.2s;
        }

        .file-card:hover {
          border-color: rgba(108,99,255,0.25);
          background: rgba(108,99,255,0.03);
          transform: translateX(3px);
        }

        .file-icon {
          width: 40px; height: 40px;
          background: var(--surface2);
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          color: #6c63ff;
          flex-shrink: 0;
        }

        .file-info {
          flex: 1;
          min-width: 0;
        }

        .file-name {
          font-size: 14px;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-bottom: 3px;
        }

        .file-meta {
          font-size: 12px;
          color: var(--muted);
        }

        .btn-dl {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--surface2);
          border: 1px solid var(--border);
          color: #a89fff;
          padding: 7px 14px;
          border-radius: 8px;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px;
          font-weight: 500;
          text-decoration: none;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .btn-dl:hover {
          border-color: rgba(108,99,255,0.4);
          background: rgba(108,99,255,0.1);
          color: white;
        }

        .btn-del {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: transparent;
          border: 1px solid rgba(248,113,113,0.2);
          color: #f87171;
          padding: 7px 12px;
          border-radius: 8px;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .btn-del:hover:not(:disabled) {
          background: rgba(248,113,113,0.12);
          border-color: rgba(248,113,113,0.5);
        }

        .btn-del:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .btn-confirm {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: rgba(248,113,113,0.15);
          border: 1px solid rgba(248,113,113,0.5);
          color: #f87171;
          padding: 7px 12px;
          border-radius: 8px;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
          animation: fadeUp 0.2s ease both;
        }

        .btn-confirm:hover {
          background: rgba(248,113,113,0.25);
        }

        .btn-cancel {
          display: inline-flex;
          align-items: center;
          background: var(--surface2);
          border: 1px solid var(--border);
          color: var(--muted);
          padding: 7px 10px;
          border-radius: 8px;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .btn-cancel:hover { color: var(--text); border-color: rgba(255,255,255,0.15); }

        .file-actions {
          display: flex;
          gap: 6px;
          align-items: center;
          flex-shrink: 0;
        }

        /* Empty state */
        .empty {
          text-align: center;
          padding: 56px 32px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 20px;
          color: var(--muted);
          animation: fadeUp 0.6s 0.45s ease both;
        }

        .empty svg { margin-bottom: 12px; opacity: 0.3; }
        .empty p { font-size: 14px; }

        /* Toast */
        .toast {
          position: fixed;
          bottom: 30px;
          left: 50%;
          transform: translateX(-50%) translateY(0);
          background: var(--surface2);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 12px 22px;
          font-size: 14px;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 10px;
          z-index: 100;
          animation: slideUp 0.3s ease both;
          white-space: nowrap;
          box-shadow: 0 8px 32px rgba(0,0,0,0.4);
        }

        .toast.success { border-color: rgba(74,222,128,0.3); color: var(--success); }
        .toast.error { border-color: rgba(248,113,113,0.3); color: var(--error); }

        /* Skeleton loader */
        .skeleton {
          background: linear-gradient(90deg, var(--surface) 25%, var(--surface2) 50%, var(--surface) 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: 14px;
          height: 72px;
        }

        /* Spinner */
        .spinner {
          width: 18px; height: 18px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          flex-shrink: 0;
        }

        /* Footer */
        .footer {
          margin-top: 48px;
          text-align: center;
          font-size: 12px;
          color: var(--muted);
          animation: fadeUp 0.6s 0.5s ease both;
        }

        @keyframes fadeDown { from { opacity:0; transform:translateY(-16px); } to { opacity:1; transform:none; } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:none; } }
        @keyframes slideUp { from { opacity:0; transform:translateX(-50%) translateY(16px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
        @keyframes spin { to { transform:rotate(360deg); } }
        @keyframes shimmer { to { background-position: -200% 0; } }

        @media (max-width: 480px) {
          .steps { flex-direction: column; gap: 12px; }
          .step:not(:last-child)::after { display: none; }
          .file-card { flex-wrap: wrap; }
        }
      `}</style>

      <div className="app">
        <div className="container">

          {/* Header */}
          <div className="header">
            <div className="badge">
              <span className="badge-dot" />
              Secure Cloud Storage
            </div>
            <h1 className="title">Share Files<br /><span>Instantly.</span></h1>
            <p className="subtitle">
              Upload karo, store karo, aur apni files duniya ke saath share karo — bilkul free, bilkul simple.
            </p>
          </div>

          {/* How it works */}
          <div className="steps">
            {[
              { n: "1", label: "File choose karo apne device se" },
              { n: "2", label: "Upload button dabao" },
              { n: "3", label: "Link se download ya view karo" },
            ].map((s) => (
              <div className="step" key={s.n}>
                <div className="step-num">{s.n}</div>
                <span className="step-label">{s.label}</span>
              </div>
            ))}
          </div>

          {/* Upload Zone */}
          <div
            className={`upload-zone${dragOver ? " drag" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <div className="upload-icon-wrap">
              <UploadIcon />
            </div>
            <div className="upload-title">
              {dragOver ? "Drop kar do! 🎯" : "File yahan drop karo"}
            </div>
            <div className="upload-sub">ya click karke select karo</div>

            <div className="file-types">
              {["PDF", "IMG", "DOC", "VIDEO", "ZIP", "Any"].map(t => (
                <span className="chip" key={t}>{t}</span>
              ))}
            </div>

            {file && (
              <div className="file-selected" onClick={(e) => e.stopPropagation()}>
                <FileIcon type={file.type} />
                <span>{file.name}</span>
                <span style={{ color: "var(--muted)", marginLeft: 4 }}>
                  ({formatFileSize(file.size)})
                </span>
              </div>
            )}

            <label className="btn-select" onClick={(e) => e.stopPropagation()} htmlFor="file-input">
              📁 File Browse Karo
            </label>
            <input
              ref={inputRef}
              id="file-input"
              type="file"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </div>

          {/* Upload Button */}
          <button
            className="btn-upload"
            onClick={() => handleUpload()}
            disabled={uploading || !file}
          >
            {uploading ? (
              <><div className="spinner" /> Uploading... {uploadProgress}%</>
            ) : (
              <><UploadIcon /> Upload Karo</>
            )}
          </button>

          {/* Progress */}
          {uploading && (
            <div className="progress-wrap">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
              </div>
              <div className="progress-label">{uploadProgress}% complete</div>
            </div>
          )}

          {/* Files List */}
          <div style={{ marginTop: 40 }}>
            <div className="files-header">
              <h2 className="files-title">Uploaded Files</h2>
              <span className="files-count">{files.length} files</span>
            </div>

            {loading ? (
              <div className="file-list">
                {[1, 2, 3].map(i => <div className="skeleton" key={i} />)}
              </div>
            ) : files.length === 0 ? (
              <div className="empty">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                <p>Abhi koi file nahi hai.<br />Pehli file upload karo!</p>
              </div>
            ) : (
              <div className="file-list">
                {files.map((f) => (
                  <div className="file-card" key={f._id} style={{ opacity: deletingId === f._id ? 0.5 : 1, transition: "opacity 0.3s" }}>
                    <div className="file-icon">
                      <FileIcon type={f.type} />
                    </div>
                    <div className="file-info">
                      <div className="file-name">{f.name}</div>
                      <div className="file-meta">
                        {f.createdAt ? timeAgo(f.createdAt) : ""}
                        {f.size ? ` · ${formatFileSize(f.size)}` : ""}
                      </div>
                    </div>
                    <div className="file-actions">
                      <a className="btn-dl" href={f.url} target="_blank" rel="noreferrer">
                        <DownloadIcon /> View
                      </a>
                      {confirmId === f._id ? (
                        <>
                          <button className="btn-confirm" onClick={() => handleDelete(f._id)} disabled={deletingId === f._id}>
                            {deletingId === f._id ? "..." : "✓ Haan"}
                          </button>
                          <button className="btn-cancel" onClick={() => setConfirmId(null)}>✕</button>
                        </>
                      ) : (
                        <button className="btn-del" onClick={() => setConfirmId(f._id)} disabled={!!deletingId}>
                          <TrashIcon />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="footer">
            Built with ❤️ using MERN + Cloudinary &nbsp;·&nbsp; Files are stored securely
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === "success" ? "✓" : "✕"} {toast.msg}
        </div>
      )}
    </>
  );
}