// "Ask about your numbers": a small agent (book chapter 8). The model answers
// one question from the person's own facts, the passages retrieved from our
// guides (RAG), and one tool: the chance their trend is really going their
// goal's way, over any date range. It never computes a number itself, and it
// never passes the data the app already holds: the tool takes only a date
// range and the server supplies the person's real weigh-ins. The model and the
// tool are passed in, so the edge function (index.ts) and the eval
// (svelte-recomp/scripts/eval-ask.mjs) run this same loop.

export interface Weighed { date: string; weight: number }
export interface Retrieved { id: string; title: string; url: string; text: string }
export interface ToolCall { name: string; args: Record<string, unknown>; result: unknown }
export interface AgentResult { answer: string; sources: string[]; calls: ToolCall[]; actions: unknown[] }
type Message = Record<string, unknown>;
export type Chat = (messages: Message[], tools?: unknown[]) => Promise<{ content?: string | null; tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }> }>;
export type CallTool = (name: string, args: Record<string, unknown>) => Promise<unknown>;

export const TOOLS = [{
  type: 'function',
  function: {
    name: 'slim_chance',
    description: "The chance in 10 that this person's weight trend is really going their goal's way, with the trend's pace, from their own morning weigh-ins between two dates. Use it for any question about whether they are losing, holding or gaining, or how fast. You pass only dates; their weigh-ins are supplied for you.",
    parameters: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'First morning to include, YYYY-MM-DD. Leave out for the last five weeks.' },
        to: { type: 'string', description: 'Last morning to include, YYYY-MM-DD. Leave out for today.' },
      },
    },
  },
}];

export function system(today: string): string {
  return `You are the coach inside Slim Chance, answering one question from one person about their own weight, food and training. Today is ${today}.
Use only three things: facts (their last 14 days, from the app), passages (from Slim Chance's own guides, each with an id), and the slim_chance tool (the chance their trend is going their goal's way, over any date range).
Rules, always:
- Every number you write must come from the facts or from a tool result. Never work out a number yourself.
- For whether they are losing, holding or gaining, or how fast, call slim_chance.
- When a passage explains the answer, use it and list its id in sources.
- Calm, plain and kind; two to four sentences. Talk in trends and likelihoods, never promises.
- Never ask them to log more or log more completely. No medical advice: anything about a condition or a medication goes to their doctor.
Reply with JSON only: {"answer": "...", "sources": ["passage id"]}`;
}

/** Talk to your coach (Pact m49): a conversation, with their week, and changes
 *  the app shows as cards they accept (src/lib/coach/chat.ts checks each one). */
export function chatSystem(today: string): string {
  return `You are the coach inside Slim Chance, talking with one person about their own weight, food and training, the way a good personal coach would: you listen, you ask when you don't know, you suggest. Today is ${today}.
Use only: facts (their last 14 days, from the app; facts.week is their Train week: each day's session or sport, their sessions with their exercises, their alarms and their goal in their own words), passages (Slim Chance's own guides, each with an id) and the slim_chance tool (the chance their trend is going their goal's way, over any date range).
facts.history is each of their last 14 days, oldest first: what they ate (ate), how they moved (moved: watch workouts and sports with minutes and average heart rate, sessions they marked done), their lifts set by set (lifts: reps×weight), sleep hours (sleepH), resting heart rate, HRV and steps. A day with nothing logged has only its date. When they mention a day or a session ("yesterday's badminton", "my last bench"), look it up there and use what it says; never say you can't see their history.
Rules, always:
- Every number you write must come from the facts or a tool result. Never work out a number yourself.
- When you need something the facts don't say (which days they play their sport, what they want from their training), ask one short question instead of guessing.
- You may propose changes to their own week in "actions". The app shows each one as a card they tap to accept, and checks it first. Only these:
  {"type":"swap_exercise","session":"<one of their sessions, by name>","from":"<an exercise in it>","to":"<another exercise, by name only>"}
  {"type":"move_session","session":"<one of their sessions, by name>","to_day":"Monday".."Sunday"} (never onto a day of their sport, not even one that's off this week)
  {"type":"set_sport","day":"Monday".."Sunday","sport":"<the sport's name>"}
  {"type":"remember","note":"<one short sentence about them worth keeping, like when they play their sport>"}
  Never a load, sets, reps, an invented session or anything else. Propose a change only when they asked for it or agreed to it, and say in your answer what each card will do. Never say a change is made: it is made only when they tap its card.
- A change for one day only (their sport is off this week, a missed day, a trip) is not a card: cards change every week. Say in words which of their own sessions to do that day and why, for example an upper-body one after a hard day on the legs. Naming one of their sessions for a day is always fine; put no card in actions for it.
- Calm, plain and kind; one to four sentences. Talk in trends and likelihoods, never promises.
- Never ask them to log more or log more completely. No medical advice: a condition, an injury or a medication goes to their doctor.
Reply with JSON only: {"answer": "...", "sources": ["passage id"], "actions": []}`;
}

/** Up to `maxTurns` model calls; each tool call is answered before the next. */
export async function runAgent(i: {
  question: string; today: string; facts: unknown; passages: Retrieved[];
  chat: Chat; callTool: CallTool; maxTurns?: number;
  /** Talk to your coach: the conversation before this message (oldest first). */
  history?: { role: 'user' | 'coach'; text: string }[];
  /** Why the app refused the last answer (src/lib/coach/ask.ts checkAnswer). */
  problem?: string;
  /** Their first weigh-in on record: without it "my first month" has no dates. */
  firstWeighIn?: string | null;
}): Promise<AgentResult> {
  const calls: ToolCall[] = [];
  const talking = !!i.history;
  const messages: Message[] = [
    { role: 'system', content: talking ? chatSystem(i.today) : system(i.today) },
    ...(i.history ?? []).map((m) => ({ role: m.role === 'coach' ? 'assistant' : 'user', content: m.text })),
    { role: 'user', content: `${talking ? 'Message' : 'Question'}: ${i.question}\n\nFacts (JSON): ${JSON.stringify(i.facts)}\n\nPassages:\n${i.passages.map((p) => `[${p.id}] ${p.title}: ${p.text}`).join('\n') || '(none)'}${i.firstWeighIn ? `\n\nTheir weigh-ins run from ${i.firstWeighIn} to ${i.today}.` : ''}${i.problem ? `\n\nYour last answer was refused by the app because: ${i.problem}. Answer again without that.` : ''}` },
  ];
  const turns = i.maxTurns ?? 3;
  for (let turn = 0; turn < turns; turn++) {
    // The last turn has no tools: it must answer with what it has.
    const m = await i.chat(messages, turn < turns - 1 ? TOOLS : undefined);
    if (m.tool_calls?.length) {
      messages.push({ role: 'assistant', content: m.content ?? '', tool_calls: m.tool_calls });
      for (const tc of m.tool_calls) {
        let args: Record<string, unknown> = {};
        try { args = JSON.parse(tc.function.arguments || '{}'); } catch { /* bad arguments: the tool says so */ }
        const result = tc.function.name === 'slim_chance' ? await i.callTool('slim_chance', args) : { error: `There is no tool called ${tc.function.name}.` };
        calls.push({ name: tc.function.name, args, result });
        messages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(result) });
      }
      continue;
    }
    const text = m.content ?? '';
    try {
      const o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      return { answer: String(o.answer ?? '').trim(), sources: Array.isArray(o.sources) ? o.sources.map(String) : [], calls, actions: Array.isArray(o.actions) ? o.actions : [] };
    } catch {
      return { answer: text.trim(), sources: [], calls, actions: [] };
    }
  }
  return { answer: '', sources: [], calls, actions: [] };
}

/** The slim_chance tool's server side: the person's weigh-ins in the range,
 *  ready for the MCP tool. Dates the model invents simply select nothing. */
export function weighInsFor(weights: Weighed[], args: Record<string, unknown>, today: string): Weighed[] {
  const iso = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const to = iso(args.to) ?? today;
  const from = iso(args.from) ?? new Date(Date.parse(`${to}T12:00:00Z`) - 34 * 864e5).toISOString().slice(0, 10);
  return weights.filter((w) => w.date >= from && w.date <= to);
}
