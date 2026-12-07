const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../app');

function createTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'apex-emp-rbac-test-'));
  const dataFile = path.join(tmpDir, 'db.json');
  const { app } = createApp({ dataFile });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () =>
          new Promise((res) => {
            server.close(() => {
              fs.rmSync(tmpDir, { recursive: true, force: true });
              res();
            });
          })
      });
    });
  });
}

async function loginAs(baseUrl, email) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password' })
  });
  assert.equal(res.status, 200);
  return res.json();
}

test('ApexWorkforce RBAC & Leave Management full-stack tests', async (t) => {
  const srv = await createTestServer();
  t.after(() => srv.close());

  await t.test('Health check, static public/ assets, and server file protection', async () => {
    const health = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(health.status, 200);

    const pages = [
      'employee-dashboard.html',
      'manager-dashboard.html',
      'admin-dashboard.html',
      'my-schedule.html',
      'team-members.html',
      'team-requests.html',
      'managers.html',
      'leave-policies.html',
      'audit-logs.html',
      'profile.html',
      'settings.html',
      'help.html',
      'css/style.css',
      'js/navigation.js'
    ];
    for (const page of pages) {
      const res = await fetch(`${srv.baseUrl}/${page}`);
      assert.equal(res.status, 200, `Expected 200 for /${page}`);
    }

    assert.equal((await fetch(`${srv.baseUrl}/package.json`)).status, 404);
    assert.equal((await fetch(`${srv.baseUrl}/server/app.js`)).status, 404);
    assert.equal((await fetch(`${srv.baseUrl}/server/data/db.json`)).status, 404);
  });

  await t.test('Unauthenticated requests to protected APIs return 401', async () => {
    assert.equal((await fetch(`${srv.baseUrl}/api/employees`)).status, 401);
    assert.equal((await fetch(`${srv.baseUrl}/api/leave-requests`)).status, 401);
    assert.equal((await fetch(`${srv.baseUrl}/api/reports/summary`)).status, 401);
    assert.equal((await fetch(`${srv.baseUrl}/api/audit-logs`)).status, 401);

    const boot = await (await fetch(`${srv.baseUrl}/api/bootstrap`)).json();
    assert.equal(boot.authenticated, false);
    assert.equal(boot.currentUser, null);
  });

  await t.test('Employee RBAC, leave submission, duplicate/overlap checks, and cancellation', async () => {
    const empSession = await loginAs(srv.baseUrl, 'sarah.jenkins@company.com');
    const headers = { 'Content-Type': 'application/json', 'X-Session-Token': empSession.token };

    // Employee blocked from Manager/Admin endpoints
    assert.equal((await fetch(`${srv.baseUrl}/api/employees`, { headers })).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/api/employees/EMP004`, { headers })).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/api/employees/EMP001`, { headers })).status, 200);
    assert.equal((await fetch(`${srv.baseUrl}/api/availability`, { headers })).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/api/reports/summary`, { headers })).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/api/audit-logs`, { headers })).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/api/leave-requests/LR-1001/approve`, { method: 'POST', headers })).status, 403);
    assert.equal(
      (
        await fetch(`${srv.baseUrl}/api/leave-requests/LR-1001/reject`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ rejectionReason: 'Not allowed' })
        })
      ).status,
      403
    );

    // Working days calculation (Thanksgiving Nov 26 & 27 excluded)
    const calcRes = await fetch(`${srv.baseUrl}/api/leave-requests/calculate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ startDate: '2026-11-23', endDate: '2026-11-27', isHalfDay: false })
    });
    assert.equal((await calcRes.json()).days, 3);

    // Sick leave >= 3 days requires supporting document
    const sickNoDoc = await fetch(`${srv.baseUrl}/api/leave-requests`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        leaveTypeId: 'lt_sick',
        startDate: '2026-12-07',
        endDate: '2026-12-09',
        reason: 'Flu recovery'
      })
    });
    assert.equal(sickNoDoc.status, 400);

    // Submit valid leave request with attachment
    const submitRes = await fetch(`${srv.baseUrl}/api/leave-requests`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        leaveTypeId: 'lt_annual',
        startDate: '2026-12-07',
        endDate: '2026-12-08',
        reason: 'Winter travel',
        attachment: { name: 'itinerary.pdf', size: 1200, type: 'application/pdf' }
      })
    });
    assert.equal(submitRes.status, 201);
    const created = await submitRes.json();
    assert.equal(created.request.status, 'Pending');
    assert.equal(created.request.approverId, 'EMP002');
    assert.equal(created.request.attachment.name, 'itinerary.pdf');

    // Duplicate & overlap detection
    const dupRes = await fetch(`${srv.baseUrl}/api/leave-requests`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        leaveTypeId: 'lt_annual',
        startDate: '2026-12-07',
        endDate: '2026-12-08',
        reason: 'Duplicate'
      })
    });
    assert.equal(dupRes.status, 409);

    // Used balance should NOT be deducted while Pending
    const balBefore = await (await fetch(`${srv.baseUrl}/api/leave-requests/balances/EMP001`, { headers })).json();
    const plBefore = balBefore.balances.find(b => b.leaveType.id === 'lt_annual');
    assert.equal(plBefore.used, 5);

    // Cancel pending request
    const cancelRes = await fetch(`${srv.baseUrl}/api/leave-requests/${created.request.id}/cancel`, {
      method: 'POST',
      headers
    });
    assert.equal(cancelRes.status, 200);
  });

  await t.test('Manager RBAC: team scoping, cannot self-approve or approve other teams', async () => {
    const mgrSession = await loginAs(srv.baseUrl, 'michael.chen@company.com');
    const headers = { 'Content-Type': 'application/json', 'X-Session-Token': mgrSession.token };

    // Manager sees only their assigned team members
    const teamRes = await (await fetch(`${srv.baseUrl}/api/employees`, { headers })).json();
    assert.ok(teamRes.employees.some(e => e.id === 'EMP001'));
    assert.ok(!teamRes.employees.some(e => e.id === 'EMP008')); // Priya reports to Alex Carter

    // Manager cannot access Admin-only endpoints
    assert.equal((await fetch(`${srv.baseUrl}/api/reports/summary`, { headers })).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/api/audit-logs`, { headers })).status, 403);
    assert.equal((await fetch(`${srv.baseUrl}/api/policies`, { method: 'PUT', headers, body: '{}' })).status, 403);

    // Manager cannot approve request from another team (LR-1009 belongs to EMP008)
    const otherTeamApprove = await fetch(`${srv.baseUrl}/api/leave-requests/LR-1009/approve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ comment: 'Cross-team' })
    });
    assert.equal(otherTeamApprove.status, 403);

    // Manager cannot approve their own leave request (LR-1013 belongs to EMP002)
    const selfApprove = await fetch(`${srv.baseUrl}/api/leave-requests/LR-1013/approve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ comment: 'Self approve attempt' })
    });
    assert.equal(selfApprove.status, 403);

    // Manager approves their direct report's leave request (LR-1001, Sarah Jenkins) with comment
    const approveRes = await fetch(`${srv.baseUrl}/api/leave-requests/LR-1001/approve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ comment: 'Approved with handover confirmed' })
    });
    assert.equal(approveRes.status, 200);
    const approved = await approveRes.json();
    assert.equal(approved.request.status, 'Approved');
    assert.equal(approved.request.approvalComment, 'Approved with handover confirmed');
    assert.equal(approved.request.approvalHistory.length, 2);

    // Sarah's Paid Leave used balance increases by 4 (5 -> 9)
    const balAfter = await (await fetch(`${srv.baseUrl}/api/leave-requests/balances/EMP001`, { headers })).json();
    const plAfter = balAfter.balances.find(b => b.leaveType.id === 'lt_annual');
    assert.equal(plAfter.used, 9);

    // Manager submitting personal leave routes to Admin (EMP003)
    const mgrSubmit = await fetch(`${srv.baseUrl}/api/leave-requests`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        leaveTypeId: 'lt_casual',
        startDate: '2026-12-21',
        endDate: '2026-12-21',
        reason: 'Personal errand'
      })
    });
    assert.equal(mgrSubmit.status, 201);
    const mgrReq = await mgrSubmit.json();
    assert.equal(mgrReq.request.approverId, 'EMP003');
  });

  await t.test('Admin RBAC: approves manager leave, manages employees/managers/leave-types/policies/reports/audit', async () => {
    const adminSession = await loginAs(srv.baseUrl, 'david.miller@company.com');
    const headers = { 'Content-Type': 'application/json', 'X-Session-Token': adminSession.token };

    // Admin approves Manager Michael Chen's leave request (LR-1013)
    const approveMgr = await fetch(`${srv.baseUrl}/api/leave-requests/LR-1013/approve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ comment: 'Approved by HR Admin' })
    });
    assert.equal(approveMgr.status, 200);

    // Admin creates employee and assigns manager
    const createEmp = await fetch(`${srv.baseUrl}/api/employees`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        id: 'EMP900',
        name: 'Rachel Green',
        email: 'rachel.green@company.com',
        department: 'dept_mkt',
        jobTitle: 'Brand Specialist',
        role: 'Employee',
        managerId: 'EMP006'
      })
    });
    assert.equal(createEmp.status, 201);

    const assignMgr = await fetch(`${srv.baseUrl}/api/employees/EMP900/assign-manager`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ managerId: 'EMP007' })
    });
    assert.equal(assignMgr.status, 200);
    assert.equal((await assignMgr.json()).employee.managerId, 'EMP007');

    // Admin toggles leave type status
    const toggleLt = await fetch(`${srv.baseUrl}/api/leave-types/lt_maternity/status`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ isActive: false })
    });
    assert.equal(toggleLt.status, 200);
    assert.equal((await toggleLt.json()).leaveType.isActive, false);

    // Admin accesses monthly & yearly reports and audit logs
    const rep = await (await fetch(`${srv.baseUrl}/api/reports/summary?year=2026`, { headers })).json();
    assert.ok(rep.totalDaysTaken > 0);
    assert.equal(rep.monthlyApprovedDays.length, 12);
    assert.ok(Array.isArray(rep.yearlySummary));

    const audits = await (await fetch(`${srv.baseUrl}/api/audit-logs`, { headers })).json();
    assert.ok(audits.auditLogs.length >= 3);
  });
});
