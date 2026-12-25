# Web app quản lý điểm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web app điện thoại để một người theo dõi điểm đại học, đồng bộ nhiều máy.

**Architecture:** Trang tĩnh trên GitHub Pages. Phần tính toán (`src/core`) là hàm thuần; `src/data` bọc Firebase; `src/ui` dựng màn hình, định tuyến bằng hash.

**Tech Stack:** Vite, TypeScript (strict), Vitest + jsdom, Firebase (Auth, Firestore), GitHub Actions. Bản mới nhất tại lúc cài, khóa bằng `package-lock.json`.

**Spec:** `docs/superpowers/specs/2026-12-25-quan-ly-diem-design.md`
**Giao diện:** https://claude.ai/artifact/56u37UDccJsAniup9LrGTv (Tổng quan, Môn học, Sửa môn, Cài đặt, Đăng nhập)

## Global Constraints
- Kho công khai: không commit điểm, email, UID, tên trường, danh sách học phần. Dữ liệu trong kiểm thử là bịa.
- Firebase gói Spark. Vite `base: './'`.
- Toàn bộ mã bằng tiếng Anh: tên biến, hàm, tệp, đường dẫn hash, trường dữ liệu, chú thích, tên test, commit. Giao diện hiển thị tiếng Việt; mọi chuỗi hiển thị nằm trong `src/ui/text.ts`, `src/core` không chứa tiếng Việt (test được so với chuỗi giao diện).
- Hiển thị số bằng dấu phẩy; ô điểm nhận phẩy và chấm, `inputmode="decimal"`.
- Màu: `--bg #F5F8FA`, `--ink #14263D`, `--muted #4A5C73`, `--rule #C9D6E2`, `--field #6B7F99`, `--red #B3262E`, `--green #1F6B4A`, `--paper #FFFFFF`.
- Phông Be Vietnam Pro 400/500/700, tự lưu qua `@fontsource/be-vietnam-pro` (để dùng ngoại tuyến), `font-variant-numeric: tabular-nums`.
- Dòng kẻ, không thẻ bo tròn, không đổ bóng. Vùng chạm ≥44px. Có viền focus nhìn thấy được.
- Không `await` lệnh ghi Firestore trong giao diện (khi mất mạng lời hứa không kết thúc).
- Chữ do người dùng nhập chỉ đưa vào DOM bằng `textContent`/`value`, không nối vào `innerHTML`.

## Review Focus
1. Điểm gõ dở hoặc sai (`"8,"`, `"10,5"`, `"-1"`, `"abc"`): báo lỗi, không lưu thành 0 hay trống. (Task 1, 7)
2. Nhập lại file danh sách môn sau khi đã điền điểm: không xóa điểm, kỳ, tín chỉ đã có. (Task 3)
3. Lưu khi mất mạng: màn hình đóng ngay, dữ liệu hiện ra. (Task 7, 9)
4. Tên môn chứa `<img onerror>` hoặc dấu nháy: hiện nguyên chữ. (Task 6)
5. Trọng số, tổng tín chỉ, mục tiêu nhập trống hoặc ngoài khoảng: giữ giá trị cũ, báo lỗi. (Task 8)

---

### Task 1: Khung dự án và điểm một môn
**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore`, `src/core/types.ts`, `src/core/grades.ts`; Test `tests/grades.test.ts`

**Interfaces — Produces:**
```ts
type Subject = { id: string; name: string; code: string; semester: number | null; credits: number | null;
  midterm: number | null; final: number | null; finalOnly: boolean; updatedAt: number };
type Settings = { targetGpa: number; requiredCredits: number; midtermWeight: number; // 0..100
  semesterTargets: Record<string, number> };
const DEFAULT_SETTINGS: Settings; // 8, 92, 40, {}
const PASS_SCORE = 4;
parseScore(text: string): number | null | 'invalid'
formatNum(n: number | null, digits: number): string   // null -> "—"
subjectScore(s: Subject, midtermWeight: number): number | null
type Rank = 'excellent'|'veryGood'|'good'|'average'|'weak'|'poor';
rankOf(gpa: number): Rank
```
- [ ] **Step 1:** `git init`, cài công cụ, chép spec và kế hoạch vào `docs/`, thêm script `test`, `dev`, `build`.
- [ ] **Step 2: Viết test**
```ts
const s = (midterm, final, finalOnly = false) => ({ id:'1', name:'x', code:'', semester:1, credits:2, midterm, final, finalOnly, updatedAt:0 });
expect(subjectScore(s(8, 8.5), 40)).toBe(8.3);
expect(subjectScore(s(8.5, 8.45), 40)).toBe(8.5);  // 8.47
expect(subjectScore(s(7, 7.75), 40)).toBe(7.5);    // đúng 7.45 -> lên
expect(subjectScore(s(8, null), 40)).toBeNull();
expect(subjectScore(s(null, 7.25, true), 40)).toBe(7.3);
expect([9,8,7,5,4,3.99].map(rankOf)).toEqual(['excellent','veryGood','good','average','weak','poor']);
expect(parseScore(' 8,5 ')).toBe(8.5);
expect(parseScore('')).toBeNull();
for (const bad of ['8,', '10,5', '-1', 'abc', '8,555']) expect(parseScore(bad)).toBe('invalid');
expect(formatNum(7.6, 2)).toBe('7,60');
```
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4:** Viết `types.ts`, `grades.ts`. Làm tròn bằng số nguyên để tránh sai số:
```ts
const m = Math.round(mid*100), f = Math.round(fin*100);
const tenths = Math.floor((m*w + f*(100-w) + 500) / 1000);  // finalOnly: Math.floor((f+5)/10)
return tenths / 10;
```
- [ ] **Step 5:** `npm test` → PASS. Commit `feat: subject score rules`.

### Task 2: GPA, kỳ, mục tiêu
**Files:** Create `src/core/summary.ts`; Test `tests/summary.test.ts`

**Interfaces — Consumes:** Task 1. **Produces:**
```ts
gpa(subjects: Subject[], w: number): number | null           // 2 chữ số; bỏ môn chưa có điểm hoặc thiếu tín chỉ
completedCredits(subjects, w): number                         // chỉ môn đạt (điểm >= PASS_SCORE)
requiredAverage(subjects, st: Settings): { kind:'need'; value:number; remaining:number } | { kind:'impossible' } | { kind:'done' }
type SemesterSummary = { semester: number|null; subjects: Subject[]; gpa: number|null; complete: boolean;
  rank: Rank|null; target: number|null; met: boolean|null };
semesterSummaries(subjects, st): SemesterSummary[]            // theo kỳ tăng dần, kỳ null cuối
```
Kỳ chưa đủ điểm: `rank`, `met` là null. Kỳ null: `target`, `rank`, `met` là null. Mục tiêu kỳ mặc định 8.

- [ ] **Step 1: Test** với `f(score, credits, semester)` tạo môn `finalOnly`:
```ts
const list = [f(8,3,1), f(3,3,1), f(9,2,2), f(null,2,2)];
expect(gpa(list, 40)).toBe(6.38);            // 51/8 = 6.375
expect(completedCredits(list, 40)).toBe(5);
expect(requiredAverage(list, DEFAULT_SETTINGS)).toEqual({ kind:'need', remaining:87, value: 7.98 }); // (736-42)/87 = 7.977
expect(requiredAverage([], {...DEFAULT_SETTINGS, targetGpa:11}).kind).toBe('impossible');
expect(requiredAverage([f(9,92,1)], DEFAULT_SETTINGS).kind).toBe('done');
expect(gpa([], 40)).toBeNull();
const [k1, k2] = semesterSummaries(list, DEFAULT_SETTINGS);
expect(k1).toMatchObject({ gpa:5.5, rank:'average', met:false });
expect(k2).toMatchObject({ complete:false, rank:null, met:null });
```
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Viết hàm; `value` làm tròn 2 chữ số, không nhỏ hơn 0, >10 là `impossible`. **Step 4:** PASS. **Step 5:** Commit `feat: gpa summaries`.

### Task 3: Sao lưu và gộp dữ liệu
**Files:** Create `src/core/backup.ts`; Test `tests/backup.test.ts`

**Interfaces — Produces:**
```ts
type SubjectInput = Omit<Subject,'id'|'updatedAt'>;
type Backup = { version: 1; exportedAt: string; subjects: SubjectInput[]; settings?: Settings };
toBackup(subjects: Subject[], settings: Settings, now: Date): Backup
parseBackup(text: string): { ok:true; data:Backup } | { ok:false; error:'invalidJson'|'unsupportedVersion'|'invalidSubject'|'invalidSettings' }
planImport(existing: Subject[], incoming: SubjectInput[]): { add: SubjectInput[]; update: Subject[] }
```
Trùng môn: theo mã (bỏ khoảng trắng, không phân biệt hoa thường); không có mã thì theo tên + kỳ, nếu file để trống kỳ thì theo tên. Giá trị trống trong file **không** ghi đè giá trị đang có. Hai môn trùng nhau trong cùng file được gộp làm một. `settings` là tùy chọn (file danh sách môn không có).

- [ ] **Step 1: Test**
```ts
expect(parseBackup('{')).toMatchObject({ ok:false });
expect(parseBackup('{"version":2,"subjects":[]}')).toMatchObject({ ok:false });
// điểm 11, tín chỉ 0, thiếu tên -> ok:false
const have = [{ ...base, id:'a', code:'M01', semester:2, credits:3, midterm:8, final:9 }];
const p = planImport(have, [{ ...base, code:' m01 ', semester:null, credits:3, midterm:null, final:null }]);
expect(p.add).toHaveLength(0);
expect(p.update[0] ?? have[0]).toMatchObject({ id:'a', semester:2, midterm:8, final:9 });
expect(planImport([], [x, x]).add).toHaveLength(1);
expect(parseBackup(JSON.stringify(toBackup(have, DEFAULT_SETTINGS, new Date(0))))).toMatchObject({ ok:true });
```
- [ ] **Step 2:** FAIL. **Step 3:** Viết. **Step 4:** PASS. **Step 5:** Commit `feat: backup format and merge`.

### Task 4: Firebase, đăng nhập, quyền
**Files:** Create `src/data/firebaseConfig.ts`, `src/data/auth.ts`, `src/data/store.ts`, `firestore.rules`, `docs/SETUP.md`; Test `tests/store.test.ts`

**Interfaces — Produces:**
```ts
signIn(): Promise<void>; signOutAndClear(): Promise<void>; onUser(cb: (uid: string|null) => void): void
interface Store {
  watch(cb: (s: { subjects: Subject[]; settings: Settings }) => void, onDenied: () => void): () => void;
  saveSubject(s: SubjectInput & { id?: string }): void;
  deleteSubject(id: string): void;
  saveSettings(s: Settings): void;
  applyImport(plan: ReturnType<typeof planImport>, settings?: Settings): void;
}
firestoreStore(uid: string): Store
memoryStore(initial?): Store    // cho kiểm thử giao diện và chạy thử
```
- [ ] **Step 1:** Viết `docs/SETUP.md` (tạo dự án, bật Google, tạo Firestore, thêm `<user>.github.io` vào Authorized domains, lấy UID ở Authentication rồi điền vào rules trên console). **Bạn làm phần này**, gửi lại cấu hình web.
- [ ] **Step 2: Test** `memoryStore`: lưu môn mới có `id`, sửa không tạo thêm, xóa, `applyImport` thêm và cập nhật; `watch` được gọi sau mỗi lần đổi.
- [ ] **Step 3:** FAIL → viết → PASS.
- [ ] **Step 4:** `firestore.rules` bản mẫu:
```
match /users/{uid}/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid && uid == 'OWNER_UID';
}
```
`firestoreStore` dùng `persistentLocalCache`; đường dẫn `users/{uid}/subjects/{id}`, `users/{uid}/meta/settings`; lỗi `permission-denied` gọi `onDenied`. `signIn` dùng `signInWithPopup`. `signOutAndClear`: còn dữ liệu chưa đồng bộ (chờ `waitForPendingWrites` tối đa 3 giây) thì hỏi trước; sau đó đăng xuất, `terminate`, `clearIndexedDbPersistence`, tải lại trang.
- [ ] **Step 5:** Kiểm tra tay: tài khoản chủ đọc ghi được; tài khoản khác bị từ chối. Commit `feat: firebase store and rules`.

### Task 5: Khung giao diện và đăng nhập
**Files:** Create `src/main.ts`, `src/ui/app.ts`, `src/ui/dom.ts`, `src/ui/styles.css`, `src/ui/text.ts`, `src/ui/login.ts`; Test `tests/app.test.ts`

**Interfaces — Produces:**
```ts
h(tag: string, attrs?: Record<string,string|EventListener>, ...children: (Node|string)[]): HTMLElement
type Screen = (ctx: { store: Store; state: { subjects: Subject[]; settings: Settings }; go(hash: string): void }) => HTMLElement
mountApp(root: HTMLElement, store: Store): void   // '#/', '#/subjects', '#/subjects/new', '#/subjects/<id>', '#/settings'
```
- [ ] **Step 1: Test** (jsdom): `#/settings` hiện tiêu đề "Cài đặt" và tab đó có `aria-current="page"`; hash lạ về Tổng quan; bị từ chối hiện "Tài khoản này không có quyền" kèm nút "Đăng xuất".
- [ ] **Step 2:** FAIL → viết theo màn "Đăng nhập" và thanh tab trong bản thiết kế → PASS. Dữ liệu đổi từ máy khác không được dựng lại màn Sửa môn đang gõ.
- [ ] **Step 3:** Commit `feat: app shell and sign-in`.

### Task 6: Tổng quan và Môn học
**Files:** Create `src/ui/overview.ts`, `src/ui/subjects.ts`; Test `tests/screens.test.ts`

**Interfaces — Consumes:** Task 2, `h`, `Screen`. **Produces:** `overviewScreen: Screen`, `subjectsScreen: Screen`. `text.ts` ánh xạ `Rank` sang Xuất sắc, Giỏi, Khá, Trung bình, Yếu, Kém.
- Vòng khoanh quanh GPA (SVG trong bản thiết kế): đỏ kèm "còn thiếu x" khi dưới mục tiêu, xanh kèm "đã đạt mục tiêu" khi đạt; không có GPA thì "—", không vòng.
- `impossible`: "Không còn đạt được mục tiêu"; `done`: ẩn dòng.
- Không hiển thị điểm chữ ở bất kỳ màn nào. Điểm học phần dưới `PASS_SCORE` hiện màu đỏ.
- Không có môn: "Chưa có môn nào. Thêm môn hoặc nhập file sao lưu." kèm nút.
- [ ] **Step 1: Test:** GPA hiện dạng `6,38`; kỳ thiếu điểm ghi "Chưa xong kỳ"; môn thiếu điểm ghi "Chưa có điểm"; kỳ null có tiêu đề "Chưa xếp kỳ"; môn tên `<img src=x onerror=alert(1)>` không tạo phần tử `img` và chữ hiện nguyên.
- [ ] **Step 2:** FAIL → viết → PASS. **Step 3:** Commit `feat: overview and subject list`.

### Task 7: Sửa môn
**Files:** Create `src/ui/edit.ts`; Test `tests/edit.test.ts`

**Interfaces — Produces:** `editScreen(id: string | null): Screen`
- Ô: Tên môn, Mã môn, Kỳ, Tín chỉ, "Chỉ có điểm cuối" (bật thì ẩn Giữa học phần và lưu `midterm: null`), Giữa học phần, Cuối khóa; dòng "Điểm học phần" cập nhật khi gõ.
- Bắt buộc: tên; kỳ và tín chỉ (nguyên ≥1) khi có bất kỳ điểm nào.
- Lỗi hiện ngay dưới ô: "Nhập điểm từ 0 đến 10, ví dụ 8,5".
- Nút "Lưu môn", "Xóa môn" (hỏi "Xóa môn này?"; chỉ có khi sửa).
- [ ] **Step 1: Test:** gõ `8,0` và `8,5` hiện `8,3`; gõ `8,` rồi Lưu thì `saveSubject` không được gọi; thiếu tín chỉ khi có điểm thì không lưu; lưu hợp lệ thì `go('#/subjects')` được gọi ngay dù store không phản hồi; hủy xác nhận thì không xóa.
- [ ] **Step 2:** FAIL → viết → PASS. **Step 3:** Commit `feat: edit subject`.

### Task 8: Cài đặt, xuất và nhập
**Files:** Create `src/ui/settings.ts`; Test `tests/settings.test.ts`

**Interfaces — Produces:** `settingsScreen: Screen`
- Mục tiêu GPA 0–10; tổng tín chỉ nguyên ≥1; trọng số nguyên 0–100, hiện "Trọng số cuối khóa: N%"; mục tiêu cho từng kỳ đang có môn.
- Đổi trọng số phải xác nhận: "Mọi môn sẽ được tính lại".
- Xuất: tải `grades-YYYY-MM-DD.json`. Nhập: đọc file, đổi mã lỗi của `parseBackup` thành câu tiếng Việt, hỏi "Thêm X môn, cập nhật Y môn?", có `settings` thì ghi cả cài đặt.
- [ ] **Step 1: Test:** nhập `""` hoặc `101` vào trọng số thì `saveSettings` không được gọi và ô trở về giá trị cũ; file hỏng thì không gọi `applyImport`; hủy xác nhận thì không ghi.
- [ ] **Step 2:** FAIL → viết → PASS. **Step 3:** Commit `feat: settings and backup`.

### Task 9: Thêm vào màn hình chính và triển khai
**Files:** Create `public/manifest.webmanifest`, `public/icon-192.png`, `public/icon-512.png`, `.github/workflows/deploy.yml`, `README.md`; Modify `vite.config.ts`, `index.html`
- [ ] **Step 1:** Manifest (`name` "Sổ điểm", `display: standalone`, `theme_color #F5F8FA`); service worker bằng `vite-plugin-pwa` (tự cập nhật).
- [ ] **Step 2:** Workflow: `npm ci`, `npm test`, `npm run build`, đưa `dist` lên Pages.
- [ ] **Step 3:** `npm run build` thành công; chụp màn hình 390×844 và so với bản thiết kế, sửa chỗ lệch.
- [ ] **Step 4:** Commit `ci: deploy to github pages`; push khi bạn đồng ý.
- [ ] **Step 5 (bạn thử trên điện thoại thật):** đăng nhập trong trình duyệt và khi mở từ màn hình chính (nhất là iPhone); bật chế độ máy bay, sửa điểm, bật mạng lại, thấy trên máy thứ hai.

### Task 10: File danh sách môn riêng
**Files:** Create (ngoài kho) `course-list.json`
**Interfaces — Consumes:** `parseBackup`.
- [ ] **Step 1:** Đọc sheet ẩn "Trang tính3" (bộ ba tên, mã, tín chỉ; có dòng lệch), tạo file `version: 1`, `semester: null`, điểm `null`, không có `settings`.
- [ ] **Step 2:** Chạy `parseBackup` → `ok: true`; liệt kê dòng thiếu mã hoặc tín chỉ để bạn rà.
- [ ] **Step 3:** Gửi file cho bạn; không commit.
