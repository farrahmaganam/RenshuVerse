import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "../Review.css";

const categories = [
  { id: "all", name: "All" },
  { id: "vocabulary", name: "Vocabulary" },
  { id: "kanji", name: "Kanji" },
  { id: "grammar", name: "Grammar" },
];

const cardFields =
  "id, category, level, title, reading, kanji_reading, kana_reading, meaning, example, notes";

function Review({ onOpenLibrary }) {
  const [cards, setCards] = useState([]);
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");
  const [cardIndex, setCardIndex] = useState(0);
  const [isAnswerVisible, setIsAnswerVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadCards() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;
        if (!session?.user?.id) {
          throw new Error("Please sign in to review your study materials.");
        }

        const [personalResult, sharedResult] = await Promise.all([
          supabase
            .from("library_entries")
            .select(cardFields)
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("shared_study_materials")
            .select(cardFields)
            .order("created_at", { ascending: false }),
        ]);

        if (personalResult.error) throw personalResult.error;
        if (sharedResult.error) throw sharedResult.error;

        if (isMounted) {
          setCards([...personalResult.data, ...sharedResult.data]);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your review cards."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadCards();

    return () => {
      isMounted = false;
    };
  }, []);

  const visibleCards = cards.filter(
    (card) =>
      (category === "all" || card.category === category) &&
      (level === "all" || card.level === level)
  );
  const currentCard = visibleCards[cardIndex];

  function changeCard(nextIndex) {
    setCardIndex(nextIndex);
    setIsAnswerVisible(false);
  }

  function shuffleCards() {
    setCards((currentCards) => {
      const shuffled = [...currentCards];
      for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [shuffled[index], shuffled[swapIndex]] = [
          shuffled[swapIndex],
          shuffled[index],
        ];
      }
      return shuffled;
    });
    changeCard(0);
  }

  function changeCategory(nextCategory) {
    setCategory(nextCategory);
    changeCard(0);
  }

  function changeLevel(nextLevel) {
    setLevel(nextLevel);
    changeCard(0);
  }

  return (
    <section className="review-page">
      <header className="page-heading review-heading">
        <div>
          <h1>Flashcard review</h1>
          <p>Recall the answer, then flip the card to check yourself.</p>
        </div>
        {visibleCards.length > 1 && (
          <button
            type="button"
            className="review-shuffle-button"
            onClick={shuffleCards}
          >
            <span aria-hidden="true">⤨</span> Shuffle cards
          </button>
        )}
      </header>

      <div className="review-filters">
        <div className="review-category-tabs" aria-label="Review category">
          {categories.map((item) => (
            <button
              type="button"
              key={item.id}
              className={category === item.id ? "active" : ""}
              onClick={() => changeCategory(item.id)}
              aria-pressed={category === item.id}
            >
              {item.name}
            </button>
          ))}
        </div>
        <label className="review-level-filter">
          Level
          <select
            value={level}
            onChange={(event) => changeLevel(event.target.value)}
          >
            <option value="all">All levels</option>
            <option value="N5">N5</option>
            <option value="N4">N4</option>
          </select>
        </label>
      </div>

      {error && (
        <p className="library-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="review-empty" role="status">
          <span className="review-empty-icon" aria-hidden="true">語</span>
          <p>Preparing your flashcards...</p>
        </div>
      ) : !error && !currentCard ? (
        <div className="review-empty">
          <span className="review-empty-icon" aria-hidden="true">学</span>
          <h2>No cards to review yet</h2>
          <p>Add personal study items or check back when shared materials are available.</p>
          <button type="button" onClick={onOpenLibrary}>
            Open your library
          </button>
        </div>
      ) : currentCard ? (
        <div className="review-session">
          <div className="review-progress-row">
            <span>
              Card <strong>{cardIndex + 1}</strong> of{" "}
              <strong>{visibleCards.length}</strong>
            </span>
            <span className="review-category-label">
              {categories.find((item) => item.id === currentCard.category)?.name}
              {" · "}{currentCard.level}
            </span>
          </div>
          <div
            className="review-progress-track"
            role="progressbar"
            aria-label="Review progress"
            aria-valuemin={0}
            aria-valuemax={visibleCards.length}
            aria-valuenow={cardIndex + 1}
          >
            <span
              style={{
                width: `${((cardIndex + 1) / visibleCards.length) * 100}%`,
              }}
            />
          </div>

          <article className={`review-flashcard${isAnswerVisible ? " is-flipped" : ""}`}>
            <div className="review-card-topline">
              <span>{isAnswerVisible ? "ANSWER" : "PROMPT"}</span>
              <span className="review-card-mark" aria-hidden="true">R</span>
            </div>
            {!isAnswerVisible ? (
              <div className="review-card-content">
                <span className="review-card-hint">What does this mean?</span>
                <h2 lang="ja">{currentCard.title}</h2>
                <p>Think of the meaning before revealing the answer.</p>
              </div>
            ) : (
              <div className="review-card-content review-answer-content">
                <h2>{currentCard.meaning}</h2>
                {currentCard.category === "kanji" ? (
                  <div className="review-readings">
                    {currentCard.kanji_reading && (
                      <span>
                        <small>Kanji reading</small>
                        {currentCard.kanji_reading}
                      </span>
                    )}
                    {currentCard.kana_reading && (
                      <span>
                        <small>Kana reading</small>
                        {currentCard.kana_reading}
                      </span>
                    )}
                  </div>
                ) : currentCard.reading ? (
                  <p className="review-reading">{currentCard.reading}</p>
                ) : null}
                {currentCard.example && (
                  <div className="review-example">
                    <small>Example</small>
                    <p>{currentCard.example}</p>
                  </div>
                )}
                {currentCard.notes && (
                  <p className="review-notes">{currentCard.notes}</p>
                )}
                <span className="review-original-term" lang="ja">
                  {currentCard.title}
                </span>
              </div>
            )}
            <button
              type="button"
              className="review-reveal-button"
              onClick={() => setIsAnswerVisible((visible) => !visible)}
              aria-expanded={isAnswerVisible}
            >
              {isAnswerVisible ? "Show prompt" : "Reveal answer"}
              <span aria-hidden="true">{isAnswerVisible ? " ↑" : " ↓"}</span>
            </button>
          </article>

          <nav className="review-card-navigation" aria-label="Flashcard navigation">
            <button
              type="button"
              className="review-nav-button"
              onClick={() => changeCard(Math.max(0, cardIndex - 1))}
              disabled={cardIndex === 0}
            >
              <span aria-hidden="true">←</span> Previous
            </button>
            <button
              type="button"
              className="review-nav-button review-next-button"
              onClick={() => changeCard((cardIndex + 1) % visibleCards.length)}
              disabled={visibleCards.length < 2}
            >
              Next card <span aria-hidden="true">→</span>
            </button>
          </nav>
        </div>
      ) : null}
    </section>
  );
}

export default Review;