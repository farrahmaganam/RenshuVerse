import { useState } from "react";
import { supabase } from "../supabaseClient";
import "../MockGenerator.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function MockGenerator() {
  const [level, setLevel] = useState("N5");
  const [category, setCategory] = useState("vocabulary");
  const [count, setCount] = useState("5");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGenerate(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setQuestions([]);
    setAnswers({});
    setSubmitted(false);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }
      if (!session?.access_token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`${API_BASE_URL}/api/practice-questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          level,
          category,
          count: Number(count),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Could not generate questions.");
      }

      setQuestions(result.questions);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not generate questions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleAnswer(questionIndex, answer) {
    setAnswers((currentAnswers) => ({
      ...currentAnswers,
      [questionIndex]: answer,
    }));
  }

  const correctCount = questions.reduce(
    (total, question, index) =>
      total + (answers[index] === question.answer ? 1 : 0),
    0
  );

  return (
    <section className="mock-generator">
      <header className="mock-generator-heading">
        <div>
          <span className="mock-generator-eyebrow">AI-ASSISTED PRACTICE</span>
          <h1>Mock Generator</h1>
          <p>Practice Japanese vocabulary, kanji, and grammar with explanations.</p>
        </div>
      </header>

      <form className="mock-generator-form" onSubmit={handleGenerate}>
        <label>
          JLPT level
          <select value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="N5">N5</option>
            <option value="N4">N4</option>
          </select>
        </label>

        <label>
          Practice area
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="vocabulary">Vocabulary</option>
            <option value="kanji">Kanji</option>
            <option value="grammar">Grammar</option>
          </select>
        </label>

        <label>
          Questions
          <select value={count} onChange={(event) => setCount(event.target.value)}>
            <option value="3">3 questions</option>
            <option value="5">5 questions</option>
            <option value="8">8 questions</option>
          </select>
        </label>

        <button className="mock-generator-button" type="submit" disabled={loading}>
          {loading ? "Generating..." : questions.length ? "Generate another set" : "Generate questions"}
        </button>
      </form>

      {error && (
        <p className="mock-generator-error" role="alert">
          {error}
        </p>
      )}

      {questions.length > 0 && (
        <div className="mock-generator-quiz">
          {questions.map((question, questionIndex) => (
            <fieldset
              className="mock-question-card"
              key={`${questionIndex}-${question.question}`}
              disabled={submitted}
            >
              <legend>
                <span>Question {questionIndex + 1}</span>
                {question.question}
              </legend>
              <div className="mock-question-choices">
                {question.choices.map((choice) => {
                  const isCorrect = submitted && choice === question.answer;
                  const isIncorrectSelection =
                    submitted &&
                    answers[questionIndex] === choice &&
                    choice !== question.answer;

                  return (
                    <label
                      className={[
                        "mock-question-choice",
                        answers[questionIndex] === choice ? "selected" : "",
                        isCorrect ? "correct" : "",
                        isIncorrectSelection ? "incorrect" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      key={choice}
                    >
                      <input
                        type="radio"
                        name={`question-${questionIndex}`}
                        value={choice}
                        checked={answers[questionIndex] === choice}
                        onChange={() => handleAnswer(questionIndex, choice)}
                      />
                      <span>{choice}</span>
                    </label>
                  );
                })}
              </div>
              {submitted && (
                <p className="mock-question-explanation">
                  {question.explanation}
                </p>
              )}
            </fieldset>
          ))}

          {submitted ? (
            <div className="mock-generator-result" role="status">
              You got {correctCount} of {questions.length} correct.
            </div>
          ) : (
            <button
              className="mock-generator-button"
              type="button"
              disabled={Object.keys(answers).length !== questions.length}
              onClick={() => setSubmitted(true)}
            >
              Check answers
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default MockGenerator;
