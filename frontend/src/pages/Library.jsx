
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
  const [sharedEntries, setSharedEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadEntries() {
      setLoading(true);
      setError("");

      try {
        const { data, error: queryError } = await supabase
          .from("shared_study_materials")
          .select("id, category, level, title, reading, kanji_reading, kana_reading, meaning, example, notes")
          .order("created_at", { ascending: false });

        if (queryError) throw queryError;
        if (isMounted) {
          setSharedEntries(data);
        }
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

    loadEntries();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedEntry) return undefined;

    function closeOnEscape(event) {
      if (event.key === "Escape") setSelectedEntry(null);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedEntry]);

  const visibleSharedEntries = sharedEntries.filter(
    (entry) =>
      entry.category === activeCategory && entry.level === activeLevel
  );

  return (
    <div className="library-page">
      {error && (
        <p className="library-error" role="alert">
          {error}
        </p>
      )}

      <div className="library-category-grid">
        {categories.map((category) => {
          const count = sharedEntries.filter(
            (entry) => entry.category === category.id
          ).length;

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
          <div className="library-content-tools">
            <span className="library-shared-badge">SHARED</span>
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
          <div className="library-entry-grid">
            {visibleSharedEntries.map((entry) => (
              <button
                type="button"
                className="library-entry-card"
                key={entry.id}
                onClick={() => setSelectedEntry(entry)}
                aria-label={`Open ${entry.title}`}
              >
                <span className="library-entry-card-label">
                  {entry.category === "grammar" ? "Grammar" : entry.category === "kanji" ? "Kanji" : "Vocabulary"}
                </span>
                <strong>{entry.title}</strong>
                {entry.category !== "kanji" && entry.reading && (
                  <span className="library-entry-card-reading">{entry.reading}</span>
                )}
                {entry.category === "kanji" && entry.kana_reading && (
                  <span className="library-entry-card-reading">{entry.kana_reading}</span>
                )}
                <p>{entry.meaning}</p>
                <span className="library-entry-card-action">View details <span aria-hidden="true">→</span></span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedEntry && (
        <div
          className="library-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedEntry(null);
          }}
        >
          <div
            className="library-modal library-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="library-detail-title"
          >
            <div className="library-modal-heading">
              <div>
                <span>SHARED {selectedEntry.category.toUpperCase()}</span>
                <h2 id="library-detail-title">{selectedEntry.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="library-detail-content">
              {selectedEntry.category !== "kanji" && selectedEntry.reading && (
                <div className="library-detail-section">
                  <small>Reading / pronunciation</small>
                  <p>{selectedEntry.reading}</p>
                </div>
              )}
              {selectedEntry.category === "kanji" &&
                (selectedEntry.kanji_reading || selectedEntry.kana_reading) && (
                  <div className="library-detail-readings">
                    {selectedEntry.kanji_reading && (
                      <div className="library-detail-section">
                        <small>Kanji reading</small>
                        <p>{selectedEntry.kanji_reading}</p>
                      </div>
                    )}
                    {selectedEntry.kana_reading && (
                      <div className="library-detail-section">
                        <small>Kana reading</small>
                        <p>{selectedEntry.kana_reading}</p>
                      </div>
                    )}
                  </div>
                )}
              <div className="library-detail-section">
                <small>Meaning</small>
                <p>{selectedEntry.meaning}</p>
              </div>
              {selectedEntry.example && (
                <div className="library-detail-section">
                  <small>Example</small>
                  <p>{selectedEntry.example}</p>
                </div>
              )}
              {selectedEntry.notes && (
                <div className="library-detail-section">
                  <small>Notes</small>
                  <p>{selectedEntry.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Library;
