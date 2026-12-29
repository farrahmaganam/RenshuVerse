import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "../Library.css";

const categories = [
  { id: "vocabulary", name: "Vocabulary" },
  { id: "kanji", name: "Kanji" },
  { id: "grammar", name: "Grammar" },
];

const emptyForm = {
  category: "vocabulary",
  level: "N5",
  title: "",
  reading: "",
  kanji_reading: "",
  kana_reading: "",
  meaning: "",
  example: "",
  notes: "",
};

const materialFields =
  "id, category, level, title, reading, kanji_reading, kana_reading, meaning, example, notes";

function AdminLibrary({ userId }) {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadMaterials() {
      setLoading(true);
      setError("");

      try {
        const { data, error: queryError } = await supabase
          .from("shared_study_materials")
          .select(materialFields)
          .order("created_at", { ascending: false });

        if (queryError) throw queryError;
        if (isMounted) setMaterials(data);
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load shared study materials."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadMaterials();

    return () => {
      isMounted = false;
    };
  }, []);

  const visibleMaterials = materials.filter(
    (material) =>
      (categoryFilter === "all" || material.category === categoryFilter) &&
      (levelFilter === "all" || material.level === levelFilter)
  );

  function openForm(material = null) {
    setError("");
    setEditingId(material?.id ?? null);
    setForm(material ? { ...emptyForm, ...material } : emptyForm);
    setIsFormOpen(true);
  }

  function updateForm(event) {
    const { name, value } = event.target;

    setForm((currentForm) =>
      name === "category"
        ? {
            ...currentForm,
            category: value,
            reading: "",
            kanji_reading: "",
            kana_reading: "",
          }
        : { ...currentForm, [name]: value }
    );
  }

  async function saveMaterial(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const values = {
      ...form,
      reading: form.category === "kanji" ? "" : form.reading.trim(),
      kanji_reading: form.kanji_reading.trim(),
      kana_reading: form.kana_reading.trim(),
      title: form.title.trim(),
      meaning: form.meaning.trim(),
    };

    try {
      const request = editingId
        ? supabase
            .from("shared_study_materials")
            .update(values)
            .eq("id", editingId)
        : supabase
            .from("shared_study_materials")
            .insert({ ...values, created_by: userId });

      const { data, error: saveError } = await request
        .select(materialFields)
        .single();

      if (saveError) throw saveError;

      setMaterials((currentMaterials) =>
        editingId
          ? currentMaterials.map((material) =>
              material.id === editingId ? data : material
            )
          : [data, ...currentMaterials]
      );
      setIsFormOpen(false);
      setEditingId(null);
    } catch (saveError) {
      console.error("Could not save shared study material:", saveError);
      setError(
        saveError instanceof Error
          ? saveError.message
          : saveError &&
              typeof saveError === "object" &&
              "message" in saveError
            ? String(saveError.message)
            : typeof saveError === "string"
              ? saveError
              : "Could not save this study material. Check the browser console for details."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteMaterial(material) {
    if (!window.confirm(`Delete "${material.title}" from the shared library?`)) {
      return;
    }

    setError("");

    try {
      const { error: deleteError } = await supabase
        .from("shared_study_materials")
        .delete()
        .eq("id", material.id);

      if (deleteError) throw deleteError;

      setMaterials((currentMaterials) =>
        currentMaterials.filter((item) => item.id !== material.id)
      );
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete this study material."
      );
    }
  }

  return (
    <section className="library-page admin-library-page">
      <div className="page-heading">
        <div>
          <h1>Shared Library</h1>
          <p>Manage vocabulary, kanji, and grammar for all learners.</p>
        </div>
        <button
          className="library-add-button"
          type="button"
          onClick={() => openForm()}
        >
          <span>＋</span> Add material
        </button>
      </div>

      {error && (
        <p className="library-error" role="alert">
          {error}
        </p>
      )}

      <div className="admin-library-filters">
        <label>
          Category
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option value={category.id} key={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Level
          <select
            value={levelFilter}
            onChange={(event) => setLevelFilter(event.target.value)}
          >
            <option value="all">All levels</option>
            <option value="N5">N5</option>
            <option value="N4">N4</option>
          </select>
        </label>
      </div>

      <section className="library-content-card">
        {loading ? (
          <div className="library-empty" role="status">
            <p>Loading shared materials...</p>
          </div>
        ) : visibleMaterials.length === 0 ? (
          <div className="library-empty">
            <h3>No shared materials yet</h3>
            <p>Add content here to make it visible to all learners.</p>
          </div>
        ) : (
          <div className="library-entry-list">
            {visibleMaterials.map((material) => (
              <article className="library-entry" key={material.id}>
                <div className="library-entry-main">
                  <div className="library-entry-title-row">
                    <h3>{material.title}</h3>
                    <span>{material.level}</span>
                  </div>
                  <small className="admin-library-category">
                    {categories.find((category) => category.id === material.category)?.name}
                  </small>
                  {material.category !== "kanji" && material.reading && (
                    <div className="library-entry-readings">
                      <span>
                        <small>Reading / pronunciation</small>
                        {material.reading}
                      </span>
                    </div>
                  )}
                  {material.category === "kanji" &&
                    (material.kanji_reading || material.kana_reading) && (
                    <div className="library-entry-readings">
                      {material.kanji_reading && (
                        <span>
                          <small>Kanji reading</small>
                          {material.kanji_reading}
                        </span>
                      )}
                      {material.kana_reading && (
                        <span>
                          <small>Kana reading</small>
                          {material.kana_reading}
                        </span>
                      )}
                    </div>
                  )}
                  <p>{material.meaning}</p>
                  {material.example && (
                    <div className="library-entry-example">
                      <small>Example</small>
                      <span>{material.example}</span>
                    </div>
                  )}
                  {material.notes && (
                    <div className="library-entry-notes">{material.notes}</div>
                  )}
                </div>
                <div className="admin-library-actions">
                  <button type="button" onClick={() => openForm(material)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-library-delete"
                    onClick={() => deleteMaterial(material)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {isFormOpen && (
        <div className="library-modal-backdrop" role="presentation">
          <div
            className="library-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-material-title"
          >
            <div className="library-modal-heading">
              <div>
                <span>SHARED CONTENT</span>
                <h2 id="admin-material-title">
                  {editingId ? "Edit material" : "Add material"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveMaterial}>
              {error && (
                <p className="library-error" role="alert">
                  {error}
                </p>
              )}
              <div className="library-form-grid">
                <label>
                  Category
                  <select
                    name="category"
                    value={form.category}
                    onChange={updateForm}
                  >
                    {categories.map((category) => (
                      <option value={category.id} key={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  JLPT level
                  <select name="level" value={form.level} onChange={updateForm}>
                    <option value="N5">N5</option>
                    <option value="N4">N4</option>
                  </select>
                </label>
                <label className="library-form-full">
                  {form.category === "grammar" ? "Grammar pattern" : "Word or kanji"}
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateForm}
                    required
                  />
                </label>
                {form.category !== "kanji" ? (
                  <label className="library-form-full">
                    Reading / pronunciation
                    <input
                      name="reading"
                      value={form.reading}
                      onChange={updateForm}
                    />
                  </label>
                ) : (
                  <>
                    <label>
                      Kanji reading
                      <input
                        name="kanji_reading"
                        value={form.kanji_reading}
                        onChange={updateForm}
                      />
                    </label>
                    <label>
                      Kana reading
                      <input
                        name="kana_reading"
                        value={form.kana_reading}
                        onChange={updateForm}
                      />
                    </label>
                  </>
                )}
                <label className="library-form-full">
                  Meaning
                  <input
                    name="meaning"
                    value={form.meaning}
                    onChange={updateForm}
                    required
                  />
                </label>
                <label className="library-form-full">
                  Example
                  <input
                    name="example"
                    value={form.example}
                    onChange={updateForm}
                  />
                </label>
                <label className="library-form-full">
                  Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateForm}
                    rows="3"
                  />
                </label>
              </div>
              <div className="library-modal-actions">
                <button
                  type="button"
                  className="library-cancel-button"
                  onClick={() => setIsFormOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="library-save-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save material"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminLibrary;
