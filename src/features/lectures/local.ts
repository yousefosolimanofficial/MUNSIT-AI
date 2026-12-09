/*
 * DEVELOPMENT-ONLY entry of the Lectures feature: the local lecture upload adapter (IndexedDB,
 * this browser only). Deliberately NOT re-exported from `index.ts`, so production routes never
 * reference it. Imported only by `/dev/local-lectures` (`page.fixture.tsx`, which is not a route
 * in production builds). See `model/local-store.ts`.
 */
export { LocalLectureLibrary } from "./components/local/LocalLectureLibrary";
export {
  LOCAL_DB_NAME,
  LocalStoreError,
  createLocalLectureSource,
  type LocalCourseRecord,
  type LocalLectureRecord,
  type LocalLectureStore,
} from "./model/local-store";
