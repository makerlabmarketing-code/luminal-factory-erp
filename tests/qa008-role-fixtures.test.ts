import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const clients = vi.hoisted(() => ({ session: vi.fn(), admin: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/utils/supabase/server', () => ({ createClient: clients.session }));
vi.mock('@/utils/supabase/admin', () => ({ createSupabaseAdminClient: clients.admin }));

import { GET as getLedger, POST as postLedger } from '@/app/api/admin/finance/ledger/route';
import { GET as getTasks, POST as postTask } from '@/app/api/admin/projects/[projectId]/tasks/route';

type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

function readOnlyDatabase(tables: Tables) {
  return {
    from: vi.fn((table: string) => {
      if (!Object.hasOwn(tables, table)) throw new Error(`Unconfigured fixture table: ${table}`);
      let rows = [...tables[table]];
      const query = {
        select: () => query,
        eq: (key: string, value: unknown) => { rows = rows.filter(row => row[key] === value); return query; },
        is: (key: string, value: unknown) => query.eq(key, value),
        in: (key: string, values: unknown[]) => { rows = rows.filter(row => values.includes(row[key])); return query; },
        order: () => query,
        limit: (count: number) => { rows = rows.slice(0, count); return query; },
        maybeSingle: async () => {
          if (rows.length > 1) throw new Error(`Ambiguous fixture lookup: ${table}`);
          return { data: rows[0] ?? null, error: null };
        },
        then: (resolve: (value: { data: Row[]; error: null }) => unknown) => resolve({ data: rows, error: null }),
      };
      return query;
    }),
  };
}

const period = '11/2026';
const active = { status: 'ACTIVE', revoked_at: null };
const employees = [
  { id: 10, auth_user_id: 'qa-owner', role: 'OWNER' },
  { id: 20, auth_user_id: 'qa-staff', role: 'STAFF' },
  { id: 30, auth_user_id: 'qa-finance-view', role: 'STAFF' },
].map(employee => ({ ...employee, status: 'ACTIVE', is_active: true, full_name: employee.auth_user_id }));

function fixtureSession(userId: string | null) {
  const session = readOnlyDatabase({
    employees,
    employee_workspace_access: [
      { id: 1, employee_id: 20, workspace: 'STAFF_WORKSPACE', ...active },
      { id: 2, employee_id: 30, workspace: 'ADMIN_WORKSPACE', ...active },
    ],
    employee_permissions: [{ employee_id: 30, permission_code: 'FINANCE_VIEW', effect: 'ALLOW', ...active }],
  });
  clients.session.mockResolvedValue({
    ...session,
    auth: { getUser: async () => ({ data: { user: userId ? { id: userId, email: `${userId}@example.test` } : null }, error: null }) },
  });
  return session;
}

const ledgerUrl = 'https://erp.example.test/api/admin/finance/ledger';
const taskUrl = 'https://erp.example.test/api/admin/projects/1/tasks';
const projectParams = (projectId = '1') => ({ params: Promise.resolve({ projectId }) });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('FINANCE_REIMBURSEMENT_ENABLED', 'false');
  vi.stubEnv('FINANCE_PERSONAL_ADVANCES_ENABLED', 'false');
  vi.stubEnv('SALARY_PAYMENT_EMAIL_ENABLED', 'false');
  vi.stubEnv('FINANCE_TEST_ARCHIVE_ENABLED', 'true');
  vi.stubEnv('TASK_ASSIGNMENT_FOUNDATION_ENABLED', 'true');
  vi.stubEnv('TASK_ASSIGNMENT_ATOMIC_CREATE_ENABLED', 'true');
  const tasks = [
    { id: 101, project_id: 1, assignee_employee_id: 20 },
    { id: 102, project_id: 1, assignee_employee_id: 10 },
    { id: 103, project_id: 2, assignee_employee_id: 20 },
  ].map(task => ({ ...task, title: `Fixture task ${task.id}`, status: 'READY', phase_id: null, parent_task_id: null }));
  clients.admin.mockReturnValue(readOnlyDatabase({
    financial_ledger: [
      { id: 1, month_period: period, cancelled_at: null },
      { id: 2, month_period: period, cancelled_at: '2026-11-01' },
      { id: 3, month_period: '10/2026', cancelled_at: null },
    ],
    system_metadata: [],
    shareholders: [],
    projects: [{ id: 1, status: 'ACTIVE' }, { id: 2, status: 'ACTIVE' }],
    project_members: [
      { project_id: 1, employee_id: 20, role_code: 'CONTRIBUTOR', status: 'ACTIVE' },
      { project_id: 2, employee_id: 20, role_code: 'CONTRIBUTOR', status: 'REVOKED' },
    ],
    tasks,
    task_comments: [],
    project_activity: [],
  }));
});

afterEach(() => vi.unstubAllEnvs());

describe('QA-008 ERP route authorization with isolated identities', () => {
  it.each([[null, 401], ['qa-staff', 403]] as const)('blocks %s from reading or creating ledger entries', async (user, status) => {
    fixtureSession(user);
    const read = await getLedger(new Request(ledgerUrl + '?month=11%2F2026'));
    const write = await postLedger(new Request(ledgerUrl, { method: 'POST', body: '{}' }));
    for (const response of [read, write]) {
      expect(response.status).toBe(status);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(await response.json()).toMatchObject({ success: false });
    }
    expect(clients.admin).not.toHaveBeenCalled();
  });

  it.each([
    { user: 'qa-owner', ids: [1, 2], canUpdate: true },
    { user: 'qa-finance-view', ids: [1], canUpdate: false },
  ])('limits ledger rows and capabilities for $user', async ({ user, ids, canUpdate }) => {
    fixtureSession(user);
    const response = await getLedger(new Request(ledgerUrl + '?month=11%2F2026'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const data = await response.json();
    expect(data.ledger.map((row: Row) => row.id)).toEqual(ids);
    expect(data).toMatchObject({ canUpdate, canManageTestRecords: canUpdate });
    if (!canUpdate) {
      clients.admin.mockClear();
      const write = await postLedger(new Request(ledgerUrl, { method: 'POST', body: '{}' }));
      expect(write.status).toBe(403);
      expect(clients.admin).not.toHaveBeenCalled();
    }
  });

  it.each(['true', 'false'])('scopes the task list to the actor with the assignment feature set to %s', async (enabled) => {
    vi.stubEnv('TASK_ASSIGNMENT_FOUNDATION_ENABLED', enabled);
    fixtureSession('qa-owner');
    const ownerResponse = await getTasks(new NextRequest(taskUrl), projectParams());
    expect(ownerResponse.status).toBe(200);
    const owner = await ownerResponse.json();
    expect(owner.tasks.map((row: Row) => row.taskId)).toEqual([101, 102]);
    expect(owner.capabilities.canCreateTasks).toBe(enabled === 'true');

    fixtureSession('qa-staff');
    const staffResponse = await getTasks(new NextRequest(taskUrl), projectParams());
    expect(staffResponse.status).toBe(200);
    expect(staffResponse.headers.get('cache-control')).toBe('no-store');
    const staff = await staffResponse.json();
    expect(staff.tasks.map((row: Row) => row.taskId)).toEqual([101]);
    expect(staff.capabilities.canCreateTasks).toBe(false);
  });

  it('denies staff task creation and access through a revoked membership', async () => {
    fixtureSession('qa-staff');
    const response = await postTask(new NextRequest(taskUrl, {
      method: 'POST',
      body: JSON.stringify({ title: 'Fixture task' }),
    }), projectParams());
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ success: false, code: 'project_forbidden' });

    const revoked = await getTasks(new NextRequest(taskUrl.replace('/1/', '/2/')), projectParams('2'));
    expect(revoked.status).toBe(403);
    expect(await revoked.json()).toMatchObject({ success: false, code: 'project_membership_required' });
    expect(clients.admin.mock.results[0].value.from).not.toHaveBeenCalledWith('tasks');
  });
});
