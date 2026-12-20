
import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  FileImage,
  File,
  Upload,
  Search,
  Download,
  Trash2,
  FolderOpen,
  Sparkles,
  X,
  AlertCircle,
  CalendarDays,
  IndianRupee,
  Hash,
  Loader2,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./documents.css";

type DocumentRecord = {
  id: string;
  building_id: string | null;
  title: string;
  description: string | null;
  category: string;
  file_name: string;
  file_path: string;
  uploaded_by: string | null;
  created_at: string;
};

type Building = {
  id: string;
  name: string;
};

type AnalysisResult = {
  service: string;
  status: string;
  filename: string;
  document_type: string;
  classification_confidence: number;
  page_count: number;
  character_count: number;
  dates: string[];
  amounts: string[];
  reference_numbers: string[];
  review_flags: string[];
  extracted_text: string;
  analysis_notice: string;
};

type Props = {
  role: string;
};

const BUCKET = "community-documents";
const AI_API = "https://estateos-kfz4.onrender.com";

const categories = [
  "General",
  "Rules",
  "Legal",
  "Financial",
  "Maintenance",
  "Safety",
];

export default function Documents({ role }: Props) {
  const canManage = role === "owner" || role === "manager";

  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [buildingId, setBuildingId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // AI Document Intelligence state
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState("");

  async function loadData() {
    setLoading(true);

    const [documentResult, buildingResult] = await Promise.all([
      supabase
        .from("community_documents")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("community_buildings")
        .select("id, name")
        .order("name"),
    ]);

    if (documentResult.error) {
      console.error(documentResult.error);
      alert("Could not load documents: " + documentResult.error.message);
    } else {
      setDocuments(documentResult.data || []);
    }

    if (buildingResult.error) {
      console.error(buildingResult.error);
    } else {
      setBuildings(buildingResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        doc.title.toLowerCase().includes(searchText) ||
        doc.file_name.toLowerCase().includes(searchText) ||
        (doc.description || "").toLowerCase().includes(searchText);

      const matchesCategory =
        categoryFilter === "All" || doc.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [documents, search, categoryFilter]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setCategory("General");
    setBuildingId("");
    setSelectedFile(null);
    setShowForm(false);
  }

  async function uploadDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage || !selectedFile) {
      alert("Please select a document.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      alert("File size must be 10 MB or less.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      alert("Only PDF, PNG, JPG, JPEG, DOC and DOCX files are allowed.");
      return;
    }

    setUploading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const safeFileName = selectedFile.name.replace(
        /[^a-zA-Z0-9._-]/g,
        "_"
      );

      const filePath = `${user.id}/${crypto.randomUUID()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, selectedFile, {
          upsert: false,
          contentType: selectedFile.type,
        });

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase
        .from("community_documents")
        .insert({
          building_id: buildingId || null,
          title: title.trim(),
          description: description.trim() || null,
          category,
          file_name: selectedFile.name,
          file_path: filePath,
          uploaded_by: user.id,
        });

      if (insertError) {
        await supabase.storage.from(BUCKET).remove([filePath]);
        throw insertError;
      }

      resetForm();
      await loadData();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown upload error";
      alert("Upload failed: " + message);
    } finally {
      setUploading(false);
    }
  }

  async function downloadDocument(doc: DocumentRecord) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(doc.file_path, 60);

    if (error || !data?.signedUrl) {
      alert("Unable to open document: " + (error?.message || "Unknown error"));
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteDocument(doc: DocumentRecord) {
    if (!canManage) return;

    if (!window.confirm(`Delete "${doc.title}" permanently?`)) return;

    const { error: fileError } = await supabase.storage
      .from(BUCKET)
      .remove([doc.file_path]);

    if (fileError) {
      alert("Could not delete the stored file: " + fileError.message);
      return;
    }

    const { error: recordError } = await supabase
      .from("community_documents")
      .delete()
      .eq("id", doc.id);

    if (recordError) {
      alert(
        "File deleted, but its database record could not be removed: " +
          recordError.message
      );
      await loadData();
      return;
    }

    await loadData();
  }

  // AI DOCUMENT INTELLIGENCE
  async function analyzeDocument(doc: DocumentRecord) {
    if (!doc.file_name.toLowerCase().endsWith(".pdf")) {
      alert("AI analysis currently supports PDF documents only.");
      return;
    }

    setAnalyzingId(doc.id);
    setAnalysis(null);
    setAnalysisError("");

    try {
      // Download the original PDF through Supabase Storage.
      const { data: pdfBlob, error: downloadError } = await supabase.storage
        .from(BUCKET)
        .download(doc.file_path);

      if (downloadError || !pdfBlob) {
        throw new Error(
          downloadError?.message || "Could not retrieve the PDF."
        );
      }

      const formData = new FormData();
      formData.append("file", pdfBlob, doc.file_name);

      const response = await fetch(`${AI_API}/documents/analyze`, {
        method: "POST",
        body: formData,
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          responseData.detail || "AI document analysis failed."
        );
      }

      setAnalysis(responseData as AnalysisResult);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown analysis error";

      setAnalysisError(message);
    } finally {
      setAnalyzingId(null);
    }
  }

  function getBuildingName(id: string | null) {
    if (!id) return "All communities";
    return buildings.find((building) => building.id === id)?.name || "Community";
  }

  function getFileIcon(fileName: string) {
    const extension = fileName.split(".").pop()?.toLowerCase();

    if (extension === "png" || extension === "jpg" || extension === "jpeg") {
      return <FileImage size={23} />;
    }

    if (extension === "pdf") {
      return <FileText size={23} />;
    }

    return <File size={23} />;
  }

  return (
    <section className="docs-page">
      <div className="docs-heading">
        <div>
          <span className="docs-eyebrow">COMMUNITY RESOURCE CENTRE</span>
          <h1>Documents</h1>
          <p>Important community files, records and shared resources.</p>
        </div>

        {canManage && (
          <button
            className="docs-primary-btn"
            onClick={() => setShowForm(true)}
          >
            <Upload size={17} />
            Upload document
          </button>
        )}
      </div>

      <div className="docs-summary">
        <div className="docs-summary-icon">
          <FolderOpen size={23} />
        </div>
        <div>
          <strong>{documents.length} documents</strong>
          <span>Stored in your private community document library</span>
        </div>
      </div>

      <div className="docs-toolbar">
        <div className="docs-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search documents..."
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="All">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="docs-empty">Loading documents...</div>
      ) : filteredDocuments.length === 0 ? (
        <div className="docs-empty">
          <FolderOpen size={35} />
          <h3>No documents found</h3>
          <p>Uploaded community documents will appear here.</p>
        </div>
      ) : (
        <div className="docs-grid">
          {filteredDocuments.map((doc) => (
            <article className="docs-card" key={doc.id}>
              <div className="docs-card-top">
                <div className="docs-file-icon">
                  {getFileIcon(doc.file_name)}
                </div>
                <span className="docs-category">{doc.category}</span>
              </div>

              <h3>{doc.title}</h3>
              <p className="docs-description">
                {doc.description || "No description provided."}
              </p>

              <div className="docs-file-name">{doc.file_name}</div>

              <div className="docs-meta">
                <span>{getBuildingName(doc.building_id)}</span>
                <span>{new Date(doc.created_at).toLocaleDateString()}</span>
              </div>

              <div className="docs-card-actions">
                <button
                  className="docs-download-btn"
                  onClick={() => void downloadDocument(doc)}
                >
                  <Download size={16} />
                  Open / Download
                </button>

                {doc.file_name.toLowerCase().endsWith(".pdf") && (
                  <button
                    className="docs-ai-btn"
                    onClick={() => void analyzeDocument(doc)}
                    disabled={analyzingId !== null}
                  >
                    {analyzingId === doc.id ? (
                      <Loader2 size={16} className="docs-spin" />
                    ) : (
                      <Sparkles size={16} />
                    )}
                    {analyzingId === doc.id ? "Analyzing..." : "AI Analyze"}
                  </button>
                )}

                {canManage && (
                  <button
                    className="docs-delete-btn"
                    onClick={() => void deleteDocument(doc)}
                    aria-label={`Delete ${doc.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* UPLOAD MODAL */}
      {showForm && canManage && (
        <div className="docs-overlay" onClick={resetForm}>
          <div
            className="docs-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="docs-modal-heading">
              <div>
                <span className="docs-eyebrow">DOCUMENT LIBRARY</span>
                <h2>Upload a document</h2>
              </div>
              <button type="button" onClick={resetForm} className="docs-close">
                ×
              </button>
            </div>

            <form onSubmit={uploadDocument}>
              <label>
                Document title
                <input
                  required
                  maxLength={120}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Community Rules 2026"
                />
              </label>

              <label>
                Community
                <select
                  value={buildingId}
                  onChange={(event) => setBuildingId(event.target.value)}
                >
                  <option value="">All communities</option>
                  {buildings.map((building) => (
                    <option key={building.id} value={building.id}>
                      {building.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Category
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Description
                <textarea
                  rows={3}
                  maxLength={500}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Briefly describe this document..."
                />
              </label>

              <label className="docs-file-picker">
                Select file (maximum 10 MB)
                <input
                  required
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  onChange={(event) =>
                    setSelectedFile(event.target.files?.[0] || null)
                  }
                />
                {selectedFile && (
                  <span className="docs-selected-file">
                    {selectedFile.name}
                  </span>
                )}
              </label>

              <div className="docs-modal-actions">
                <button
                  type="button"
                  className="docs-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="docs-primary-btn"
                  disabled={uploading}
                >
                  {uploading ? "Uploading..." : "Upload document"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI ANALYSIS RESULTS */}
      {(analysis || analysisError) && (
        <div
          className="docs-overlay docs-analysis-overlay"
          onClick={() => {
            setAnalysis(null);
            setAnalysisError("");
          }}
        >
          <div
            className="docs-analysis-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="docs-analysis-heading">
              <div className="docs-analysis-title">
                <div className="docs-ai-icon">
                  <Sparkles size={21} />
                </div>
                <div>
                  <span className="docs-eyebrow">ESTATEOS AI</span>
                  <h2>Document Intelligence</h2>
                </div>
              </div>

              <button
                className="docs-close"
                onClick={() => {
                  setAnalysis(null);
                  setAnalysisError("");
                }}
                aria-label="Close analysis"
              >
                <X size={20} />
              </button>
            </div>

            {analysisError ? (
              <div className="docs-analysis-error">
                <AlertCircle size={25} />
                <h3>Analysis could not be completed</h3>
                <p>{analysisError}</p>
                <button
                  className="docs-primary-btn"
                  onClick={() => {
                    setAnalysis(null);
                    setAnalysisError("");
                  }}
                >
                  Close
                </button>
              </div>
            ) : analysis ? (
              <div className="docs-analysis-content">
                <div className="docs-classification">
                  <span>DETECTED DOCUMENT TYPE</span>
                  <h3>{analysis.document_type}</h3>
                  <div className="docs-confidence">
                    <span>
                      Classification keyword score
                    </span>
                    <strong>
                      {analysis.classification_confidence.toFixed(1)}%
                    </strong>
                  </div>
                  <div className="docs-confidence-track">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, analysis.classification_confidence)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="docs-analysis-stats">
                  <div>
                    <FileText size={19} />
                    <strong>{analysis.page_count}</strong>
                    <span>Pages</span>
                  </div>
                  <div>
                    <CalendarDays size={19} />
                    <strong>{analysis.dates.length}</strong>
                    <span>Dates found</span>
                  </div>
                  <div>
                    <IndianRupee size={19} />
                    <strong>{analysis.amounts.length}</strong>
                    <span>Amounts found</span>
                  </div>
                </div>

                <div className="docs-analysis-section">
                  <h3>
                    <CalendarDays size={18} />
                    Extracted dates
                  </h3>
                  {analysis.dates.length ? (
                    <div className="docs-result-chips">
                      {analysis.dates.map((item, index) => (
                        <span key={`${item}-${index}`}>{item}</span>
                      ))}
                    </div>
                  ) : (
                    <p className="docs-no-result">No recognizable dates found.</p>
                  )}
                </div>

                <div className="docs-analysis-section">
                  <h3>
                    <IndianRupee size={18} />
                    Extracted amounts
                  </h3>
                  {analysis.amounts.length ? (
                    <div className="docs-result-chips">
                      {analysis.amounts.map((item, index) => (
                        <span key={`${item}-${index}`}>{item}</span>
                      ))}
                    </div>
                  ) : (
                    <p className="docs-no-result">No recognizable amounts found.</p>
                  )}
                </div>

                <div className="docs-analysis-section">
                  <h3>
                    <Hash size={18} />
                    Reference numbers
                  </h3>
                  {analysis.reference_numbers.length ? (
                    <div className="docs-result-chips">
                      {analysis.reference_numbers.map((item, index) => (
                        <span key={`${item}-${index}`}>{item}</span>
                      ))}
                    </div>
                  ) : (
                    <p className="docs-no-result">
                      No recognizable reference numbers found.
                    </p>
                  )}
                </div>

                <div className="docs-review-section">
                  <h3>
                    <AlertCircle size={18} />
                    AI review flags
                  </h3>
                  {analysis.review_flags.map((item, index) => (
                    <div className="docs-review-item" key={index}>
                      <AlertCircle size={16} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="docs-analysis-notice">
                  <strong>Important notice</strong>
                  <p>{analysis.analysis_notice}</p>
                </div>

                <details className="docs-extracted-text">
                  <summary>View extracted document text</summary>
                  <pre>{analysis.extracted_text}</pre>
                </details>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
