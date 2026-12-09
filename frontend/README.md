# Hospital Management System: frontend

The React app for the Hospital API. Built with Vite, React, TypeScript and React Router, tested with Vitest, Testing Library and MSW.

## Run it

The app needs the backend running at the same time (2 terminals).

Terminal 1, in `backend/`:

```
docker compose up -d
npm run dev
```

Terminal 2, in `frontend/`:

```
npm install
npm run dev
```

Then open http://localhost:5173. Every call to `/api/...` goes to the backend on port 3000 through the Vite proxy, so the login cookies work and there's no CORS.

Log in with any seed account, password `Password123!`, for example `admin@hospital.lb` or `reception@hospital.lb`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app on port 5173 |
| `npm test` | Runs the tests once |
| `npm run test:watch` | Runs the tests again every time you save |
| `npm run typecheck` | Checks all the TypeScript types. No output means no errors |
| `npm run build` | Builds the final app into `dist/` |
| `npm run lint` | Checks the code with ESLint |

## Folders

```
src/
├── app/         routes.tsx (every page and its roles), nav.ts (the sidebar), Layout
├── api/         client.ts (apiRequest, ApiError, the auto refresh) + one file per module
├── auth/        AuthContext (useAuth) and RequireRole
├── components/  the shared pieces: DataTable, SidePanel, EntityPicker, Band, useListPage...
├── styles/      tokens.css (colors, font, spacing) and base.css
├── test/        the test setup, the fake API (server.ts) and one mock file per module
└── pages/       one folder per page, owned by one person
```

`app/`, `auth/`, `components/`, `styles/`, `api/client.ts`, `test/setup.ts` and `test/server.ts` are shared: only Mohammad changes them. Everyone else works inside their own page folders, their module's `api/<module>.ts` and their `test/handlers/<module>.ts`.

## Shared tools

| Tool | Example |
| --- | --- |
| `useListPage` | `const list = useListPage(patientsApi.list)` gives `rows`, `pagination`, `loading`, `error`, `params`, `setParams`, `reload` |
| `useAuth` | `const { user, login, logout, hasRole } = useAuth()` |
| `useToast` | `toast.success('Department added.')`, `toast.error(errorMessage(error))` |
| `fieldErrors` | `setErrors(fieldErrors(error))` gives `{ fullName: 'message' }` |
| `<Can>` | `<Can roles={['Admin']}><Button>Add department</Button></Can>` |
| `<Band>` | `<Band tone="amber">Scheduled</Band>` (amber, red, blue, green, grey) |
| `<Button>` | `<Button variant="quiet">Cancel</Button>` (primary, quiet, danger) |
| `<FormField>` | `<FormField label="Full name" error={errors.fullName}><input ... /></FormField>` |
| `<SidePanel>` | `<SidePanel open={open} title="Add patient" onClose={close} footer={buttons}>form</SidePanel>` |
| `<ConfirmDialog>` | `<ConfirmDialog open title="Delete Oncology?" confirmLabel="Delete department" onConfirm={remove} onCancel={close} />` |
| `<EntityPicker>` | `<EntityPicker label="Doctor" load={(search) => doctorsApi.list({ search }).then((p) => p.data)} toOption={(d) => ({ value: d.doctorId, label: d.fullName })} value={doctorId} onChange={setDoctorId} />` |

## API files

`api/client.ts` has `crudApi`, which gives a module its 5 calls: `list`, `get`, `create`, `update`, `remove`. Each owner completes their own file: the input types, the query type with the filters, and any extra call (Admissions adds `discharge(id)` and `availableBeds(query)`).

## How a list page is built

```tsx
const list = useListPage(departmentsApi.list)

<PageHeader title="Departments" actions={<Can roles={['Admin']}><Button>Add department</Button></Can>} />
<Sheet>
  <FilterBar>
    <SearchInput label="Search departments" value={list.params.search ?? ''} onChange={(search) => list.setParams({ search })} />
  </FilterBar>
  <DataTable columns={columns} rows={list.rows} rowKey={(d) => d.departmentId}
    loading={list.loading} error={list.error} empty="No departments yet. Add the first one." />
  <Pagination pagination={list.pagination} onPage={(page) => list.setParams({ page })} noun="department" />
</Sheet>
```

## Tests

Tests run the page with a fake API (MSW), so they don't need the backend. `renderPage(<Page />, { role: 'Admin' })` from `src/test/renderPage.tsx` renders a page logged in as that role, and `server.use(...)` changes one API answer for one test.
