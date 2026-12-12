/*
 * Notes feature (Roadmap Phase 16, Batch 01): My Notes library.
 * "UI-complete, not functional": no Notes backend contract exists. The route resolves
 * `UNAVAILABLE_NOTES_SOURCE` and shows an honest unavailable notice, never sample notes.
 */
export { NotesPage, type NotesCopy } from "./components/NotesPage";
export {
  filterNotes,
  NOTE_FOLDERS,
  resolveNotesLibrary,
  UNAVAILABLE_NOTES_SOURCE,
  type Note,
  type NoteFolder,
  type NotesLibrarySource,
  type NotesLibraryState,
} from "./model/library";
/** DEVELOPMENT FIXTURE ONLY: Figma sample cards for the dev fixture page and tests. */
export {
  NOTE_FOLDER_COUNTS_FIXTURE,
  NOTE_TAGS_FIXTURE,
  NOTES_FIXTURE,
  NOTES_STATS_FIXTURE,
} from "./model/notes.fixture";
export {
  NoteEditorPage,
  type NoteEditorLinks,
  type NoteEditorState,
  type NotesEditorCopy,
} from "./components/NoteEditor";
export { NOTE_FOLDER_IDS, noteFolder, type NoteFolderId } from "./model/library";
/** DEVELOPMENT FIXTURE ONLY: editor sample bodies and course options. */
export {
  NOTE_COURSES_FIXTURE,
  NOTE_EDITOR_BODIES_FIXTURE,
  NOTE_LINK_LECTURES_FIXTURE,
} from "./model/notes.fixture";
export { useDemoNotes } from "./model/notes-demo-store.fixture";
