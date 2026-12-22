
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "../Library.css";

function Library() {
  const categories = [
    { id: "vocabulary", name: "Vocabulary", icon: "語", description: "Words and expressions" },
    { id: "kanji", name: "Kanji", icon: "字", description: "Characters and readings" },
    { id: "grammar", name: "Grammar", icon: "文", description: "Patterns and examples" },
  ];

  const [activeCategory, setActiveCategory] = useState("vocabulary");
  const [activeLevel, setActiveLevel] = useState("N5");
  const [entries, setEntries] = useState([]);
  const [sharedEntries, setSharedEntries] = useState([]);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingEntryId, setRemovingEntryId] = useState(null);
  const [error, setError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    reading: "",
    kanji_reading: "",
    kana_reading: "",
    meaning: "",
    example: "",
    notes: "",
  });

  useEffect(() => {
    let isMounted = true;

    async function loadEntries() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;
        if (!session?.user?.id) {
          throw new Error("Please sign in to access your library.");
        }

        const [personalResult, sharedResult] = await Promise.all([
          supabase
            .from("library_entries")
            .select("id, category, level, title, reading, kanji_reading, kana_reading, meaning, example, notes")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("shared_study_materials")
            .select("id, category, level, title, reading, kanji_reading, kana_reading, meaning, example, notes")
            .order("created_at", { ascending: false }),
        ]);

        if (personalResult.error) throw personalResult.error;
        if (sharedResult.error) throw sharedResult.error;

        if (isMounted) {
          setUserId(session.user.id);
          setEntries(personalResult.data);
          setSharedEntries(sharedResult.data);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your library."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadEntries();

    return () => {
      isMounted = false;
    };
  }, []);

  const visibleEntries = entries.filter(
    (entry) =>
      entry.category === activeCategory && entry.level === activeLevel
  );
  const visibleSharedEntries = sharedEntries.filter(
    (entry) =>
      entry.category === activeCategory && entry.level === activeLevel
  );

  function openForm(category = activeCategory, level = activeLevel) {
    setActiveCategory(category);
    setActiveLevel(level);
    setForm({
      title: "",
      reading: "",
      kanji_reading: "",
      kana_reading: "",
      meaning: "",
      example: "",
      notes: "",
    });
    setIsFormOpen(true);
  }

  function updateForm(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function addEntry(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.meaning.trim()) return;

    setSaving(true);
    setError("");

    try {
      const { data, error: insertError } = await supabase
        .from("library_entries")
        .insert({
          user_id: userId,
          category: activeCategory,
          level: activeLevel,
          ...form,
          title: form.title.trim(),
          meaning: form.meaning.trim(),
        })
        .select("id, category, level, title, reading, kanji_reading, kana_reading, meaning, example, notes")
        .single();

      if (insertError) throw insertError;

      setEntries((currentEntries) => [data, ...currentEntries]);
      setIsFormOpen(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your library detail."
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeEntry(id) {
    setRemovingEntryId(id);
    setError("");

    try {
      const { error: deleteError } = await supabase
        .from("library_entries")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (deleteError) throw deleteError;

      setEntries((currentEntries) =>
        currentEntries.filter((entry) => entry.id !== id)
      );
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the library detail."
      );
    } finally {
      setRemovingEntryId(null);
    }
  }

  return (
    <div className="library-page">
      <div className="page-heading">
        <div>
          <h1>▣ Library</h1>
          <p>
            Organize your vocabulary, kanji, and grammar study notes.
          </p>
        </div>
        <button className="library-add-button" onClick={() => openForm()}>
          <span>＋</span> Add details
        </button>
      </div>

      {error && (
        <p className="library-error" role="alert">
          {error}
        </p>
      )}

      <div className="library-category-grid">
        {categories.map((category) => {
          const count = entries.filter(
            (entry) => entry.category === category.id
          ).length +
            sharedEntries.filter((entry) => entry.category === category.id)
              .length;

          return (
            <button
              type="button"
              key={category.id}
              className={`library-category-card ${
                activeCategory === category.id ? "active" : ""
              }`}
              onClick={() => setActiveCategory(category.id)}
            >
              <span className="library-category-icon">{category.icon}</span>
              <span className="library-category-copy">
                <strong>{category.name}</strong>
                <small>{category.description}</small>
              </span>
              <span className="library-category-count">{count}</span>
            </button>
          );
        })}
      </div>

      <section className="library-content-card">
        <div className="library-content-heading">
          <div>
            <h2>
              Shared {categories.find((item) => item.id === activeCategory)?.name}
            </h2>
            <p>
              Available to all learners · {visibleSharedEntries.length}{" "}
              {visibleSharedEntries.length === 1 ? "item" : "items"}
            </p>
          </div>
          <span className="library-shared-badge">SHARED</span>
        </div>

        {loading ? (
          <div className="library-empty" role="status">
            <p>Loading shared materials...</p>
          </div>
        ) : visibleSharedEntries.length === 0 ? (
          <div className="library-empty library-empty-compact">
            <p>No shared materials for {activeLevel} yet.</p>
          </div>
        ) : (
          <div className="library-entry-list">
            {visibleSharedEntries.map((entry) => (
              <article className="library-entry" key={entry.id}>
                <div className="library-entry-main">
                  <div className="library-entry-title-row">
                    <h3>{entry.title}</h3>
                    {entry.category !== "kanji" && entry.reading && (
                      <span>{entry.reading}</span>
                    )}
                  </div>
                  {entry.category === "kanji" &&
                    (entry.kanji_reading || entry.kana_reading) && (
                    <div className="library-entry-readings">
                      {entry.kanji_reading && (
                        <span>
                          <small>Kanji reading</small>
                          {entry.kanji_reading}
                        </span>
                      )}
                      {entry.kana_reading && (
                        <span>
                          <small>Kana reading</small>
                          {entry.kana_reading}
                        </span>
                      )}
                    </div>
                  )}
                  <p>{entry.meaning}</p>
                  {entry.example && (
                    <div className="library-entry-example">
                      <small>Example</small>
                      <span>{entry.example}</span>
                    </div>
                  )}
                  {entry.notes && (
                    <div className="library-entry-notes">{entry.notes}</div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="library-content-card">
        <div className="library-content-heading">
          <div>
            <h2>
              Your {categories.find((item) => item.id === activeCategory)?.name}{" "}
              items
            </h2>
            <p>{visibleEntries.length} saved {visibleEntries.length === 1 ? "item" : "items"}</p>
          </div>

          <div className="library-level-tabs" aria-label="JLPT level">
            {["N5", "N4"].map((level) => (
              <button
                type="button"
                key={level}
                className={activeLevel === level ? "active" : ""}
                onClick={() => setActiveLevel(level)}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="library-empty" role="status">
            <p>Loading your library...</p>
          </div>
        ) : !userId ? (
          <div className="library-empty" role="alert">
            <h3>Library unavailable</h3>
            <p>Sign in and make sure the Supabase library table is set up.</p>
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="library-empty">
            <span>{categories.find((item) => item.id === activeCategory)?.icon}</span>
            <h3>No {activeCategory} added for {activeLevel}</h3>
            <p>Add your first study detail to this section.</p>
            <button type="button" onClick={() => openForm()}>
              ＋ Add details
            </button>
          </div>
        ) : (
          <div className="library-entry-list">
            {visibleEntries.map((entry) => (
              <article className="library-entry" key={entry.id}>
                <div className="library-entry-main">
                  <div className="library-entry-title-row">
                    <h3>{entry.title}</h3>
                    {entry.category !== "kanji" && entry.reading && (
                      <span>{entry.reading}</span>
                    )}
                  </div>
                  {entry.category === "kanji" &&
                    (entry.kanji_reading || entry.kana_reading) && (
                    <div className="library-entry-readings">
                      {entry.kanji_reading && (
                        <span>
                          <small>Kanji reading</small>
                          {entry.kanji_reading}
                        </span>
                      )}
                      {entry.kana_reading && (
                        <span>
                          <small>Kana reading</small>
                          {entry.kana_reading}
                        </span>
                      )}
                    </div>
                  )}
                  <p>{entry.meaning}</p>
                  {entry.example && (
                    <div className="library-entry-example">
                      <small>Example</small>
                      <span>{entry.example}</span>
                    </div>
                  )}
                  {entry.notes && (
                    <div className="library-entry-notes">{entry.notes}</div>
                  )}
                </div>
                <button
                  type="button"
                  className="library-remove-button"
                  onClick={() => removeEntry(entry.id)}
                  disabled={removingEntryId === entry.id}
                  aria-label={`Remove ${entry.title}`}
                >
                  ×
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {isFormOpen && (
        <div className="library-modal-backdrop" role="presentation">
          <div className="library-modal" role="dialog" aria-modal="true" aria-labelledby="library-modal-title">
            <div className="library-modal-heading">
              <div>
                <span>NEW {activeCategory.toUpperCase()} DETAIL</span>
                <h2 id="library-modal-title">Add to {activeLevel}</h2>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} aria-label="Close">×</button>
            </div>

            <form onSubmit={addEntry}>
              {error && (
                <p className="library-error" role="alert">
                  {error}
                </p>
              )}
              <div className="library-form-grid">
                <label>
                  {activeCategory === "vocabulary"
                    ? "Word"
                    : activeCategory === "kanji"
                      ? "Kanji"
                      : "Grammar pattern"}
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateForm}
                    placeholder={
                      activeCategory === "vocabulary"
                        ? "e.g. 食べる"
                        : activeCategory === "kanji"
                          ? "e.g. 食"
                          : "e.g. 〜てください"
                    }
                    required
                  />
                </label>

                {activeCategory === "kanji" ? (
                  <>
                    <label>
                      Kanji reading
                      <input
                        name="kanji_reading"
                        value={form.kanji_reading}
                        onChange={updateForm}
                        placeholder={
                          activeCategory === "kanji"
                            ? "e.g. 音読み・訓読み"
                            : "e.g. 食べる"
                        }
                      />
                    </label>
                    <label>
                      Kana reading
                      <input
                        name="kana_reading"
                        value={form.kana_reading}
                        onChange={updateForm}
                        placeholder="e.g. たべる"
                      />
                    </label>
                  </>
                ) : (
                  <label>
                    Reading / Pronunciation
                    <input
                      name="reading"
                      value={form.reading}
                      onChange={updateForm}
                      placeholder="Optional"
                    />
                  </label>
                )}

                <label className="library-form-full">
                  Meaning
                  <input
                    name="meaning"
                    value={form.meaning}
                    onChange={updateForm}
                    placeholder="Enter the meaning"
                    required
                  />
                </label>

                <label className="library-form-full">
                  Example
                  <input
                    name="example"
                    value={form.example}
                    onChange={updateForm}
                    placeholder="Add a sentence or example"
                  />
                </label>

                <label className="library-form-full">
                  Notes
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateForm}
                    placeholder="Optional study notes"
                    rows="3"
                  />
                </label>
              </div>

              <div className="library-modal-actions">
                <button type="button" className="library-cancel-button" onClick={() => setIsFormOpen(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="library-save-button" disabled={saving || loading || !userId}>
                  {saving ? "Saving..." : "Save detail"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Library;
