import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { computeActiveRentAlerts } from '../src/controllers/alertController.js';
import { runSeed } from '../src/seed.js';
import { MaintenanceEvent } from '../src/models/MaintenanceEvent.js';
import { MaintenanceRequest, REQUEST_STATUSES } from '../src/models/MaintenanceRequest.js';
import { RentPayment } from '../src/models/RentPayment.js';
import { Unit } from '../src/models/Unit.js';
import { ROLES, User } from '../src/models/User.js';

let mongod;
let app;
let managerToken;
let contractorAToken;
let contractorBToken;
let contractorA;
let contractorB;
let unit1;
let unit2;

async function loginAs(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200);
  return res.body.token;
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();

  const hash = await bcrypt.hash('Pass@123', 8);
  const [, cA, cB] = await User.create([
    { name: 'Manager One', email: 'mgr@test.com', passwordHash: hash, role: ROLES.MANAGER },
    { name: 'Contractor A', email: 'ca@test.com', passwordHash: hash, role: ROLES.CONTRACTOR },
    { name: 'Contractor B', email: 'cb@test.com', passwordHash: hash, role: ROLES.CONTRACTOR },
  ]);
  contractorA = cA;
  contractorB = cB;

  [unit1, unit2] = await Unit.create([
    { unitNumber: '101', address: '10 Main St', monthlyRent: 15000, tenantName: 'Alice' },
    { unitNumber: '102', address: '10 Main St', monthlyRent: 20000, tenantName: 'Bob' },
  ]);

  managerToken = await loginAs('mgr@test.com', 'Pass@123');
  contractorAToken = await loginAs('ca@test.com', 'Pass@123');
  contractorBToken = await loginAs('cb@test.com', 'Pass@123');
});

describe('Goal 1 & 3 & 5: RBAC Enforcement', () => {
  it('blocks contractors from units, rent, alerts, and dashboard rent stats', async () => {
    const r1 = await request(app).get('/api/units').set('Authorization', `Bearer ${contractorAToken}`);
    assert.equal(r1.status, 403);

    const r2 = await request(app).post('/api/rent/bulk').set('Authorization', `Bearer ${contractorAToken}`).send({});
    assert.equal(r2.status, 403);

    const r3 = await request(app).get('/api/alerts').set('Authorization', `Bearer ${contractorAToken}`);
    assert.equal(r3.status, 403);

    const dashRes = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${contractorAToken}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.kpis.rentCollectedThisMonth, undefined);
    assert.equal(dashRes.body.kpis.overdueUnits, undefined);
  });

  it('allows contractors to see only assigned requests and forbids editing contractors list', async () => {
    const reqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit1._id.toString(), description: 'Broken pipe', priority: 'HIGH' });
    assert.equal(reqRes.status, 201);
    const reqId = reqRes.body.request.id;

    // Assign Contractor A only
    const assignRes = await request(app)
      .post(`/api/requests/${reqId}/contractors`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ contractorId: contractorA._id.toString() });
    assert.equal(assignRes.status, 200);

    // Contractor B cannot see it in list or by ID
    const listB = await request(app).get('/api/requests').set('Authorization', `Bearer ${contractorBToken}`);
    assert.equal(listB.body.totalMatches, 0);

    const detailB = await request(app).get(`/api/requests/${reqId}`).set('Authorization', `Bearer ${contractorBToken}`);
    assert.equal(detailB.status, 403);

    // Contractor A can edit description/priority, but NOT assignedContractorIds
    const editOk = await request(app)
      .patch(`/api/requests/${reqId}`)
      .set('Authorization', `Bearer ${contractorAToken}`)
      .send({ description: 'Broken copper pipe under sink' });
    assert.equal(editOk.status, 200);

    const editAssignBlocked = await request(app)
      .patch(`/api/requests/${reqId}`)
      .set('Authorization', `Bearer ${contractorAToken}`)
      .send({ assignedContractorIds: [contractorB._id.toString()] });
    assert.equal(editAssignBlocked.status, 403);

    const directAssignBlocked = await request(app)
      .post(`/api/requests/${reqId}/contractors`)
      .set('Authorization', `Bearer ${contractorAToken}`)
      .send({ contractorId: contractorB._id.toString() });
    assert.equal(directAssignBlocked.status, 403);
  });
});

describe('Goal 4 & 9: Strict State Machine and Immutable Timeline', () => {
  it('enforces Reported -> Triaged -> Scheduled (with contractor) -> Resolved -> Triaged', async () => {
    const createRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit1._id.toString(), description: 'Leaking roof', priority: 'URGENT' });
    const reqId = createRes.body.request.id;

    // Cannot skip Reported -> Scheduled
    const skipRes = await request(app)
      .post(`/api/requests/${reqId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.SCHEDULED });
    assert.equal(skipRes.status, 400);

    // Reported -> Triaged succeeds
    const triageRes = await request(app)
      .post(`/api/requests/${reqId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.TRIAGED });
    assert.equal(triageRes.status, 200);

    // Triaged -> Scheduled WITHOUT contractor fails
    const noContractorRes = await request(app)
      .post(`/api/requests/${reqId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.SCHEDULED });
    assert.equal(noContractorRes.status, 400);
    assert.match(noContractorRes.body.error, /contractor/i);

    // Assign contractor -> Scheduled succeeds
    await request(app)
      .post(`/api/requests/${reqId}/contractors`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ contractorId: contractorA._id.toString() });

    const schedRes = await request(app)
      .post(`/api/requests/${reqId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.SCHEDULED });
    assert.equal(schedRes.status, 200);

    // Scheduled -> Resolved succeeds
    const resolveRes = await request(app)
      .post(`/api/requests/${reqId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.RESOLVED });
    assert.equal(resolveRes.status, 200);

    // Resolved -> Reported is rejected
    const badReopen = await request(app)
      .post(`/api/requests/${reqId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.REPORTED });
    assert.equal(badReopen.status, 400);

    // Resolved -> Triaged (reopen) succeeds
    const reopenOk = await request(app)
      .post(`/api/requests/${reqId}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.TRIAGED });
    assert.equal(reopenOk.status, 200);

    // Timeline has immutable events and ORM rejects edits/deletes
    const detail = await request(app).get(`/api/requests/${reqId}`).set('Authorization', `Bearer ${managerToken}`);
    assert.ok(detail.body.timeline.length >= 6);

    await assert.rejects(
      () => MaintenanceEvent.deleteOne({ requestId: reqId }),
      /immutable/i
    );
    await assert.rejects(
      () => MaintenanceEvent.updateOne({ requestId: reqId }, { note: 'tampered' }),
      /immutable/i
    );
  });
});

describe('Goal 6: Server-Side Search, Filter, Sort, Pagination', () => {
  it('filters, sorts by priority rank, and paginates with totalMatches', async () => {
    await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit1._id.toString(), description: 'Window latch broken', priority: 'LOW' });
    await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit2._id.toString(), description: 'Kitchen window seal cracked', priority: 'URGENT' });
    await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit1._id.toString(), description: 'Door handle loose', priority: 'HIGH' });

    const res = await request(app)
      .get('/api/requests?search=window&sortBy=priority&sortOrder=desc&page=1&limit=1')
      .set('Authorization', `Bearer ${managerToken}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.totalMatches, 2);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].priority, 'URGENT');
  });
});

describe('Goal 7 & 10: Bulk Rent Classification, CSV Export, and Month-Aware Alerts', () => {
  it('classifies bulk rent rows accurately and exports CSV', async () => {
    const bulkRes = await request(app)
      .post('/api/rent/bulk')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        month: '2026-12',
        entries: [
          { unitIdentifier: '101', amount: 15000 }, // matched
          { unitIdentifier: '102', amount: 18000 }, // underpaid (< 20000)
          { unitIdentifier: '999', amount: 10000 }, // unmatched
        ],
      });

    assert.equal(bulkRes.status, 201);
    assert.deepEqual(bulkRes.body.summary, {
      total: 3,
      matched: 1,
      underpaid: 1,
      overpaid: 0,
      unmatched: 1,
    });

    const csvRes = await request(app)
      .get('/api/rent/export?month=2026-12')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(csvRes.text, /101,10 Main St,Alice,15000,15000,2026-12,Matched/);
  });

  it('hides dismissed alert for current month and reappears in later month if still unpaid', async () => {
    const decAfterGrace = new Date('2026-12-10T10:00:00Z');
    const janAfterGrace = new Date('2027-01-10T10:00:00Z');

    // Both unit1 & unit2 unpaid in Dec -> 2 alerts
    const initialDec = await computeActiveRentAlerts(decAfterGrace, 5);
    assert.equal(initialDec.alerts.length, 2);

    // Dismiss unit1 for 2026-12
    const dismissRes = await request(app)
      .post(`/api/alerts/${unit1._id.toString()}/dismiss`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ month: '2026-12' });
    assert.equal(dismissRes.status, 200);

    const afterDismissDec = await computeActiveRentAlerts(decAfterGrace, 5);
    assert.equal(afterDismissDec.alerts.length, 1);
    assert.equal(afterDismissDec.alerts[0].unitNumber, '102');

    // In 2027-01 after grace period, unit1 alert returns!
    const janAlerts = await computeActiveRentAlerts(janAfterGrace, 5);
    assert.equal(janAlerts.alerts.length, 2);
  });
});

describe('Goal 8 & Seed Data: Dashboard and Demo Seed Integrity', () => {
  it('seeds demo data and populates manager dashboard KPIs and 8-week chart', async () => {
    const seeded = await runSeed();
    assert.equal(seeded.usersCount, 4);
    assert.equal(seeded.unitsCount, 11);
    assert.equal(seeded.requestsCount, 14);

    const mgrToken = await loginAs('manager@vasati.demo', 'Manager@123');
    const dash = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${mgrToken}`);

    assert.equal(dash.status, 200);
    assert.equal(dash.body.kpis.openRequests, 6);
    assert.equal(dash.body.resolvedPerWeek.length, 8);
    assert.ok(dash.body.kpis.rentCollectedThisMonth > 0);
    assert.ok(dash.body.byContractor.length >= 3);
  });
});

describe('Goal 1: server-side access control', () => {
  it('rejects unauthenticated access to every protected area', async () => {
    const paths = [
      '/api/units',
      '/api/requests',
      '/api/rent/export',
      '/api/alerts',
      '/api/alerts/count',
      '/api/dashboard',
    ];
    for (const path of paths) {
      const res = await request(app).get(path);
      assert.equal(res.status, 401, `${path} should require login`);
    }
  });

  it('blocks unit writes, CSV export, and the contractor directory', async () => {
    const authA = `Bearer ${contractorAToken}`;

    const createUnit = await request(app)
      .post('/api/units')
      .set('Authorization', authA)
      .send({ unitNumber: '999', address: 'Nowhere', monthlyRent: 1, tenantName: 'Nobody' });
    assert.equal(createUnit.status, 403);

    const patchUnit = await request(app)
      .patch(`/api/units/${unit1._id}`)
      .set('Authorization', authA)
      .send({ tenantName: 'Hacked' });
    assert.equal(patchUnit.status, 403);

    const csv = await request(app).get('/api/rent/export').set('Authorization', authA);
    assert.equal(csv.status, 403);

    const directory = await request(app).get('/api/auth/contractors').set('Authorization', authA);
    assert.equal(directory.status, 403);
  });
});

describe('Goal 2: units, archive/restore, and preserved history', () => {
  it('creates, edits, archives, restores, and keeps payments and requests', async () => {
    const createRes = await request(app)
      .post('/api/units')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitNumber: '103', address: '22 Park Ave', monthlyRent: 25000, tenantName: 'Cara' });
    assert.equal(createRes.status, 201);
    const id = createRes.body.unit.id;

    const editRes = await request(app)
      .patch(`/api/units/${id}`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ monthlyRent: 26000, tenantName: 'Cara D' });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.unit.monthlyRent, 26000);

    const payRes = await request(app)
      .post(`/api/units/${id}/payments`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ amount: 26000, month: '2026-12' });
    assert.equal(payRes.status, 201);

    const reqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: id, description: 'Hall light flickering', priority: 'LOW' });
    assert.equal(reqRes.status, 201);

    const archiveRes = await request(app)
      .patch(`/api/units/${id}/archive`)
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(archiveRes.status, 200);

    const active = await request(app).get('/api/units').set('Authorization', `Bearer ${managerToken}`);
    assert.ok(!active.body.units.some((u) => u.id === id));

    const archived = await request(app)
      .get('/api/units?archived=true')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.ok(archived.body.units.some((u) => u.id === id));

    const detail = await request(app)
      .get(`/api/units/${id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(detail.body.payments.length, 1);
    assert.equal(detail.body.requests.length, 1);

    const restoreRes = await request(app)
      .patch(`/api/units/${id}/restore`)
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(restoreRes.status, 200);

    const activeAgain = await request(app).get('/api/units').set('Authorization', `Bearer ${managerToken}`);
    assert.ok(activeAgain.body.units.some((u) => u.id === id));
  });
});

describe('Goal 3: contractor can create a request', () => {
  it('creates in Reported and becomes visible once assigned', async () => {
    const createRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${contractorAToken}`)
      .send({ unitId: unit1._id.toString(), description: 'Water heater making noise', priority: 'MEDIUM' });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.request.status, REQUEST_STATUSES.REPORTED);
    const id = createRes.body.request.id;

    const beforeAssign = await request(app)
      .get(`/api/requests/${id}`)
      .set('Authorization', `Bearer ${contractorAToken}`);
    assert.equal(beforeAssign.status, 403);

    const assignRes = await request(app)
      .post(`/api/requests/${id}/contractors`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ contractorId: contractorA._id.toString() });
    assert.equal(assignRes.status, 200);

    const afterAssign = await request(app)
      .get(`/api/requests/${id}`)
      .set('Authorization', `Bearer ${contractorAToken}`);
    assert.equal(afterAssign.status, 200);
  });
});

describe('Goal 5: contractor sees all assigned requests across units', () => {
  it('lists requests from more than one unit for the same contractor', async () => {
    const aRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit1._id.toString(), description: 'Sink leak', priority: 'LOW' });
    const bRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit2._id.toString(), description: 'Door squeak', priority: 'LOW' });

    for (const reqId of [aRes.body.request.id, bRes.body.request.id]) {
      await request(app)
        .post(`/api/requests/${reqId}/contractors`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ contractorId: contractorA._id.toString() });
    }

    const list = await request(app)
      .get('/api/requests')
      .set('Authorization', `Bearer ${contractorAToken}`);
    assert.equal(list.body.totalMatches, 2);
    const unitNumbers = list.body.items.map((item) => item.unit.unitNumber).sort();
    assert.deepEqual(unitNumbers, ['101', '102']);
  });
});

describe('Goal 6: every filter runs on the server', () => {
  it('filters by unit, status, priority, and contractor', async () => {
    const makeRequest = (unitId, description, priority) =>
      request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ unitId, description, priority });

    const r1 = await makeRequest(unit1._id.toString(), 'Tap dripping', 'HIGH');
    const r2 = await makeRequest(unit2._id.toString(), 'Lamp flickering', 'URGENT');
    const r3 = await makeRequest(unit1._id.toString(), 'Gate rusted', 'LOW');

    const byUnit = await request(app)
      .get(`/api/requests?unitId=${unit1._id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(byUnit.body.totalMatches, 2);

    const byPriority = await request(app)
      .get('/api/requests?priority=HIGH')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(byPriority.body.totalMatches, 1);
    assert.equal(byPriority.body.items[0].id, r1.body.request.id);

    const byStatus = await request(app)
      .get('/api/requests?status=REPORTED')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(byStatus.body.totalMatches, 3);

    await request(app)
      .post(`/api/requests/${r2.body.request.id}/contractors`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ contractorId: contractorA._id.toString() });

    const byContractor = await request(app)
      .get(`/api/requests?contractorId=${contractorA._id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(byContractor.body.totalMatches, 1);
    assert.equal(byContractor.body.items[0].id, r2.body.request.id);

    const triage = await request(app)
      .post(`/api/requests/${r3.body.request.id}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.TRIAGED });
    assert.equal(triage.status, 200);

    const byStatus2 = await request(app)
      .get('/api/requests?status=TRIAGED')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(byStatus2.body.totalMatches, 1);
  });
});

describe('Goal 7: every bulk classification is returned', () => {
  it('marks matched, overpaid, and unmatched rows in one batch', async () => {
    const res = await request(app)
      .post('/api/rent/bulk')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        month: '2026-12',
        entries: [
          { unitIdentifier: '101', amount: 16000 },
          { unitIdentifier: '102', amount: 20000 },
          { unitIdentifier: 'does-not-exist', amount: 5000 },
        ],
      });

    assert.equal(res.status, 201);
    assert.deepEqual(res.body.summary, {
      total: 3,
      matched: 1,
      underpaid: 0,
      overpaid: 1,
      unmatched: 1,
    });
    assert.deepEqual(
      res.body.rows.map((row) => row.classification),
      ['overpaid', 'matched', 'unmatched']
    );
  });
});

describe('Goal 7: duplicates and partial batches are safe', () => {
  it('rejects duplicate identifiers from one upload without charging twice', async () => {
    const res = await request(app)
      .post('/api/rent/bulk')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        month: '2026-12',
        entries: [
          { unitIdentifier: '101', amount: 15000 },
          { unitIdentifier: ' 101 ', amount: 15000 },
        ],
      });

    assert.equal(res.status, 400);
    assert.match(res.body.error, /duplicate/i);

    const detail = await request(app)
      .get(`/api/units/${unit1._id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(detail.body.payments.length, 0);
  });

  it('writes nothing when any row fails validation', async () => {
    const res = await request(app)
      .post('/api/rent/bulk')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        month: '2026-12',
        entries: [
          { unitIdentifier: '101', amount: 15000 },
          { unitIdentifier: '102', amount: 0 },
        ],
      });

    assert.equal(res.status, 400);

    const detail = await request(app)
      .get(`/api/units/${unit1._id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(detail.body.payments.length, 0);
  });

});

describe('Goal 9: the timeline records the full life of a request', () => {
  it('includes creation, assignment, status change, and notes', async () => {
    const createRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ unitId: unit1._id.toString(), description: 'Broken window', priority: 'HIGH' });
    const id = createRes.body.request.id;

    await request(app)
      .post(`/api/requests/${id}/contractors`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ contractorId: contractorA._id.toString() });
    await request(app)
      .post(`/api/requests/${id}/transition`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: REQUEST_STATUSES.TRIAGED });
    const noteRes = await request(app)
      .post(`/api/requests/${id}/notes`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ note: 'Tenant will be home after 5pm.' });
    assert.equal(noteRes.status, 201);

    const detail = await request(app)
      .get(`/api/requests/${id}`)
      .set('Authorization', `Bearer ${managerToken}`);
    const types = detail.body.timeline.map((event) => event.eventType);
    assert.ok(types.includes('CREATED'));
    assert.ok(types.includes('CONTRACTOR_ASSIGNED'));
    assert.ok(types.includes('STATUS_CHANGED'));
    assert.ok(types.includes('NOTE_ADDED'));

    const noteEvent = detail.body.timeline.find((event) => event.eventType === 'NOTE_ADDED');
    assert.equal(noteEvent.note, 'Tenant will be home after 5pm.');
  });
});

describe('Goal 10: alert endpoints agree with the alert calculator', () => {
  it('returns the same active alerts from the list and the count', async () => {
    const expected = await computeActiveRentAlerts();

    const list = await request(app)
      .get('/api/alerts')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.count, expected.alerts.length);

    const count = await request(app)
      .get('/api/alerts/count')
      .set('Authorization', `Bearer ${managerToken}`);
    assert.equal(count.status, 200);
    assert.equal(count.body.count, expected.alerts.length);
  });
});
