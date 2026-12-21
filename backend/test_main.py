import os
import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

import main


VALID_RESPONSE = {
    "questions": [
        {
            "question": "What does みず mean?",
            "choices": ["water", "fire", "mountain", "book"],
            "answer": "water",
            "explanation": "みず means water.",
        },
        {
            "question": "What does やま mean?",
            "choices": ["river", "mountain", "book", "person"],
            "answer": "mountain",
            "explanation": "やま means mountain.",
        },
        {
            "question": "What does ほん mean?",
            "choices": ["book", "water", "flower", "school"],
            "answer": "book",
            "explanation": "ほん means book.",
        },
    ]
}


class PracticeQuestionsEndpointTests(unittest.TestCase):
    def setUp(self):
        main.app.dependency_overrides[main.require_authenticated_user] = lambda: None
        self.client = TestClient(main.app)

    def tearDown(self):
        main.app.dependency_overrides.clear()

    @patch("main.generate_questions", new_callable=AsyncMock)
    def test_returns_generated_questions(self, generate_questions):
        generate_questions.return_value = main.PracticeQuestionsResponse.model_validate(
            VALID_RESPONSE
        )

        response = self.client.post(
            "/api/practice-questions",
            json={"level": "N5", "category": "vocabulary", "count": 3},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["questions"]), 3)
        generate_questions.assert_awaited_once()

    @patch("main.generate_questions", new_callable=AsyncMock)
    def test_rejects_question_counts_outside_allowed_range(self, generate_questions):
        response = self.client.post(
            "/api/practice-questions",
            json={"level": "N5", "category": "vocabulary", "count": 2},
        )

        self.assertEqual(response.status_code, 422)
        generate_questions.assert_not_awaited()

    def test_requires_a_signed_in_user(self):
        main.app.dependency_overrides.clear()

        response = self.client.post(
            "/api/practice-questions",
            json={"level": "N5", "category": "vocabulary", "count": 3},
        )

        self.assertEqual(response.status_code, 401)

    def test_requires_a_groq_api_key(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": ""}):
            response = self.client.post(
                "/api/practice-questions",
                json={"level": "N5", "category": "vocabulary", "count": 3},
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("GROQ_API_KEY", response.json()["detail"])


if __name__ == "__main__":
    unittest.main()
