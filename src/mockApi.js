
// Simulate a backend database (exported so UI can display records)
export const db = new Map();

export const mockApi = async (data) => {
    const { email, amount, idempotencyKey } = data;

    console.log(`[MockAPI] Received request:`, data);

    // Simulate network delay (500ms - 1500ms)
    const networkDelay = Math.random() * 1000 + 500;
    await new Promise((resolve) => setTimeout(resolve, networkDelay));

    // ─── LAYER 2: Idempotency Check ───────────────────────────────────────────
    // If we already have a record for this exact idempotencyKey, it means the
    // server already processed this request (maybe the client retried after a
    // network blip). Return the SAME original record — do NOT create a duplicate.
    if (db.has(idempotencyKey)) {
        console.log(`[MockAPI] ⚠️  Duplicate detected! Key: ${idempotencyKey} — returning existing record.`);
        const existingRecord = db.get(idempotencyKey);
        return {
            status: 200,
            message: "✅ Already processed! (Idempotency prevented a duplicate)",
            data: existingRecord,
            isDuplicate: true,
        };
    }
    // ─────────────────────────────────────────────────────────────────────────

    // Randomize outcome
    const outcome = Math.random();

    // 1. Temporary Failure (503) - 50% chance
    if (outcome < 0.5) {
        console.log(`[MockAPI] ❌ Simulating 503 Temporary Failure`);
        // Do NOT save to DB — client should retry with same key
        throw { status: 503, message: "Service Unavailable" };
    }

    // 2. Delayed Success - 20% chance (responds after 5–10 seconds)
    if (outcome < 0.7) {
        const delay = Math.floor(Math.random() * 5000) + 5000;
        console.log(`[MockAPI] ⏳ Delayed Success (${(delay / 1000).toFixed(1)}s wait)`);
        await new Promise((resolve) => setTimeout(resolve, delay));
    }

    // 3. Success (200)
    console.log(`[MockAPI] ✅ Success`);
    const record = { email, amount, confirmedAt: new Date().toISOString() };
    db.set(idempotencyKey, record);

    return {
        status: 200,
        message: "Transaction successful",
        data: record,
        isDuplicate: false,
    };
};
