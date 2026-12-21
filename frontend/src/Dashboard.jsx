
import { useState } from "react";
import { supabase } from "./supabaseClient";
import "./Dashboard.css";

function Dashboard({ session }) {
  const [activePage, setActivePage] = useState("Dashboard");

  const profile = session.user.user_metadata || {};

  const menuItems = [
    { name: "Dashboard", icon: "⌂" },
    { name: "Review", icon: "▤" },
    { name: "Library", icon: "▣" },
    { name: "Mock Generator", icon: "✎" },
    { name: "Mock Results", icon: "▥" },
  ];

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error.message);
    }
  }

  function renderContent() {
    switch (activePage) {
      case "Dashboard":
        return <DashboardHome profile={profile} />;

      case "Review":
        return <ReviewPage />;

      case "Library":
        return <LibraryPage />;

      case "Mock Generator":
        return <MockGeneratorPage />;

      case "Mock Results":
        return <MockResultsPage />;

      default:
        return <DashboardHome profile={profile} />;
    }
  }

  return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img
            src="/Renshu_icon.svg"
            alt="RenshuVerse"
          />
          <span>RenshūVerse</span>
        </div>

        <div className="sidebar-label">MENU</div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {(profile.username || session.user.email || "U")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="user-info">
              <strong>{profile.username || "Student"}</strong>
              <small>{session.user.email}</small>
            </div>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            ↪ Log out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">RenshūVerse /</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-right">
            <span className="welcome-label">
              Welcome back, {profile.username || "Student"}!
            </span>
            <div className="topbar-avatar">
              {(profile.username || session.user.email || "U")
                .charAt(0)
                .toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-content">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

/* DASHBOARD HOME */
function DashboardHome({ profile }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Track your learning progress and keep improving.</p>
        </div>
        <span className="date-label">
          YOUR LEARNING SPACE
        </span>
      </div>

      <section className="welcome-banner">
        <div>
          <span className="banner-tag">LET'S KEEP LEARNING</span>
          <h2>
            Konnichiwa, {profile.username || "Student"}!
          </h2>
          <p>
            Every review brings you one step closer to mastering
            Japanese.
          </p>
        </div>
        <div className="banner-decoration">学</div>
      </section>

      {/* STATISTICS */}
      <section className="stats-grid">
        <StatCard
          label="Total Reviews"
          value="128"
          change="+12 this week"
          icon="▤"
        />
        <StatCard
          label="Study Streak"
          value="7 Days"
          change="Keep it going!"
          icon="♨"
        />
        <StatCard
          label="Mock Exams"
          value="8"
          change="3 completed this month"
          icon="✎"
        />
        <StatCard
          label="Average Score"
          value="85%"
          change="+5% from last month"
          icon="↗"
        />
      </section>

      <section className="dashboard-grid">

        {/* REVIEW PROGRESS */}
        <div className="content-card">
          <div className="card-heading">
            <div>
              <h3>Review Progress</h3>
              <p>Your current study progress</p>
            </div>
            <span className="card-icon">▤</span>
          </div>

          <div className="progress-item">
            <div className="progress-label">
              <span>Vocabulary</span>
              <strong>80%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: "80%" }} />
            </div>
          </div>

          <div className="progress-item">
            <div className="progress-label">
              <span>Grammar</span>
              <strong>65%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: "65%" }} />
            </div>
          </div>

          <div className="progress-item">
            <div className="progress-label">
              <span>Kanji</span>
              <strong>45%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: "45%" }} />
            </div>
          </div>

          <div className="progress-item">
            <div className="progress-label">
              <span>Reading</span>
              <strong>70%</strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: "70%" }} />
            </div>
          </div>
        </div>

        {/* TODAY'S REVIEW */}
        <div className="content-card">
          <div className="card-heading">
            <div>
              <h3>Today's Review</h3>
              <p>Tasks waiting for you</p>
            </div>
            <span className="review-count">12 Tasks</span>
          </div>

          <div className="review-task">
            <div className="task-icon">あ</div>
            <div className="task-details">
              <strong>Vocabulary Review</strong>
              <small>5 items to review</small>
            </div>
            <span className="task-arrow">→</span>
          </div>

          <div className="review-task">
            <div className="task-icon">文</div>
            <div className="task-details">
              <strong>Grammar Practice</strong>
              <small>4 items to review</small>
            </div>
            <span className="task-arrow">→</span>
          </div>

          <div className="review-task">
            <div className="task-icon">漢</div>
            <div className="task-details">
              <strong>Kanji Practice</strong>
              <small>3 items to review</small>
            </div>
            <span className="task-arrow">→</span>
          </div>
        </div>

      </section>

      {/* RECENT ACTIVITY */}
      <section className="content-card activity-card">
        <div className="card-heading">
          <div>
            <h3>Recent Activity</h3>
            <p>Your latest learning activities</p>
          </div>
        </div>

        <div className="activity-row">
          <span className="activity-dot" />
          <div>
            <strong>Vocabulary Practice</strong>
            <small>Completed 20 vocabulary questions</small>
          </div>
          <span className="activity-time">Today</span>
        </div>

        <div className="activity-row">
          <span className="activity-dot" />
          <div>
            <strong>Mock Exam #3</strong>
            <small>Scored 85% on your practice exam</small>
          </div>
          <span className="activity-time">Yesterday</span>
        </div>
      </section>
    </>
  );
}

/* REUSABLE STAT CARD */
function StatCard({ label, value, change, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <h2>{value}</h2>
      <small>{change}</small>
    </div>
  );
}

/* REVIEW PAGE */
function ReviewPage() {
  return (
    <PagePlaceholder
      title="Review"
      description="Strengthen your knowledge through daily practice."
      icon="▤"
    />
  );
}

/* LIBRARY PAGE */
function LibraryPage() {
  return (
    <PagePlaceholder
      title="Library"
      description="Access your saved vocabulary, grammar, and learning materials."
      icon="▣"
    />
  );
}

/* MOCK GENERATOR PAGE */
function MockGeneratorPage() {
  return (
    <PagePlaceholder
      title="Mock Generator"
      description="Create practice exams to test your Japanese knowledge."
      icon="✎"
    />
  );
}

/* MOCK RESULTS PAGE */
function MockResultsPage() {
  return (
    <PagePlaceholder
      title="Mock Results"
      description="View your previous mock exams and monitor your performance."
      icon="▥"
    />
  );
}

/* REUSABLE PAGE PLACEHOLDER */
function PagePlaceholder({ title, description, icon }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{icon} {title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}

export default Dashboard;
