import { NextResponse } from 'next/server';
import { bySlug } from '@/data/products';

export const runtime = 'nodejs';
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

type Field = 'name' | 'company' | 'email' | 'phone' | 'product' | 'variant' | 'quantity' | 'message' | 'submitted' | 'source';
type Col = { id: number; title: string; type?: string; primary?: boolean };

/** Sheet column titles we recognise for each form field (case, spaces and punctuation are ignored). */
const ALIASES: Record<Field, string[]> = {
  name: ['name', 'fullname', 'contactname', 'yourname', 'customername'],
  company: ['company', 'companyname', 'organization', 'organisation', 'business', 'businessname'],
  email: ['email', 'emailaddress', 'contactemail', 'youremail'],
  phone: ['phone', 'phonenumber', 'telephone', 'mobile', 'contactphone'],
  product: ['product', 'products', 'productinterest', 'productofinterest', 'interestedproduct', 'productname'],
  variant: ['variant', 'variants', 'option', 'size', 'productvariant'],
  quantity: ['quantity', 'qty', 'estimatedquantity', 'orderquantity', 'volume'],
  message: ['message', 'comments', 'comment', 'notes', 'details', 'inquiry', 'enquiry', 'howcanwehelp', 'requirements'],
  submitted: ['submitted', 'submittedat', 'date', 'datesubmitted', 'received', 'receivedat', 'timestamp', 'createddate'],
  source: ['source', 'leadsource', 'origin', 'page'],
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Only the real Smartsheet API hosts are accepted (plus a local mock when not in production, for testing). */
function apiBase(): string | null {
  const raw = (process.env.SMARTSHEET_API_BASE || 'https://api.smartsheet.com/2.0').replace(/\/+$/, '');
  if (/^https:\/\/api\.smartsheet(gov)?\.(com|eu)\/2\.0$/.test(raw) || /^https:\/\/api\.smartsheet\.au\/2\.0$/.test(raw)) return raw;
  if (process.env.NODE_ENV !== 'production' && /^http:\/\/127\.0\.0\.1:\d+\/2\.0$/.test(raw)) return raw;
  return null;
}

async function toSmartsheet(f: Record<string, string>): Promise<void> {
  const token = process.env.SMARTSHEET_ACCESS_TOKEN, sheetId = process.env.SMARTSHEET_SHEET_ID, base = apiBase();
  if (!token || !sheetId || !/^\d+$/.test(sheetId) || !base) throw new Error('Smartsheet is not configured correctly (token, numeric sheet ID or API base).');
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const cr = await fetch(`${base}/sheets/${sheetId}/columns?includeAll=true`, { headers, signal: AbortSignal.timeout(8000), cache: 'no-store' });
  if (!cr.ok) throw new Error(`Smartsheet columns request failed (${cr.status}).`);
  const cols: Col[] = ((await cr.json()) as { data?: Col[] }).data ?? [];
  const byField = (field: Field) => cols.find((c) => ALIASES[field].includes(norm(c.title)));

  const now = new Date();
  const values: Partial<Record<Field, string>> = { ...f, submitted: now.toISOString(), source: 'crcollective.com contact form' };
  const used = new Set<number>();
  const cells: { columnId: number; value: string; strict: boolean }[] = [];
  const unmapped: string[] = [];
  const LABEL: Record<string, string> = { name: 'Name', company: 'Company', email: 'Email', phone: 'Phone', product: 'Product', variant: 'Variant', quantity: 'Quantity', message: 'Message' };

  for (const field of Object.keys(ALIASES) as Field[]) {
    const v = values[field]; if (!v) continue;
    const col = byField(field);
    if (!col || used.has(col.id)) { if (LABEL[field]) unmapped.push(`${LABEL[field]}: ${v}`); continue; }
    let value = v;
    if (field === 'submitted' && col.type === 'DATE') value = now.toISOString().slice(0, 10);
    used.add(col.id); cells.push({ columnId: col.id, value, strict: false });
  }
  // Anything the sheet has no column for is kept, appended to the Message cell (or the primary column), never dropped.
  if (unmapped.length) {
    const msgCol = byField('message') ?? cols.find((c) => c.primary);
    if (msgCol) {
      const extra = unmapped.filter((l) => !(msgCol === byField('message') && l.startsWith('Message: '))).join('\n');
      const existing = cells.find((c) => c.columnId === msgCol.id);
      if (existing) { if (extra) existing.value += `\n\n${extra}`; }
      else cells.push({ columnId: msgCol.id, value: unmapped.join('\n'), strict: false });
    }
  }
  if (!cells.length) throw new Error('No matching columns found in the Smartsheet sheet (expected titles such as Name, Email, Message).');

  const rr = await fetch(`${base}/sheets/${sheetId}/rows`, { method: 'POST', headers, body: JSON.stringify({ toBottom: true, cells }), signal: AbortSignal.timeout(8000) });
  if (!rr.ok) throw new Error(`Smartsheet add-row failed (${rr.status}): ${(await rr.text().catch(() => '')).slice(0, 300)}`);
}

async function toEmail(f: Record<string, string>, subjectProduct: string): Promise<void> {
  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO_EMAIL, from = process.env.CONTACT_FROM_EMAIL;
  if (!key || !to || !from) throw new Error('Email is not configured.');
  const rows: [string, string][] = [['Name', f.name], ['Company', f.company], ['Email', f.email], ['Phone', f.phone], ['Product', f.product], ['Variant', f.variant], ['Quantity', f.quantity], ['Message', f.message]];
  const html = rows.filter(([, v]) => v).map(([k, v]) => `<p><b>${k}:</b> ${esc(v).replace(/\n/g, '<br>')}</p>`).join('');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
    body: JSON.stringify({ from, to: [to], reply_to: f.email, subject: `Quote request: ${subjectProduct || 'General'} (${f.name})`, html }),
  });
  if (!r.ok) throw new Error(`Resend failed (${r.status}).`);
}

export async function POST(req: Request) {
  let b: Record<string, string>;
  try { b = await req.json(); } catch { return NextResponse.json({ message: 'Invalid request.' }, { status: 400 }); }
  if (b.website) return NextResponse.json({ ok: true }); // honeypot: pretend success to bots
  const clip = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);
  const name = clip(b.name, 200), email = clip(b.email, 200), message = clip(b.message, 5001);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ message: 'Please enter your name, a valid email address and a message.' }, { status: 422 });
  if (message.length > 5000) return NextResponse.json({ message: 'Your message is too long.' }, { status: 422 });

  const productName = bySlug(clip(b.product, 100))?.name || clip(b.product, 100);
  const f: Record<string, string> = { name, email, message, company: clip(b.company, 200), phone: clip(b.phone, 60), product: productName, variant: clip(b.variant, 200), quantity: clip(b.quantity, 100) };

  const smartsheetOn = !!(process.env.SMARTSHEET_ACCESS_TOKEN && process.env.SMARTSHEET_SHEET_ID);
  const emailOn = !!(process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL && process.env.CONTACT_FROM_EMAIL);
  if (!smartsheetOn && !emailOn) {
    // Never pretend a message was delivered when no destination is configured.
    return NextResponse.json({ message: 'Our online form is not connected yet. Please call 720 826-3866 and we will help you directly.' }, { status: 503 });
  }

  const jobs: [string, Promise<void>][] = [];
  if (smartsheetOn) jobs.push(['smartsheet', toSmartsheet(f)]);
  if (emailOn) jobs.push(['email', toEmail(f, productName)]);
  const results = await Promise.allSettled(jobs.map(([, p]) => p));
  results.forEach((r, i) => { if (r.status === 'rejected') console.error(`[contact] ${jobs[i][0]} delivery failed:`, r.reason instanceof Error ? r.reason.message : r.reason); });
  // Success only if at least one destination really accepted the message.
  if (!results.some((r) => r.status === 'fulfilled')) return NextResponse.json({ message: 'We could not send your message right now. Please call 720 826-3866.' }, { status: 502 });
  return NextResponse.json({ ok: true });
}
