import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { createEvent, deleteEvent, updateEvent } from "../api/client";
import { addDays, EVENT_COLORS, getColorStyle, toInstant, type EventDraft } from "../calendar";

interface EventFormProps {
  draft: EventDraft;
  onClose: () => void;
  // Called after the event was saved or deleted.
  onChanged: () => void;
}

export function EventForm({ draft, onClose, onChanged }: EventFormProps) {
  const [values, setValues] = useState(draft);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    titleInput.current?.focus();

    return () => element?.close();
  }, []);

  const titleError = values.title.trim() ? "" : "Title is required";
  const dayError = values.day ? "" : "Date is required";
  let timeError = "";
  if (!values.allDay) {
    if (!values.startTime || !values.endTime) {
      timeError = "Start and end are required";
    } else if (values.endTime <= values.startTime) {
      timeError = "End must be after start";
    }
  }

  function change(next: Partial<EventDraft>) {
    setValues((current) => ({ ...current, ...next }));
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");

    try {
      await action();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the event.");
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (busy || titleError || dayError || timeError) return;

    const { allDay, day, startTime, endTime, extraDays } = values;
    const input = {
      title: values.title.trim(),
      notes: values.notes.trim() || null,
      start_at: allDay ? toInstant(day) : toInstant(day, startTime),
      end_at: allDay
        ? toInstant(addDays(day, extraDays + 1))
        : toInstant(day, endTime),
      all_day: allDay,
      is_writing: values.isWriting,
      color: values.color,
    };

    void run(() =>
      values.id === undefined ? createEvent(input) : updateEvent(values.id, input),
    );
  }

  function handleDelete(eventId: number) {
    if (window.confirm(`Delete "${draft.title}"?`)) {
      void run(() => deleteEvent(eventId));
    }
  }

  function renderError(name: string, message: string) {
    return submitted && message ? (
      <p className="event-form-error" id={`${id}-${name}-error`} role="alert">
        {message}
      </p>
    ) : null;
  }

  function errorProps(name: string, message: string) {
    return submitted && message
      ? { "aria-invalid": true, "aria-describedby": `${id}-${name}-error` }
      : {};
  }

  return (
    <dialog
      ref={dialog}
      className="event-dialog"
      aria-labelledby={`${id}-heading`}
      onCancel={(event) => {
        // Esc: let React remove the dialog.
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <form className="event-form" noValidate onSubmit={handleSubmit}>
        <h2 id={`${id}-heading`}>
          {values.id === undefined ? "New event" : "Edit event"}
        </h2>

        <label>
          Title
          <input
            ref={titleInput}
            type="text"
            maxLength={120}
            value={values.title}
            onChange={(event) => change({ title: event.target.value })}
            {...errorProps("title", titleError)}
          />
        </label>
        {renderError("title", titleError)}

        <label>
          Date
          <input
            type="date"
            value={values.day}
            onChange={(event) => change({ day: event.target.value })}
            {...errorProps("day", dayError)}
          />
        </label>
        {renderError("day", dayError)}

        {!values.allDay && (
          <div className="event-form-times">
            <label>
              Start time
              <input
                type="time"
                value={values.startTime}
                onChange={(event) => change({ startTime: event.target.value })}
                {...errorProps("time", timeError)}
              />
            </label>
            <label>
              End time
              <input
                type="time"
                value={values.endTime}
                onChange={(event) => change({ endTime: event.target.value })}
                {...errorProps("time", timeError)}
              />
            </label>
          </div>
        )}
        {renderError("time", timeError)}

        <label className="event-form-check">
          <input
            type="checkbox"
            checked={values.allDay}
            onChange={(event) => change({ allDay: event.target.checked })}
          />
          All day
          {values.allDay && values.extraDays > 0 && ` (${values.extraDays + 1} days)`}
        </label>
        <label className="event-form-check">
          <input
            type="checkbox"
            checked={values.isWriting}
            onChange={(event) => change({ isWriting: event.target.checked })}
          />
          Counts as writing time
        </label>

        <fieldset className="event-form-colors">
          <legend>
            Color: {EVENT_COLORS.find(({ value }) => value === values.color)?.name ?? "Custom"}
          </legend>
          {EVENT_COLORS.map(({ name, value }) => (
            <input
              key={name}
              type="radio"
              name={`${id}-color`}
              aria-label={name}
              title={name}
              style={getColorStyle(value)}
              checked={values.color === value}
              onChange={() => change({ color: value })}
            />
          ))}
        </fieldset>

        <label>
          Notes
          <textarea
            rows={3}
            value={values.notes}
            onChange={(event) => change({ notes: event.target.value })}
          />
        </label>

        {error && <p className="event-form-error" role="alert">{error}</p>}

        <div className="event-form-actions">
          {values.id !== undefined && (
            <button
              type="button"
              className="event-form-delete"
              disabled={busy}
              onClick={() => handleDelete(values.id!)}
            >
              Delete
            </button>
          )}
          <button type="button" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="submit" className="calendar-primary" disabled={busy}>
            {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
