"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileUp, Link2, ShieldAlert, Upload } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatResourceType } from "@/lib/utils";
import { Category, Course, Subject, University } from "@/types/domain";

const RESOURCE_TYPES = [
  "study_notes",
  "handwritten_notes",
  "pdf_notes",
  "previous_year_questions",
  "solved_papers",
  "important_questions",
  "question_banks",
  "assignments",
  "assignment_solutions",
  "practical_files",
  "lab_manuals",
  "reference_books",
  "open_textbooks",
  "video_lectures",
  "audio_lessons",
  "projects",
  "research_papers",
  "syllabus_documents",
  "course_materials",
];

export function SubmitResourceWorkflow({
  categories,
  courses,
  universities,
  subjects,
}: {
  categories: Category[];
  courses: Course[];
  universities: University[];
  subjects: Subject[];
}) {
  const { user, showToast } = useApp();

  const [submissionKind, setSubmissionKind] = useState<
    "resource" | "suggest_university" | "suggest_course"
  >("resource");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [courseId, setCourseId] = useState("");
  const [universityId, setUniversityId] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-27");
  const [termSlug, setTermSlug] = useState("semester-1");
  const [subjectId, setSubjectId] = useState("");
  const [resourceType, setResourceType] = useState("study_notes");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("English");
  const [originalAuthor, setOriginalAuthor] = useState("");
  const [license, setLicense] = useState("CC BY-SA 4.0 / Original Author");
  const [sourceMode, setSourceMode] = useState<"file" | "url">("url");
  const [sourceUrl, setSourceUrl] = useState("");
  const [storagePath, setStoragePath] = useState("");
  const [fileFormat, setFileFormat] = useState("");
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    id: string;
    duplicateWarning?: { id: string; title: string } | null;
  } | null>(null);

  const filteredCourses = useMemo(
    () => courses.filter((c) => !categoryId || c.categoryId === categoryId),
    [courses, categoryId]
  );

  const filteredSubjects = useMemo(
    () =>
      subjects.filter(
        (s) =>
          (!courseId || s.courseId === courseId) &&
          (!universityId || s.universityId === universityId)
      ),
    [subjects, courseId, universityId]
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Upload rejected", data.error, "error");
        return;
      }
      setStoragePath(data.storagePath);
      setFileFormat(data.fileFormat);
      setFileSizeBytes(data.fileSizeBytes);
      showToast("File uploaded safely", `${file.name} passed format & security validation.`, "success");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const termNum = Number(termSlug.split("-")[1] || 1);
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionKind,
          categoryId,
          courseId: courseId || undefined,
          universityId: universityId || undefined,
          academicYear,
          termNumber: Number.isNaN(termNum) ? 1 : termNum,
          termSlug,
          subjectId: subjectId || undefined,
          resourceType: submissionKind === "resource" ? resourceType : undefined,
          title,
          description,
          language,
          originalAuthor: originalAuthor || undefined,
          license,
          sourceUrl: sourceMode === "url" ? sourceUrl : undefined,
          storagePath: sourceMode === "file" ? storagePath : undefined,
          fileFormat: sourceMode === "file" ? fileFormat : "Web Link",
          fileSizeBytes: sourceMode === "file" ? fileSizeBytes : 0,
          ownershipOrPermissionConfirmed: permissionConfirmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Submission failed", data.error, "error");
        return;
      }
      setSubmittedResult({
        id: data.submission.id,
        duplicateWarning: data.duplicateWarning,
      });
      showToast(
        "Submitted to Moderation Queue",
        "Moderators will review your submission before publication.",
        "success"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#0E192B]">
        <ShieldAlert className="mx-auto h-10 w-10 text-blue-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
          Sign in to Contribute Resources
        </h2>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 dark:text-slate-400">
          Community contributions require an authenticated account so submissions can be tracked,
          moderated, and properly attributed.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/login" className="rounded-xl bg-[#0B1F3A] px-5 py-2 text-xs font-semibold text-white">
            Sign In
          </Link>
          <Link href="/register" className="rounded-xl border border-slate-200 px-5 py-2 text-xs font-semibold dark:border-slate-700">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-7 dark:border-emerald-900 dark:bg-emerald-950/30">
        <CheckCircle2 className="h-9 w-9 text-emerald-600" />
        <h2 className="mt-3 text-lg font-bold text-emerald-950 dark:text-emerald-100">
          Submission Queued for Moderation ({submittedResult.id})
        </h2>
        <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
          Your contribution is currently <strong>Pending Review</strong>. Students cannot publish
          directly without human moderation. You can track status updates in your Student Dashboard.
        </p>
        {submittedResult.duplicateWarning && (
          <p className="mt-2 rounded-lg bg-amber-100 p-2.5 text-xs text-amber-900">
            Duplicate check note: A similar resource (&ldquo;{submittedResult.duplicateWarning.title}&rdquo;)
            already exists. Moderators will compare before approving.
          </p>
        )}
        <div className="mt-5 flex gap-3">
          <Link href="/dashboard" className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white">
            Track in Dashboard
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedResult(null);
              setTitle("");
              setDescription("");
              setSourceUrl("");
              setStoragePath("");
              setPermissionConfirmed(false);
            }}
            className="rounded-xl border border-emerald-400 px-4 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0E192B]">
      {/* Submission Type */}
      <div>
        <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          Contribution Type
        </span>
        <div className="mt-2 flex flex-wrap gap-2">
          {[
            { id: "resource", label: "Submit Study Resource / OER" },
            { id: "suggest_university", label: "Suggest New University" },
            { id: "suggest_course", label: "Suggest New Course" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                setSubmissionKind(opt.id as "resource" | "suggest_university" | "suggest_course")
              }
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                submissionKind === opt.id
                  ? "bg-[#0B1F3A] text-white"
                  : "border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Step 1-5 Academic Mapping */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="sub-cat" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            1. Category *
          </label>
          <select
            id="sub-cat"
            required
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setCourseId("");
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {submissionKind === "resource" && (
          <>
            <div>
              <label htmlFor="sub-course" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                2. Course *
              </label>
              <select
                id="sub-course"
                required
                value={courseId}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setSubjectId("");
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select Course...</option>
                {filteredCourses.map((c) => (
                  <option key={c.id} value={c.id}>{c.shortName} — {c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sub-uni" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                3. University / Board *
              </label>
              <select
                id="sub-uni"
                required
                value={universityId}
                onChange={(e) => {
                  setUniversityId(e.target.value);
                  setSubjectId("");
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select University...</option>
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>{u.shortName} — {u.officialName}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sub-term" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                4. Semester / Year *
              </label>
              <select
                id="sub-term"
                value={termSlug}
                onChange={(e) => setTermSlug(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={`sem-${n}`} value={`semester-${n}`}>Semester {n}</option>
                ))}
                <option value="year-1">Year 1</option>
                <option value="year-2">Year 2</option>
              </select>
            </div>

            <div>
              <label htmlFor="sub-year" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Academic Year
              </label>
              <input
                id="sub-year"
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div>
              <label htmlFor="sub-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                5. Subject *
              </label>
              <select
                id="sub-subject"
                required
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select Subject...</option>
                {(filteredSubjects.length > 0 ? filteredSubjects : subjects).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {/* Step 6-7 Resource Details */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {submissionKind === "resource" && (
          <div>
            <label htmlFor="sub-rtype" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              6. Resource Type *
            </label>
            <select
              id="sub-rtype"
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {RESOURCE_TYPES.map((rt) => (
                <option key={rt} value={rt}>{formatResourceType(rt)}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="sub-lang" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Language
          </label>
          <input
            id="sub-lang"
            type="text"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>

      <div>
        <label htmlFor="sub-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          7. Title *
        </label>
        <input
          id="sub-title"
          type="text"
          required
          minLength={4}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            submissionKind === "resource"
              ? "e.g., BCA-101 Computer Fundamentals Unit 1 Handwritten Notes"
              : submissionKind === "suggest_university"
                ? "Official University Name & State"
                : "Suggested Course Name & Level"
          }
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div>
        <label htmlFor="sub-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Description *
        </label>
        <textarea
          id="sub-desc"
          rows={3}
          required
          minLength={15}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe chapters covered, syllabus relevance, exam year, or official reference..."
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {/* Step 8 File Upload or Authorized URL */}
      {submissionKind === "resource" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            8. Provide Authorized External URL or Upload Permitted File *
          </span>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setSourceMode("url")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                sourceMode === "url"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              External OER / Official URL
            </button>
            <button
              type="button"
              onClick={() => setSourceMode("file")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                sourceMode === "file"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
              }`}
            >
              <FileUp className="h-3.5 w-3.5" />
              Upload File (PDF, DOCX, MD, Image)
            </button>
          </div>

          {sourceMode === "url" ? (
            <div className="mt-3">
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://nptel.ac.in/... or https://github.com/..."
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <input
                type="file"
                accept=".pdf,.txt,.md,.docx,.pptx,.png,.jpg,.jpeg"
                onChange={(e) => void handleFileUpload(e)}
                disabled={uploadingFile}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B1F3A] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
              />
              {uploadingFile && <p className="text-xs text-blue-600">Validating &amp; uploading file...</p>}
              {storagePath && (
                <p className="text-xs font-semibold text-emerald-600">
                  Uploaded &amp; verified ({fileFormat}, {Math.round(fileSizeBytes / 1024)} KB)
                </p>
              )}
            </div>
          )}

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-author" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Original Author / Institution
              </label>
              <input
                id="sub-author"
                type="text"
                value={originalAuthor}
                onChange={(e) => setOriginalAuthor(e.target.value)}
                placeholder={user.displayName}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="sub-license" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                License / Permission Basis
              </label>
              <input
                id="sub-license"
                type="text"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 9 Permission Confirmation */}
      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3.5 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          required
          checked={permissionConfirmed}
          onChange={(e) => setPermissionConfirmed(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
        />
        <span>
          <strong>9. Ownership &amp; Copyright Confirmation:</strong> I confirm this material is my
          original work, openly licensed (OER/CC/MIT), or an official public university resource I have
          permission to share, and does not infringe copyrighted textbooks or paid material.
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting || uploadingFile}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
      >
        <Upload className="h-4 w-4" />
        {submitting ? "Submitting to Queue..." : "10. Submit to Moderation Queue"}
      </button>
    </form>
  );
}
