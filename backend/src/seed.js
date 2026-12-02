import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { AlertDismissal } from './models/AlertDismissal.js';
import { EVENT_TYPES, MaintenanceEvent } from './models/MaintenanceEvent.js';
import {
  MaintenanceRequest,
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
} from './models/MaintenanceRequest.js';
import { RentPayment } from './models/RentPayment.js';
import { Unit } from './models/Unit.js';
import { ROLES, User } from './models/User.js';
import { getMonthKey } from './utils/dateUtils.js';

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export async function runSeed() {
  await Promise.all([
    User.deleteMany({}),
    Unit.deleteMany({}),
    RentPayment.deleteMany({}),
    MaintenanceRequest.deleteMany({}),
    MaintenanceEvent.collection.deleteMany({}),
    AlertDismissal.deleteMany({}),
  ]);

  const [managerHash, contractorHash] = await Promise.all([
    bcrypt.hash('Manager@123', 10),
    bcrypt.hash('Contractor@123', 10),
  ]);

  const [manager, ravi, meera, arjun] = await User.create([
    {
      name: 'Priya Sharma',
      email: 'manager@vasati.demo',
      passwordHash: managerHash,
      role: ROLES.MANAGER,
    },
    {
      name: 'Ravi Kumar',
      email: 'ravi@vasati.demo',
      passwordHash: contractorHash,
      role: ROLES.CONTRACTOR,
    },
    {
      name: 'Meera Nair',
      email: 'meera@vasati.demo',
      passwordHash: contractorHash,
      role: ROLES.CONTRACTOR,
    },
    {
      name: 'Arjun Patel',
      email: 'arjun@vasati.demo',
      passwordHash: contractorHash,
      role: ROLES.CONTRACTOR,
    },
  ]);

  const units = await Unit.create([
    { unitNumber: 'A-101', address: '42 Oakwood Residency', monthlyRent: 18000, tenantName: 'Ananya Verma' },
    { unitNumber: 'A-102', address: '42 Oakwood Residency', monthlyRent: 18500, tenantName: 'Rohan Deshmukh' },
    { unitNumber: 'A-103', address: '42 Oakwood Residency', monthlyRent: 20000, tenantName: 'Kavita Iyer' },
    { unitNumber: 'A-104', address: '42 Oakwood Residency', monthlyRent: 19000, tenantName: 'Vikram Joshi' },
    { unitNumber: 'B-201', address: '18 Cedar Heights', monthlyRent: 22000, tenantName: 'Sneha Kulkarni' },
    { unitNumber: 'B-202', address: '18 Cedar Heights', monthlyRent: 22000, tenantName: 'Aditya Rao' },
    { unitNumber: 'B-203', address: '18 Cedar Heights', monthlyRent: 24500, tenantName: 'Neha Kapoor' },
    { unitNumber: 'C-301', address: '9 Lakeview Enclave', monthlyRent: 28000, tenantName: 'Siddharth Mehta' },
    { unitNumber: 'C-302', address: '9 Lakeview Enclave', monthlyRent: 27500, tenantName: 'Pooja Menon' },
    { unitNumber: 'C-303', address: '9 Lakeview Enclave', monthlyRent: 26000, tenantName: 'Karan Malhotra' },
    {
      unitNumber: 'D-401',
      address: '7 Maple Court',
      monthlyRent: 16000,
      tenantName: 'Suresh Gupta (Former)',
      isArchived: true,
      archivedAt: daysAgo(25),
    },
  ]);

  const now = new Date();
  const currentMonth = getMonthKey(now);
  const prevDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const prevMonth = getMonthKey(prevDate);

  const unitMap = new Map(units.map((u) => [u.unitNumber, u]));

  await RentPayment.create([
    // Current month payments
    { unitId: unitMap.get('A-101')._id, month: currentMonth, amount: 18000, recordedBy: manager._id, note: 'NEFT transfer' },
    { unitId: unitMap.get('A-102')._id, month: currentMonth, amount: 18500, recordedBy: manager._id, note: 'UPI rent' },
    { unitId: unitMap.get('A-103')._id, month: currentMonth, amount: 12000, recordedBy: manager._id, note: 'Partial payment' },
    { unitId: unitMap.get('B-201')._id, month: currentMonth, amount: 22000, recordedBy: manager._id, note: 'Bank transfer' },
    { unitId: unitMap.get('B-202')._id, month: currentMonth, amount: 24000, recordedBy: manager._id, note: 'Includes advance' },
    { unitId: unitMap.get('C-301')._id, month: currentMonth, amount: 28000, recordedBy: manager._id, note: 'IMPS' },
    { unitId: unitMap.get('C-303')._id, month: currentMonth, amount: 26000, recordedBy: manager._id, note: 'Auto-debit' },
    // Previous month payments (including archived unit D-401 history)
    { unitId: unitMap.get('A-101')._id, month: prevMonth, amount: 18000, recordedBy: manager._id, note: 'Previous month' },
    { unitId: unitMap.get('A-102')._id, month: prevMonth, amount: 18500, recordedBy: manager._id, note: 'Previous month' },
    { unitId: unitMap.get('D-401')._id, month: prevMonth, amount: 16000, recordedBy: manager._id, note: 'Final settlement' },
  ]);

  const requestSeeds = [
    {
      unit: 'A-101',
      description: 'Kitchen sink P-trap leaking steadily under cabinet',
      priority: REQUEST_PRIORITIES.HIGH,
      status: REQUEST_STATUSES.SCHEDULED,
      contractors: [ravi],
      createdAt: daysAgo(5),
      resolvedAt: null,
      notes: ['Tenant reports water pooling after dishwashing.'],
    },
    {
      unit: 'A-103',
      description: 'Bedroom AC unit blowing warm air and rattling at startup',
      priority: REQUEST_PRIORITIES.URGENT,
      status: REQUEST_STATUSES.SCHEDULED,
      contractors: [arjun, meera],
      createdAt: daysAgo(4),
      resolvedAt: null,
      notes: ['Assigned HVAC and electrical check together.'],
    },
    {
      unit: 'A-104',
      description: 'Main hallway dimmer switch sparks intermittently',
      priority: REQUEST_PRIORITIES.URGENT,
      status: REQUEST_STATUSES.TRIAGED,
      contractors: [meera],
      createdAt: daysAgo(2),
      resolvedAt: null,
      notes: ['Asked tenant to keep breaker off until scheduled visit.'],
    },
    {
      unit: 'B-202',
      description: 'Balcony sliding door latch jammed and will not lock',
      priority: REQUEST_PRIORITIES.MEDIUM,
      status: REQUEST_STATUSES.REPORTED,
      contractors: [],
      createdAt: daysAgo(1),
      resolvedAt: null,
      notes: [],
    },
    {
      unit: 'B-203',
      description: 'Bathroom exhaust fan making loud grinding noise',
      priority: REQUEST_PRIORITIES.LOW,
      status: REQUEST_STATUSES.TRIAGED,
      contractors: [],
      createdAt: daysAgo(3),
      resolvedAt: null,
      notes: [],
    },
    {
      unit: 'C-302',
      description: 'Overhead water tank float valve overflowing onto terrace',
      priority: REQUEST_PRIORITIES.HIGH,
      status: REQUEST_STATUSES.REPORTED,
      contractors: [],
      createdAt: daysAgo(1),
      resolvedAt: null,
      notes: [],
    },
    // Resolved across the last 8 weeks for the dashboard trend chart
    { unit: 'A-102', description: 'Replaced worn bathroom faucet washer', priority: REQUEST_PRIORITIES.MEDIUM, status: REQUEST_STATUSES.RESOLVED, contractors: [ravi], createdAt: daysAgo(3), resolvedAt: daysAgo(0), notes: ['Tested pressure for 10 mins.'] },
    { unit: 'B-201', description: 'Fixed tripping MCB on geyser circuit', priority: REQUEST_PRIORITIES.HIGH, status: REQUEST_STATUSES.RESOLVED, contractors: [meera], createdAt: daysAgo(6), resolvedAt: daysAgo(1), notes: ['Replaced faulty 20A MCB.'] },
    { unit: 'C-301', description: 'Serviced living room split AC filters and drain line', priority: REQUEST_PRIORITIES.MEDIUM, status: REQUEST_STATUSES.RESOLVED, contractors: [arjun], createdAt: daysAgo(12), resolvedAt: daysAgo(8), notes: [] },
    { unit: 'C-303', description: 'Unclogged utility balcony floor drain', priority: REQUEST_PRIORITIES.LOW, status: REQUEST_STATUSES.RESOLVED, contractors: [ravi], createdAt: daysAgo(19), resolvedAt: daysAgo(15), notes: [] },
    { unit: 'A-101', description: 'Replaced faulty kitchen LED tube ballast', priority: REQUEST_PRIORITIES.LOW, status: REQUEST_STATUSES.RESOLVED, contractors: [meera], createdAt: daysAgo(26), resolvedAt: daysAgo(22), notes: [] },
    { unit: 'B-201', description: 'Repaired thermostat sensor in master bedroom', priority: REQUEST_PRIORITIES.HIGH, status: REQUEST_STATUSES.RESOLVED, contractors: [arjun], createdAt: daysAgo(34), resolvedAt: daysAgo(29), notes: [] },
    { unit: 'C-301', description: 'Sealed minor seepage around bathroom shower mixer', priority: REQUEST_PRIORITIES.MEDIUM, status: REQUEST_STATUSES.RESOLVED, contractors: [ravi], createdAt: daysAgo(41), resolvedAt: daysAgo(36), notes: [] },
    { unit: 'D-401', description: 'Pre-moveout inspection repair on main door hinge', priority: REQUEST_PRIORITIES.LOW, status: REQUEST_STATUSES.RESOLVED, contractors: [ravi], createdAt: daysAgo(50), resolvedAt: daysAgo(44), notes: ['Completed prior to archiving unit.'] },
  ];

  for (const seed of requestSeeds) {
    const unitDoc = unitMap.get(seed.unit);
    const reqDoc = await MaintenanceRequest.create({
      unitId: unitDoc._id,
      description: seed.description,
      priority: seed.priority,
      status: seed.status,
      assignedContractorIds: seed.contractors.map((c) => c._id),
      createdBy: manager._id,
      resolvedAt: seed.resolvedAt,
      createdAt: seed.createdAt,
      updatedAt: seed.resolvedAt || seed.createdAt,
    });

    const events = [
      {
        requestId: reqDoc._id,
        eventType: EVENT_TYPES.CREATED,
        actorId: manager._id,
        actorName: manager.name,
        actorRole: manager.role,
        toValue: REQUEST_STATUSES.REPORTED,
        note: `Created with priority ${seed.priority}`,
        createdAt: seed.createdAt,
      },
    ];

    if (seed.status !== REQUEST_STATUSES.REPORTED) {
      events.push({
        requestId: reqDoc._id,
        eventType: EVENT_TYPES.STATUS_CHANGED,
        actorId: manager._id,
        actorName: manager.name,
        actorRole: manager.role,
        fromValue: REQUEST_STATUSES.REPORTED,
        toValue: REQUEST_STATUSES.TRIAGED,
        createdAt: new Date(seed.createdAt.getTime() + 2 * 3600 * 1000),
      });
    }

    for (const c of seed.contractors) {
      events.push({
        requestId: reqDoc._id,
        eventType: EVENT_TYPES.CONTRACTOR_ASSIGNED,
        actorId: manager._id,
        actorName: manager.name,
        actorRole: manager.role,
        targetContractorId: c._id,
        targetContractorName: c.name,
        createdAt: new Date(seed.createdAt.getTime() + 3 * 3600 * 1000),
      });
    }

    if (seed.status === REQUEST_STATUSES.SCHEDULED || seed.status === REQUEST_STATUSES.RESOLVED) {
      events.push({
        requestId: reqDoc._id,
        eventType: EVENT_TYPES.STATUS_CHANGED,
        actorId: manager._id,
        actorName: manager.name,
        actorRole: manager.role,
        fromValue: REQUEST_STATUSES.TRIAGED,
        toValue: REQUEST_STATUSES.SCHEDULED,
        createdAt: new Date(seed.createdAt.getTime() + 4 * 3600 * 1000),
      });
    }

    if (seed.status === REQUEST_STATUSES.RESOLVED) {
      const actor = seed.contractors[0] || manager;
      events.push({
        requestId: reqDoc._id,
        eventType: EVENT_TYPES.STATUS_CHANGED,
        actorId: actor._id,
        actorName: actor.name,
        actorRole: actor.role,
        fromValue: REQUEST_STATUSES.SCHEDULED,
        toValue: REQUEST_STATUSES.RESOLVED,
        createdAt: seed.resolvedAt,
      });
    }

    for (const noteText of seed.notes) {
      events.push({
        requestId: reqDoc._id,
        eventType: EVENT_TYPES.NOTE_ADDED,
        actorId: manager._id,
        actorName: manager.name,
        actorRole: manager.role,
        note: noteText,
        createdAt: new Date((seed.resolvedAt || seed.createdAt).getTime() + 1000),
      });
    }

    await MaintenanceEvent.insertMany(events);
  }

  return {
    usersCount: 4,
    unitsCount: units.length,
    requestsCount: requestSeeds.length,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  connectDB(env.mongoUri)
    .then(() => runSeed())
    .then((summary) => {
      console.log('Seed completed:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
