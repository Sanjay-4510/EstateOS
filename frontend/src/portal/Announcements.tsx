
import { useEffect, useMemo, useState } from "react";
import {
  Megaphone,
  Plus,
  Search,
  CalendarDays,
  AlertTriangle,
  ShieldCheck,
  Wrench,
  PartyPopper,
  X,
  Trash2,
  Pin,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./announcements.css";

type Announcement = {
  id: string;
  building_id: string | null;
  title: string;
  message: string;
  category: string;
  priority: string;
  status: string;
  published_at: string | null;
  expires_at: string | null;
  created_at: string;
};

type Building = {
  id: string;
  name: string;
};

type Props = {
  role: string;
};

const categories = [
  "General",
  "Maintenance",
  "Security",
  "Event",
  "Emergency",
];

const priorities = ["Low", "Normal", "High", "Urgent"];

export default function Announcements({ role }: Props) {
  const canManage = role === "owner" || role === "manager";

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    building_id: "",
    title: "",
    message: "",
    category: "General",
    priority: "Normal",
    status: "Published",
    expires_at: "",
  });

  async function loadData() {
    setLoading(true);

    const [announcementResult, buildingResult] = await Promise.all([
      supabase
        .from("community_announcements")
        .select("*")
        .order("published_at", { ascending: false }),

      supabase
        .from("community_buildings")
        .select("id, name")
        .order("name"),
    ]);

    if (announcementResult.error) {
      console.error(announcementResult.error);
      alert("Unable to load announcements.");
    } else {
      setAnnouncements(announcementResult.data || []);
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

  const visibleAnnouncements = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);

    return announcements.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.message.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      const notExpired = !item.expires_at || item.expires_at >= today;

      return (
        matchesSearch &&
        matchesCategory &&
        notExpired &&
        (canManage || item.status === "Published")
      );
    });
  }, [announcements, search, categoryFilter, canManage]);

  function resetForm() {
    setForm({
      building_id: "",
      title: "",
      message: "",
      category: "General",
      priority: "Normal",
      status: "Published",
      expires_at: "",
    });
    setEditingId(null);
    setShowForm(false);
  }

  async function saveAnnouncement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage) return;

    setSaving(true);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      alert("Please sign in again.");
      setSaving(false);
      return;
    }

    const payload = {
      building_id: form.building_id || null,
      title: form.title.trim(),
      message: form.message.trim(),
      category: form.category,
      priority: form.priority,
      status: form.status,
      expires_at: form.expires_at || null,
      published_at:
        form.status === "Published" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("community_announcements")
          .update(payload)
          .eq("id", editingId)
      : await supabase
          .from("community_announcements")
          .insert({
            ...payload,
            created_by: user.id,
          });

    if (result.error) {
      console.error(result.error);
      alert(result.error.message);
      setSaving(false);
      return;
    }

    resetForm();
    await loadData();
    setSaving(false);
  }

  function editAnnouncement(item: Announcement) {
    setEditingId(item.id);
    setForm({
      building_id: item.building_id || "",
      title: item.title,
      message: item.message,
      category: item.category,
      priority: item.priority,
      status: item.status,
      expires_at: item.expires_at || "",
    });
    setShowForm(true);
  }

  async function deleteAnnouncement(id: string) {
    if (!canManage) return;
    if (!window.confirm("Delete this announcement permanently?")) return;

    const { error } = await supabase
      .from("community_announcements")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    await loadData();
  }

  function getBuildingName(id: string | null) {
    if (!id) return "All communities";
    return buildings.find((building) => building.id === id)?.name || "Community";
  }

  function getCategoryIcon(category: string) {
    switch (category) {
      case "Maintenance":
        return <Wrench size={18} />;
      case "Security":
        return <ShieldCheck size={18} />;
      case "Event":
        return <PartyPopper size={18} />;
      case "Emergency":
        return <AlertTriangle size={18} />;
      default:
        return <Megaphone size={18} />;
    }
  }

  const urgentCount = visibleAnnouncements.filter(
    (item) => item.priority === "Urgent" || item.priority === "High"
  ).length;

  return (
    <section className="an-page">
      <div className="an-heading">
        <div>
          <span className="an-eyebrow">COMMUNITY COMMUNICATION</span>
          <h1>Announcements</h1>
          <p>Important updates, notices and community information.</p>
        </div>

        {canManage && (
          <button
            className="an-primary-btn"
            onClick={() => {
              setEditingId(null);
              setShowForm(true);
            }}
          >
            <Plus size={18} />
            Publish notice
          </button>
        )}
      </div>

      <div className="an-stats">
        <div className="an-stat">
          <span>Visible notices</span>
          <strong>{visibleAnnouncements.length}</strong>
          <small>Current community updates</small>
        </div>

        <div className="an-stat">
          <span>Priority notices</span>
          <strong>{urgentCount}</strong>
          <small>High or urgent priority</small>
        </div>

        <div className="an-stat">
          <span>Categories</span>
          <strong>{new Set(visibleAnnouncements.map((a) => a.category)).size}</strong>
          <small>Active notice categories</small>
        </div>
      </div>

      <div className="an-toolbar">
        <div className="an-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search announcements..."
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="All">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="an-empty">Loading announcements...</div>
      ) : visibleAnnouncements.length === 0 ? (
        <div className="an-empty">
          <Megaphone size={32} />
          <h3>No announcements yet</h3>
          <p>Community notices will appear here when published.</p>
        </div>
      ) : (
        <div className="an-list">
          {visibleAnnouncements.map((item) => (
            <article className="an-card" key={item.id}>
              <div className={`an-icon an-icon-${item.category.toLowerCase()}`}>
                {getCategoryIcon(item.category)}
              </div>

              <div className="an-content">
                <div className="an-card-top">
                  <div className="an-tags">
                    <span className="an-category">{item.category}</span>
                    <span className={`an-priority an-priority-${item.priority.toLowerCase()}`}>
                      {item.priority} priority
                    </span>
                    {item.status === "Draft" && (
                      <span className="an-draft">Draft</span>
                    )}
                  </div>

                  {canManage && (
                    <div className="an-actions">
                      <button onClick={() => editAnnouncement(item)}>
                        Edit
                      </button>
                      <button
                        className="an-delete"
                        onClick={() => void deleteAnnouncement(item.id)}
                        aria-label="Delete announcement"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>

                <h2>{item.title}</h2>
                <p className="an-message">{item.message}</p>

                <div className="an-meta">
                  <span>
                    <Pin size={14} />
                    {getBuildingName(item.building_id)}
                  </span>
                  <span>
                    <CalendarDays size={14} />
                    {item.published_at
                      ? new Date(item.published_at).toLocaleDateString()
                      : "Not published"}
                  </span>
                  {item.expires_at && (
                    <span>
                      Expires {new Date(item.expires_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showForm && canManage && (
        <div className="an-modal-backdrop" onClick={resetForm}>
          <div className="an-modal" onClick={(event) => event.stopPropagation()}>
            <div className="an-modal-header">
              <div>
                <span className="an-eyebrow">NOTICE MANAGEMENT</span>
                <h2>{editingId ? "Edit announcement" : "Create announcement"}</h2>
              </div>
              <button className="an-close" onClick={resetForm}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveAnnouncement}>
              <label>
                Notice title
                <input
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="e.g. Water supply maintenance"
                />
              </label>

              <label>
                Community
                <select
                  value={form.building_id}
                  onChange={(event) =>
                    setForm({ ...form, building_id: event.target.value })
                  }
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
                Message
                <textarea
                  required
                  rows={5}
                  maxLength={3000}
                  value={form.message}
                  onChange={(event) =>
                    setForm({ ...form, message: event.target.value })
                  }
                  placeholder="Write the announcement details..."
                />
              </label>

              <div className="an-form-grid">
                <label>
                  Category
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({ ...form, category: event.target.value })
                    }
                  >
                    {categories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Priority
                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({ ...form, priority: event.target.value })
                    }
                  >
                    {priorities.map((priority) => (
                      <option key={priority}>{priority}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="an-form-grid">
                <label>
                  Publication status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({ ...form, status: event.target.value })
                    }
                  >
                    <option value="Published">Publish now</option>
                    <option value="Draft">Save as draft</option>
                  </select>
                </label>

                <label>
                  Expiry date
                  <input
                    type="date"
                    value={form.expires_at}
                    onChange={(event) =>
                      setForm({ ...form, expires_at: event.target.value })
                    }
                  />
                </label>
              </div>

              <div className="an-form-actions">
                <button
                  type="button"
                  className="an-secondary-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="an-primary-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : editingId ? "Save changes" : "Publish notice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
