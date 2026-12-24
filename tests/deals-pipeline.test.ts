import { createHash, randomBytes } from 'node:crypto';
import { signIn, sessionName } from '@/core/auth/session';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createTestDb } from './setup';
import { setDb } from '@/db/client';
import { memberships, workspaces, organizations, contacts, deals } from '@/db/schema';
import { POST as createDeal } from '@/app/api/deals/route';
import { PATCH as updateDeal, DELETE as deleteDeal, GET as getDeal } from '@/app/api/deals/[id]/route';

const pipelineStages = [
  { key: 'QUALIFICATION', label: 'Qualification', altKeys: ['NEW', 'QUALIFICATION'] },
  { key: 'OUTREACH', label: 'Outreach', altKeys: ['OUTREACH'] },
  { key: 'NEEDS_ANALYSIS', label: 'Call Scheduled (Needs Analysis)', altKeys: ['NEEDS_ANALYSIS', 'ENGAGED'] },
  { key: 'FIRST_CALL', label: 'First Call', altKeys: ['FIRST_CALL', 'DEMO_DONE'] },
  { key: 'OBJECTIONS_HANDLED', label: 'Objections Handled', altKeys: ['OBJECTIONS_HANDLED', 'PROPOSAL_PRICE_QUOTE'] },
  { key: 'PROPOSAL', label: 'Proposal', altKeys: ['PROPOSAL', 'NEGOTIATION_REVIEW', 'NEGOTIATING'] },
  { key: 'CLOSED_WON', label: 'Closed Won', altKeys: ['CLOSED_WON', 'COMPLETED'] },
  { key: 'CLOSED_LOST', label: 'Closed Lost', altKeys: ['CLOSED_LOST', 'STALLED', 'OPTED_OUT'] },
];

const getDealStage = (deal: any): string => {
  const s = String(deal?.stage || '').toUpperCase();
  for (const stage of pipelineStages) {
    if (stage.key === s || stage.altKeys.includes(s)) {
      return stage.key;
    }
  }
  return 'QUALIFICATION';
};

describe('Deals & Pipeline Drag-and-Drop Test Suite', () => {
  let db: any;
  const workspaceId = 'ws_default';
  let contactId: string;
  let organizationId: string;
  let headers: Record<string, string>;
  afterEach(() => vi.unstubAllEnvs());

  beforeEach(async () => {
    const context = await createTestDb();
    db = context.testDb;
    setDb(db);

    await db.insert(workspaces).values({
      id: workspaceId,
      name: 'Default Test Workspace',
    }).onConflictDoNothing();

    const userId = 'test-owner';
    await db.insert(memberships).values({ workspaceId, userId, role: 'owner' });
    const key = randomBytes(32).toString('hex');
    const keyHash = createHash('sha256').update(key).digest('hex');
    const origin = 'https://crm.example.test';
    vi.stubEnv('SALES_ORIGIN', origin);
    vi.stubEnv('SALES_SESSION_SECRET', randomBytes(32).toString('hex'));
    vi.stubEnv('SALES_ACCOUNTS_JSON', JSON.stringify([{ workspaceId, userId, keyHash }]));
    const token = await signIn(userId, key);
    headers = { 'Content-Type': 'application/json', origin, cookie: sessionName + '=' + token };

    organizationId = 'org_' + Math.random().toString(36).substring(7);
    await db.insert(organizations).values({
      id: organizationId,
      workspaceId,
      name: 'Apollo Hospital',
      type: 'Hospital',
    });

    contactId = 'cont_' + Math.random().toString(36).substring(7);
    await db.insert(contacts).values({
      id: contactId,
      workspaceId,
      name: 'Dr. Ramesh Sharma',
      email: `ramesh_${Math.random().toString(36).substring(7)}@apollo.org`,
      emailNormalized: `ramesh_${Math.random().toString(36).substring(7)}@apollo.org`,
      organisation: 'Apollo Hospital',
      organizationId,
    });
  });

  it('creates a deal with all user-specified fields (Name, Org, Contact, Stage, Amount, Closing Date, Description)', async () => {
    const req = new Request('http://localhost:3000/api/deals', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspaceId,
        name: 'Dr. Ramesh Sharma + Apollo Hospital',
        contactId,
        organizationId,
        stage: 'QUALIFICATION',
        amount: 250000,
        closingDate: '2026-12-31T00:00:00.000Z',
        description: 'Pilot evaluation for TbConnect platform in radiology department',
      }),
    });

    const res = await createDeal(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.deal).toBeDefined();
    expect(body.deal.name).toBe('Dr. Ramesh Sharma + Apollo Hospital');
    expect(body.deal.stage).toBe('QUALIFICATION');
    expect(body.deal.amount).toBe(250000);
    expect(body.deal.description).toBe('Pilot evaluation for TbConnect platform in radiology department');
    expect(body.deal.contactId).toBe(contactId);
    expect(body.deal.organizationId).toBe(organizationId);
  });

  it('guarantees a deal exists in one of the stages and not all', () => {
    const testStages = [
      { dealStage: 'QUALIFICATION', expectedColumn: 'QUALIFICATION' },
      { dealStage: 'OUTREACH', expectedColumn: 'OUTREACH' },
      { dealStage: 'NEEDS_ANALYSIS', expectedColumn: 'NEEDS_ANALYSIS' },
      { dealStage: 'FIRST_CALL', expectedColumn: 'FIRST_CALL' },
      { dealStage: 'DEMO_DONE', expectedColumn: 'FIRST_CALL' },
      { dealStage: 'OBJECTIONS_HANDLED', expectedColumn: 'OBJECTIONS_HANDLED' },
      { dealStage: 'PROPOSAL_PRICE_QUOTE', expectedColumn: 'OBJECTIONS_HANDLED' },
      { dealStage: 'PROPOSAL', expectedColumn: 'PROPOSAL' },
      { dealStage: 'NEGOTIATION_REVIEW', expectedColumn: 'PROPOSAL' },
      { dealStage: 'CLOSED_WON', expectedColumn: 'CLOSED_WON' },
      { dealStage: 'CLOSED_LOST', expectedColumn: 'CLOSED_LOST' },
    ];

    for (const test of testStages) {
      const deal = { id: 'deal_test', stage: test.dealStage };
      const matchingColumns = pipelineStages.filter(col => getDealStage(deal) === col.key);
      expect(matchingColumns.length).toBe(1);
      expect(matchingColumns[0].key).toBe(test.expectedColumn);
    }
  });

  it('simulates drag-and-drop: updates deal stage from QUALIFICATION to PROPOSAL_PRICE_QUOTE', async () => {
    // 1. Create deal
    const createReq = new Request('http://localhost:3000/api/deals', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspaceId,
        name: 'Dr. Ramesh Sharma + Apollo Hospital',
        stage: 'QUALIFICATION',
        amount: 500000,
      }),
    });
    const createRes = await createDeal(createReq);
    const { deal } = await createRes.json();
    expect(deal.stage).toBe('QUALIFICATION');

    // 2. Drag and drop onto PROPOSAL_PRICE_QUOTE
    const patchReq = new Request(`http://localhost:3000/api/deals/${deal.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        workspaceId,
        stage: 'PROPOSAL_PRICE_QUOTE',
      }),
    });
    const patchRes = await updateDeal(patchReq, { params: { id: deal.id } });
    expect(patchRes.status).toBe(200);
    const updated = await patchRes.json();
    expect(updated.deal.stage).toBe('PROPOSAL_PRICE_QUOTE');
    expect(getDealStage(updated.deal)).toBe('OBJECTIONS_HANDLED');

    // 3. Verify it is strictly in Objections Handled and NOT in any other stage
    const matchingColumns = pipelineStages.filter(s => s.key === getDealStage(updated.deal));
    expect(matchingColumns.map(s => s.key)).toEqual(['OBJECTIONS_HANDLED']);
  });

  it('edits deal details (amount, description, closingDate) and supports deletion', async () => {
    const createReq = new Request('http://localhost:3000/api/deals', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspaceId,
        name: 'Initial Deal',
        stage: 'NEEDS_ANALYSIS',
        amount: 100000,
      }),
    });
    const { deal } = await (await createDeal(createReq)).json();

    // Edit deal
    const editReq = new Request(`http://localhost:3000/api/deals/${deal.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        workspaceId,
        name: 'Dr. Ramesh Sharma + Apollo Hospital (Contract v2)',
        amount: 150000,
        description: 'Updated requirement notes for 2-year subscription',
      }),
    });
    const editRes = await updateDeal(editReq, { params: { id: deal.id } });
    const edited = await editRes.json();
    expect(edited.deal.name).toBe('Dr. Ramesh Sharma + Apollo Hospital (Contract v2)');
    expect(edited.deal.amount).toBe(150000);
    expect(edited.deal.description).toBe('Updated requirement notes for 2-year subscription');

    // Delete deal
    const delReq = new Request(`http://localhost:3000/api/deals/${deal.id}?workspaceId=${workspaceId}`, {
      method: 'DELETE',
      headers,
    });
    const delRes = await deleteDeal(delReq, { params: { id: deal.id } });
    expect(delRes.status).toBe(200);

    // Verify deleted
    const getReq = new Request(`http://localhost:3000/api/deals/${deal.id}?workspaceId=${workspaceId}`, {
      method: 'GET',
      headers,
    });
    const getRes = await getDeal(getReq, { params: { id: deal.id } });
    expect(getRes.status).toBe(404);
  });
});
