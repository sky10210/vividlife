import { useState } from "react";
import { PACES } from "../learn/units";
import { clearTeacherProfile, emptyTeacherProfile, writeTeacherProfile, type TeacherProfile } from "../teacher/profile";

export function TeacherSession({
  profile,
  editing,
  onEditing,
  onChange,
}: {
  profile: TeacherProfile | null;
  editing: boolean;
  onEditing: (editing: boolean) => void;
  onChange: (profile: TeacherProfile | null) => void;
}) {
  const [draft, setDraft] = useState<TeacherProfile>(profile ?? emptyTeacherProfile());
  const [error, setError] = useState("");

  function save() {
    try {
      const saved = writeTeacherProfile(draft);
      setDraft(saved);
      setError("");
      onChange(saved);
      onEditing(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That profile could not be saved.");
    }
  }

  function signOut() {
    clearTeacherProfile();
    setDraft(emptyTeacherProfile());
    setError("");
    onChange(null);
    onEditing(true);
  }

  if (profile && !editing) {
    return (
      <div className="teacher-hello" data-testid="teacher-hello">
        <p>
          <strong>Welcome back, {profile.name}</strong>
          {profile.school ? ` · ${profile.school}` : ""}
          {profile.classBlock ? ` · ${profile.classBlock}` : ""}
        </p>
        <p className="muted">Saved in this browser only. This is not a server account, and it does not store student records.</p>
        <div className="actions">
          <button
            type="button"
            className="btn ghost small"
            onClick={() => {
              setDraft(profile);
              onEditing(true);
            }}
          >
            Switch teacher
          </button>
          <button type="button" className="btn ghost small" onClick={signOut}>Sign out</button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="card teacher-signin"
      data-testid="teacher-signin"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <h2>Teacher sign-in</h2>
      <p>Remember this teacher on this browser. The profile stays in local storage. There is no server, and this form is not a place for student names or other student records.</p>
      <div className="field-row">
        <label className="field">
          <span>Teacher name</span>
          <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} aria-label="Teacher name" required />
        </label>
        <label className="field">
          <span>School name (optional)</span>
          <input value={draft.school} onChange={(event) => setDraft({ ...draft, school: event.target.value })} aria-label="School name (optional)" />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>Default class block or period</span>
          <input value={draft.classBlock} onChange={(event) => setDraft({ ...draft, classBlock: event.target.value })} aria-label="Default class block or period" />
        </label>
        <label className="field">
          <span>Default classroom seed</span>
          <input value={draft.seed} onChange={(event) => setDraft({ ...draft, seed: event.target.value })} aria-label="Default classroom seed" spellCheck={false} />
        </label>
      </div>
      <label className="field">
        <span>Default pace</span>
        <select value={draft.pace} onChange={(event) => setDraft({ ...draft, pace: event.target.value as TeacherProfile["pace"] })} aria-label="Default pace">
          {PACES.map((pace) => (
            <option key={pace.id} value={pace.id}>{pace.label}</option>
          ))}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="submit" className="btn primary">Remember me on this browser</button>
        {profile && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setDraft(profile);
              setError("");
              onEditing(false);
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
