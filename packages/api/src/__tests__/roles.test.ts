import { describe, expect, it } from 'vitest';
import { resolveUserRole } from '../services/roles';
import { fakeDb } from './fakes';

const USER_ID = 'b0000000-0000-0000-0000-000000000002';

describe('resolveUserRole', () => {
  it('returns admin when is_admin_user is true, even with a user row', async () => {
    const db = fakeDb({ isAdmin: true, row: { role: 'user', is_trusted: false, request_status: 'none' } });
    expect(await resolveUserRole(db, USER_ID)).toEqual({ role: 'admin', isTrusted: true, requestStatus: 'none' });
  });

  it('returns the stored role for a kontributor', async () => {
    const db = fakeDb({ row: { role: 'kontributor', is_trusted: true, request_status: 'approved' } });
    expect(await resolveUserRole(db, USER_ID)).toEqual({
      role: 'kontributor',
      isTrusted: true,
      requestStatus: 'approved',
    });
  });

  it('treats a user who created sessions as a legacy kontributor', async () => {
    const db = fakeDb({ row: { role: 'user', is_trusted: false, request_status: 'none' }, sessionCount: 3 });
    expect(await resolveUserRole(db, USER_ID)).toEqual({
      role: 'kontributor',
      isTrusted: false,
      requestStatus: 'approved',
    });
  });

  it('returns user with the pending request status when there is no other signal', async () => {
    const db = fakeDb({ row: { role: 'user', is_trusted: false, request_status: 'pending' } });
    expect(await resolveUserRole(db, USER_ID)).toEqual({ role: 'user', isTrusted: false, requestStatus: 'pending' });
  });

  it('returns a default user when there is no user_roles row yet', async () => {
    expect(await resolveUserRole(fakeDb(), USER_ID)).toEqual({ role: 'user', isTrusted: false, requestStatus: 'none' });
  });

  it('throws when the database call fails instead of guessing a role', async () => {
    await expect(resolveUserRole(fakeDb({ failWith: new Error('db down') }), USER_ID)).rejects.toThrow('db down');
  });
});
