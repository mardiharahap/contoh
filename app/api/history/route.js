import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const historyFile = path.join(process.cwd(), "data/history.json");

function readHistory() {
    try { return JSON.parse(fs.readFileSync(historyFile, "utf-8")); }
    catch { return []; }
}

export async function GET(req) {
    const url = new URL(req.url);
    const refid = url.searchParams.get("refid");
    const history = readHistory();

    if (refid) {
        const trx = history.find(t => t.reffid === refid);
        return NextResponse.json(trx || { error: "RefID tidak ditemukan" });
    }

    return NextResponse.json(history);
}
