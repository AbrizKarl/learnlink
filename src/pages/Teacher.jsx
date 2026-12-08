import { useEffect, useRef, useState } from "react";
import { STUDENTS } from "../data";
import { Bar, Stat } from "../ui";
import { StudentIcon } from "./Student";

const API_URL = "http://localhost:8080";

async function getApiData(path) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      credentials: "include"
    });
  } catch {
    throw new Error("Could not reach the LearnLink server. Check that the backend is running.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.detail || data?.message || `Request failed (${response.status}).`);
  }
  return data;
}

async function getCsrfToken() {
  let response;
  try {
    response = await fetch(`${API_URL}/csrf`, {
      credentials: "include"
    });
  } catch {
    throw new Error("Could not retrieve a CSRF token from the LearnLink server. Check that the backend is running.");
  }

  if (!response.ok) {
    throw new Error(`Could not retrieve a CSRF token (${response.status}).`);
  }

  const csrfCookie = document.cookie
    .split(";")
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith("XSRF-TOKEN="));
  if (!csrfCookie) {
    throw new Error("The XSRF-TOKEN cookie is missing. Please refresh and try again.");
  }

  let csrfToken;
  try {
    csrfToken = decodeURIComponent(csrfCookie.slice("XSRF-TOKEN=".length));
  } catch {
    throw new Error("The XSRF-TOKEN cookie could not be decoded. Please try again.");
  }
  if (!csrfToken.trim()) {
    throw new Error("The XSRF-TOKEN cookie is empty. Please refresh and try again.");
  }

  return csrfToken;
}

async function getTopics() {
  const data = await getApiData("/topic/api/getAllTopics");
  if (!Array.isArray(data)) throw new Error("The topic endpoint returned an unexpected response.");
  return data;
}

const TEACHER_CLASS_STORAGE_KEY = "learnlink_teacher_class_id";

function useTeacherClassData() {
  const classRequestId = useRef(0);
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [students, setStudents] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [classesLoading, setClassesLoading] = useState(true);
  const [loadingClassId, setLoadingClassId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getApiData("/class/api/my-classes")
      .then(data => {
        if (!Array.isArray(data)
            || data.some(item => item?.classId == null || typeof item.sectionName !== "string")) {
          throw new Error("The classes endpoint returned an unexpected response.");
        }
        if (!active) return;

        setClasses(data);
        const savedClassId = sessionStorage.getItem(TEACHER_CLASS_STORAGE_KEY);
        const selectedClass = data.find(item => String(item.classId) === savedClassId) || data[0];
        const nextClassId = selectedClass ? String(selectedClass.classId) : "";
        classRequestId.current += 1;
        setSelectedClassId(nextClassId);
        setLoadingClassId(nextClassId);
        if (!nextClassId) sessionStorage.removeItem(TEACHER_CLASS_STORAGE_KEY);
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setClassesLoading(false);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedClassId) return;

    let active = true;
    const requestId = classRequestId.current;
    const isCurrentRequest = () => active && classRequestId.current === requestId;

    const classId = encodeURIComponent(selectedClassId);
    Promise.all([
      getApiData(`/class/api/${classId}/students`),
      getApiData(`/class/api/${classId}/performance`)
    ])
      .then(([roster, classPerformance]) => {
        if (!Array.isArray(roster)
            || roster.some(student => student?.studentId == null || typeof student.studentName !== "string")) {
          throw new Error("The class roster endpoint returned an unexpected response.");
        }
        if (!classPerformance
            || typeof classPerformance !== "object"
            || Array.isArray(classPerformance)
            || !Array.isArray(classPerformance.quizPerformance)) {
          throw new Error("The class performance endpoint returned an unexpected response.");
        }
        if (classPerformance.classId != null && String(classPerformance.classId) !== selectedClassId) {
          throw new Error("The class performance response did not match the selected class.");
        }
        if (!isCurrentRequest()) return;
        setStudents(roster);
        setPerformance(classPerformance);
        setLoadingClassId("");
      })
      .catch(err => {
        if (isCurrentRequest()) {
          setError(err.message);
          setLoadingClassId("");
        }
      });

    return () => { active = false; };
  }, [selectedClassId]);

  const selectClass = classId => {
    classRequestId.current += 1;
    setSelectedClassId(classId);
    setStudents([]);
    setPerformance(null);
    setLoadingClassId(classId);
    setError("");
    if (classId) {
      sessionStorage.setItem(TEACHER_CLASS_STORAGE_KEY, classId);
    } else {
      sessionStorage.removeItem(TEACHER_CLASS_STORAGE_KEY);
    }
  };

  return {
    classes,
    selectedClassId,
    selectedClass: classes.find(item => String(item.classId) === selectedClassId) || null,
    selectClass,
    students,
    performance,
    loading: classesLoading || (Boolean(selectedClassId) && loadingClassId === selectedClassId),
    error
  };
}

function ClassSelector({ classes, selectedClassId, onChange, id, compact = false }) {
  if (classes.length === 0) return null;
  return (
    <div className={`card class-selector${compact ? " class-selector-compact" : ""}`}>
      <label htmlFor={id} style={{ marginTop: 0 }}>Class</label>
      <select id={id} value={selectedClassId} onChange={event => onChange(event.target.value)}>
        {classes.map(item => (
          <option key={item.classId} value={item.classId}>
            {classLabel(item) || `Class ${item.classId}`}
          </option>
        ))}
      </select>
    </div>
  );
}

function percentageLabel(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value}%`
    : "Not available";
}

function classLabel(classData) {
  if (!classData) return "";
  const parts = [];
  if (classData.gradeLevel != null) parts.push(`Grade ${classData.gradeLevel}`);
  if (classData.sectionName) parts.push(classData.sectionName);
  return parts.join(" • ");
}

function studentInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "?";
}

function sectionLabel(classData) {
  const sectionName = classData?.sectionName?.trim();
  if (!sectionName) return "Section unavailable";
  return /^section\b/i.test(sectionName) ? sectionName : `Section ${sectionName}`;
}

function activeClassLabel(classData) {
  if (!classData) return "";
  const parts = [];
  if (classData.gradeLevel != null) parts.push(`Grade ${classData.gradeLevel}`);
  if (classData.sectionName) parts.push(sectionLabel(classData));
  return parts.join(" • ");
}

export function Panel() {
  const [q, setQ] = useState("");
  const classData = useTeacherClassData();
  const list = classData.students.filter(student =>
    student.studentName.toLowerCase().includes(q.toLowerCase()));
  const lessonCompletion = classData.performance?.lessonCompletionPercentage;
  const hasLessonCompletion = typeof lessonCompletion === "number"
    && Number.isFinite(lessonCompletion)
    && lessonCompletion >= 0
    && lessonCompletion <= 100;
  const studentCount = classData.performance?.studentCount;
  const hasStudentCount = typeof studentCount === "number" && Number.isFinite(studentCount);
  const averageQuizScore = classData.performance?.averageQuizPercentage;
  const hasAverageQuizScore = typeof averageQuizScore === "number"
    && Number.isFinite(averageQuizScore)
    && averageQuizScore >= 0
    && averageQuizScore <= 100;

  return (
    <div className="teacher-class-panel">
      <header className="teacher-panel-header">
        <div className="teacher-panel-title">
          <p className="teacher-panel-eyebrow">Teacher Workspace</p>
          <h1>Class Panel</h1>
          <p>{classData.selectedClass
            ? activeClassLabel(classData.selectedClass)
            : "Manage your class roster, lessons, and student performance."}</p>
        </div>
        <ClassSelector
          id="panelClass"
          classes={classData.classes}
          selectedClassId={classData.selectedClassId}
          onChange={classData.selectClass}
          compact
        />
      </header>

      {classData.loading && <p className="mut" role="status">Loading class data...</p>}
      {classData.error && <p className="fb wrong" role="alert">{classData.error}</p>}
      {!classData.loading && !classData.error && classData.classes.length === 0
        && <p className="mut teacher-panel-empty">No classes are available for this teacher.</p>}
      {!classData.loading && !classData.error && classData.performance && <>
        <section className="teacher-metrics-grid" aria-label="Class performance summary">
          <article className="teacher-completion-card">
            <p>Class Lesson Completion</p>
            <strong>{hasLessonCompletion ? `${lessonCompletion}%` : "Not available"}</strong>
            <span>Across active section lessons</span>
            {hasLessonCompletion && <Bar p={lessonCompletion} />}
          </article>
          <article className="card teacher-metric-card">
            <span className="teacher-metric-icon"><StudentIcon name="users" /></span>
            <strong>{hasStudentCount ? studentCount : "Not available"}</strong>
            <p>Enrolled Students</p>
          </article>
          <article className="card teacher-metric-card">
            <span className="teacher-metric-icon teacher-metric-icon-gold"><StudentIcon name="progress" /></span>
            <strong>{hasAverageQuizScore ? percentageLabel(averageQuizScore) : "Not available"}</strong>
            <p>Average Quiz Score</p>
          </article>
        </section>

        <section className="card teacher-roster-card" aria-labelledby="teacher-roster-title">
          <header className="teacher-roster-header">
            <h2 id="teacher-roster-title"><StudentIcon name="users" />Class Roster</h2>
            <div className="teacher-roster-search">
              <StudentIcon name="search" />
              <input
                id="sq"
                aria-label="Search student by name"
                placeholder="Search student by name..."
                value={q}
                onChange={event => setQ(event.target.value)}
              />
            </div>
          </header>
          {list.length > 0
            ? <div className="teacher-roster-list" role="list">
              {list.map(student => (
                <article className="teacher-roster-row" key={student.studentId} role="listitem">
                  <span className="teacher-roster-avatar" aria-hidden="true">{studentInitials(student.studentName)}</span>
                  <div className="teacher-roster-identity">
                    <strong>{student.studentName}</strong>
                    <span>{sectionLabel(classData.selectedClass)}</span>
                  </div>
                  <span className="teacher-roster-status">Active</span>
                </article>
              ))}
            </div>
            : <p className="teacher-roster-empty" role="status">
              {q ? `No students match "${q}".` : "No students are enrolled in this class."}
            </p>}
        </section>
      </>}
    </div>
  );
}

export function StudentDetail({ i, go }) {
  const s = STUDENTS[i];
  return (<>
    <h1>{s[0]}</h1><p className="mut">Student detail • Section 6-A</p>
    <div className="grid"><Stat label="Lessons completed" value={`${s[1]} / 6`} /><Stat label="Average score" value={s[2] + "%"} /></div>
    <div className="card"><h2>Quiz history</h2><table><thead><tr><th>Quiz</th><th>Score</th></tr></thead>
      <tbody><tr><td>Cause and Effect</td><td>{s[2] / 10} / 10</td></tr><tr><td>Signal words</td><td>9 / 10</td></tr></tbody></table></div>
    <button className="btn s" onClick={() => go("panel")}>Back to class panel</button>
  </>);
}

export function Perf() {
  const classData = useTeacherClassData();
  const recommendations = Array.isArray(classData.performance?.recommendations)
    ? classData.performance.recommendations.filter(item => typeof item === "string" && item.trim())
    : [];
  const studentCount = classData.performance?.studentCount;

  return (
    <div className="teacher-performance-page">
      <header className="performance-page-header">
        <div className="performance-page-title">
          <p className="teacher-panel-eyebrow">Class Analytics</p>
          <h1>Class Performance</h1>
          <p>{classData.selectedClass
            ? `${classLabel(classData.selectedClass)}${classData.performance
              ? ` • ${studentCount} ${studentCount === 1 ? "student" : "students"}`
              : ""}`
            : "Select a class to view performance."}</p>
        </div>
        <ClassSelector
          id="performanceClass"
          classes={classData.classes}
          selectedClassId={classData.selectedClassId}
          onChange={classData.selectClass}
          compact
        />
      </header>

      {classData.loading && <p className="mut" role="status">Loading class performance...</p>}
      {classData.error && <p className="fb wrong" role="alert">{classData.error}</p>}
      {!classData.loading && !classData.error && classData.classes.length === 0
        && <p className="mut teacher-panel-empty">No classes are available for this teacher.</p>}
      {!classData.loading && !classData.error && classData.performance && <>
        <div className="performance-analytics-grid">
          <section className="card performance-card" aria-labelledby="performance-quizzes-title">
            <header className="performance-card-heading">
              <span className="performance-card-icon"><StudentIcon name="progress" /></span>
              <div>
                <h2 id="performance-quizzes-title">Average Score by Quiz</h2>
                <p>Mean student score across published assessments</p>
              </div>
            </header>
            {classData.performance.quizPerformance.length
              ? <div className="performance-quiz-list">
                {classData.performance.quizPerformance.map(quiz => {
                  const hasPercentage = typeof quiz.averagePercentage === "number"
                    && Number.isFinite(quiz.averagePercentage)
                    && quiz.averagePercentage >= 0
                    && quiz.averagePercentage <= 100;
                  return (
                    <article className="performance-quiz-row" key={quiz.quizId}>
                      <div className="performance-quiz-row-heading">
                        <strong>{quiz.quizTitle}</strong>
                        <span className="performance-score-pill">
                          {hasPercentage ? percentageLabel(quiz.averagePercentage) : "Not available"}
                        </span>
                      </div>
                      {hasPercentage && <Bar p={quiz.averagePercentage} />}
                    </article>
                  );
                })}
              </div>
              : <p className="mut performance-empty">No quiz performance data is available for this class.</p>}
          </section>

          <section className="card performance-card" aria-labelledby="performance-insights-title">
            <header className="performance-insights-heading">
              <div>
                <h2 id="performance-insights-title">Teaching Insights</h2>
                <p>Where to Focus</p>
              </div>
            </header>
            {recommendations.length
              ? <ul className="performance-recommendations">
                {recommendations.map((recommendation, index) => (
                  <li key={`${index}-${recommendation}`}>{recommendation}</li>
                ))}
              </ul>
              : <div className="performance-insights-empty">
                <span className="performance-insights-icon"><StudentIcon name="target" /></span>
                <h3>Insights Pending More Attempts</h3>
                <p>Automated focus recommendations will appear here once more students complete assessments in this section.</p>
              </div>}
          </section>
        </div>
      </>}
    </div>
  );
}

export function EditLesson() {
  const [topics, setTopics] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topicsError, setTopicsError] = useState("");
  const [subjectsError, setSubjectsError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    let active = true;

    getTopics()
      .then(data => {
        if (active) setTopics(data);
      })
      .catch(err => {
        if (active) setTopicsError(err.message);
      })
      .finally(() => {
        if (active) setTopicsLoading(false);
      });

    getApiData("/subject/api/getAllSubjects")
      .then(data => {
        if (!Array.isArray(data)) throw new Error("The subject endpoint returned an unexpected response.");
        if (active) setSubjects(data);
      })
      .catch(err => {
        if (active) setSubjectsError(err.message);
      })
      .finally(() => {
        if (active) setSubjectsLoading(false);
      });

    return () => { active = false; };
  }, []);

  const loadTopic = id => {
    setSelectedTopicId(id);
    setError("");
    setMessage("");
    if (!id) {
      setSubjectId("");
      setTitle("");
      setContent("");
      return;
    }

    const topic = topics.find(item => String(item.topicId) === id);
    if (!topic) return;
    setTitle(topic.title || "");
    setContent(topic.lessonContent || "");

    const matchingSubject = subjects.find(item => String(item.subjectId) === String(topic.subjectId));
    if (matchingSubject) {
      setSubjectId(String(matchingSubject.subjectId));
    } else {
      setSubjectId("");
      setError("This topic refers to a subject that is not available. Choose an existing subject before saving.");
    }
  };

  const submit = async action => {
    if (submitting.current) return;
    setError("");
    setMessage("");

    const selectedSubject = subjects.find(item => String(item.subjectId) === subjectId);
    if (!selectedSubject) {
      setError("Choose a subject from the subjects loaded from the backend before saving.");
      return;
    }
    if (!title.trim() || !content.trim()) {
      setError("Enter both a lesson title and lesson content.");
      return;
    }

    submitting.current = true;
    setSaving(true);
    try {
      const updatingTopic = Boolean(selectedTopicId);
      const url = updatingTopic
        ? `${API_URL}/topic/api/putTopic?id=${encodeURIComponent(selectedTopicId)}`
        : `${API_URL}/topic/api/postNewTopic`;
      const csrfToken = await getCsrfToken();
      let response;
      try {
        response = await fetch(url, {
          method: updatingTopic ? "PUT" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-XSRF-TOKEN": csrfToken
          },
          body: JSON.stringify({
            subjectId: selectedSubject.subjectId,
            title: title.trim(),
            lessonContent: content.trim()
          })
        });
      } catch {
        throw new Error("Could not reach the LearnLink server. Check that the backend is running.");
      }

      const savedTopic = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(savedTopic?.detail || savedTopic?.message || `Saving failed (${response.status}).`);
      }
      if (!savedTopic || savedTopic.topicId == null
          || (updatingTopic && String(savedTopic.topicId) !== selectedTopicId)) {
        throw new Error("The server did not confirm the topic was saved.");
      }

      if (updatingTopic) {
        setMessage(`Topic updated successfully (ID ${savedTopic.topicId}).`);
        try {
          const refreshedTopics = await getTopics();
          setTopics(refreshedTopics);
          setTopicsError("");
        } catch (refreshError) {
          setError(`The topic was updated, but the topic list could not be refreshed: ${refreshError.message}`);
        }
      } else {
        setTopics(current => [savedTopic, ...current]);
        setSelectedTopicId(String(savedTopic.topicId));
        setMessage(action === "publish"
          ? `Topic created successfully (ID ${savedTopic.topicId}). The backend does not store publish status.`
          : `Topic saved successfully (ID ${savedTopic.topicId}). The backend does not store draft status.`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  return (<>
    <h1>Edit lesson</h1><p className="mut">Grade 6 English • Lesson 5</p>
    <div className="card">
      <label htmlFor="existingTopic" style={{ marginTop: 0 }}>Load existing topic</label>
      <select
        id="existingTopic"
        value={selectedTopicId}
        disabled={topicsLoading || subjectsLoading || !!subjectsError || subjects.length === 0}
        onChange={e => loadTopic(e.target.value)}
      >
        <option value="">{topicsLoading ? "Loading topics..." : "Start a new topic or choose one to load"}</option>
        {topics.map(topic => <option key={topic.topicId} value={topic.topicId}>{topic.title} (ID {topic.topicId})</option>)}
      </select>
      {topicsError && <p className="fb wrong" role="alert">Could not load existing topics: {topicsError}</p>}
      {subjectsLoading && <p className="mut">Loading subjects...</p>}
      {subjectsError && <p className="fb wrong" role="alert">Could not load subjects. Saving is disabled: {subjectsError}</p>}
      {!subjectsLoading && !subjectsError && subjects.length === 0 && <p className="fb wrong" role="alert">No subjects exist yet. Create a subject before saving a topic.</p>}
      <label htmlFor="subjectId">Subject</label>
      <select id="subjectId" value={subjectId} disabled={subjectsLoading || !!subjectsError || subjects.length === 0} onChange={e => setSubjectId(e.target.value)}>
        <option value="">Select an existing subject</option>
        {subjects.map(subject => <option key={subject.subjectId} value={subject.subjectId}>{subject.name} (ID {subject.subjectId})</option>)}
      </select>
      <label htmlFor="lt">Lesson title</label><input id="lt" value={title} onChange={e => setTitle(e.target.value)} />
      <label htmlFor="lc">Content</label>
      <textarea id="lc" rows="6" value={content} onChange={e => setContent(e.target.value)} />
    </div>
    {error && <p className="fb wrong" role="alert">{error}</p>}
    {message && <p className="fb good" role="status">{message}</p>}
    <button className="btn s" onClick={() => submit("save")} disabled={saving || subjectsLoading || !!subjectsError || subjects.length === 0 || !subjectId}>{saving ? "Saving..." : "Save"}</button>{" "}
    <button className="btn" onClick={() => submit("publish")} disabled={saving || subjectsLoading || !!subjectsError || subjects.length === 0 || !subjectId}>{saving ? "Saving..." : "Publish"}</button>
  </>);
}
